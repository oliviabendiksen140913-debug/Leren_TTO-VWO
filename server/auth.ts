import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length > 0 ? configured : EPHEMERAL_SECRET;
}

export interface VerifiedAuth {
  role: 'admin' | 'student';
  studentId?: string;
  displayName: string;
}

export interface AuthedRequest extends Request {
  auth?: VerifiedAuth;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  const expectedBuf = Buffer.from(hexHash, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function getAdminAuthStatus(): {
  hasEnvPasscode: boolean;
  adminClaimed: boolean;
} {
  const envPass = process.env.ADMIN_PASSCODE?.trim() ?? '';
  if (envPass.length > 0) {
    return { hasEnvPasscode: true, adminClaimed: true };
  }
  const row = db
    .prepare('SELECT passcode_hash FROM admin_config WHERE id = 1')
    .get() as { passcode_hash?: string | null } | undefined;
  return {
    hasEnvPasscode: false,
    adminClaimed: Boolean(row?.passcode_hash),
  };
}

export function verifyAdminPasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim() ?? '';
  if (envPass.length > 0) {
    return constantTimeStringEqual(passcode, envPass);
  }
  const row = db
    .prepare('SELECT passcode_hash FROM admin_config WHERE id = 1')
    .get() as { passcode_hash?: string | null } | undefined;
  if (!row?.passcode_hash) {
    return false;
  }
  return verifyPasswordHash(passcode, row.passcode_hash);
}

export function claimInitialAdminPasscode(passcode: string): boolean {
  const status = getAdminAuthStatus();
  if (status.hasEnvPasscode || status.adminClaimed) {
    return false;
  }
  const hash = hashPassword(passcode);
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO admin_config (id, passcode_hash, updated_at)
     VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET passcode_hash = excluded.passcode_hash, updated_at = excluded.updated_at`,
  ).run(hash, now);
  return true;
}

export function signSessionToken(payload: VerifiedAuth): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 hours
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string): VerifiedAuth | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(body)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8'),
    ) as VerifiedAuth & { exp?: number };
    if (!parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    if (parsed.role === 'admin') {
      return {
        role: 'admin',
        displayName: parsed.displayName || 'Olivia',
      };
    }
    if (parsed.role === 'student' && typeof parsed.studentId === 'string') {
      const exists = db
        .prepare('SELECT id, name FROM students WHERE id = ?')
        .get(parsed.studentId) as { id: string; name: string } | undefined;
      if (!exists) return null;
      return {
        role: 'student',
        studentId: exists.id,
        displayName: exists.name,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired session.' });
    return;
  }
  req.auth = verified;
  next();
}

export function requireAdmin(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): void {
  requireAuth(req, res, () => {
    if (req.auth?.role !== 'admin') {
      res.status(403).json({
        error: 'Only Olivia (administrator) can modify the learning platform.',
      });
      return;
    }
    next();
  });
}
