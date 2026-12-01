export function BrandMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="#EBF2FE" />
      <path
        d="M9.5 12.2C9.5 11.1 10.4 10.2 11.5 10.2H16.5C17.3 10.2 18 10.9 18 11.7V25.2C18 24.4 17.3 23.8 16.5 23.8H11.5C10.4 23.8 9.5 22.9 9.5 21.8V12.2Z"
        fill="#3B6FE0"
      />
      <path
        d="M26.5 12.2C26.5 11.1 25.6 10.2 24.5 10.2H19.5C18.7 10.2 18 10.9 18 11.7V25.2C18 24.4 18.7 23.8 19.5 23.8H24.5C25.6 23.8 26.5 22.9 26.5 21.8V12.2Z"
        fill="#7464DF"
        fillOpacity="0.82"
      />
      <path
        d="M18 11.7V25.4"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
