// Wat Rachaburana silhouette — twin prang gateway with ornate spires.
// Used in globe hero temple parallax layer.
export function WatRachaburanaSilhouette({ className = '' }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 240 180"
      aria-hidden="true"
      className={className}
      fill="currentColor"
    >
      {/* Left prang */}
      <polygon points="50,160 60,50 70,25 80,50 90,160" />
      <polygon points="65,35 70,10 75,35" />
      <rect x="67" y="12" width="6" height="8" />
      {/* Left prang windows */}
      <rect x="66" y="70" width="8" height="12" rx="4" opacity="0.3" />
      <rect x="66" y="100" width="8" height="12" rx="4" opacity="0.3" />

      {/* Right prang */}
      <polygon points="150,160 160,50 170,25 180,50 190,160" />
      <polygon points="165,35 170,10 175,35" />
      <rect x="167" y="12" width="6" height="8" />
      {/* Right prang windows */}
      <rect x="166" y="70" width="8" height="12" rx="4" opacity="0.3" />
      <rect x="166" y="100" width="8" height="12" rx="4" opacity="0.3" />

      {/* Connecting gateway wall */}
      <rect x="85" y="110" width="70" height="50" />
      {/* Gateway arch */}
      <path d="M100,160 L100,125 Q120,105 140,125 L140,160 Z" opacity="0.3" />

      {/* Base platform */}
      <rect x="30" y="158" width="180" height="6" />
      <rect x="20" y="164" width="200" height="8" />
      <rect x="10" y="172" width="220" height="8" />
    </svg>
  )
}
