interface NoviraLogoProps {
  className?: string;
}

export function NoviraLogo({ className = 'w-12 h-12' }: NoviraLogoProps) {
  return (
    <svg
      viewBox="0 0 120 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="novira-gold" x1="10" y1="10" x2="110" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5D77A" />
          <stop offset="48%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#A67C23" />
        </linearGradient>
      </defs>
      {/* Left pillar */}
      <path d="M22 86V14H41L74 62V14H92V86H73L40 38V86H22Z" fill="url(#novira-gold)" />
      {/* Dynamic sweeping gold arc across the N */}
      <path
        d="M10 74C32 52 68 38 108 32C78 44 42 58 14 82L10 74Z"
        fill="#080809"
      />
      <path
        d="M8 76C34 51 70 37 112 31C80 42 44 57 12 83L8 76Z"
        fill="url(#novira-gold)"
      />
    </svg>
  );
}
