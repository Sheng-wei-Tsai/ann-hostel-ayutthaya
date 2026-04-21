// Wat Mahathat silhouette — ruined prang with broken spire and tree-root base.
// Used in globe hero temple parallax layer.
export function WatMahathatSilhouette({ className = '' }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 180"
      aria-hidden="true"
      className={className}
      fill="currentColor"
    >
      {/* Main prang body — broken/ruined top */}
      <polygon points="80,160 90,60 100,35 110,60 120,160" />
      {/* Broken spire fragments */}
      <polygon points="95,45 100,15 105,45" />
      <rect x="97" y="20" width="6" height="8" />
      {/* Stupa base tiers */}
      <rect x="70" y="155" width="60" height="8" />
      <rect x="60" y="162" width="80" height="8" />
      <rect x="50" y="170" width="100" height="10" />
      {/* Side smaller prangs */}
      <polygon points="30,165 40,110 50,165" />
      <rect x="25" y="162" width="30" height="8" />
      <polygon points="150,165 160,110 170,165" />
      <rect x="145" y="162" width="30" height="8" />
      {/* Decorative window openings */}
      <rect x="95" y="80" width="10" height="15" rx="5" opacity="0.3" />
      <rect x="95" y="110" width="10" height="15" rx="5" opacity="0.3" />
    </svg>
  )
}
