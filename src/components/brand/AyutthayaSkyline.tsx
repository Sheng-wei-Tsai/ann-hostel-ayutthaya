// Combined Ayutthaya skyline — multiple temple prangs in a single panoramic SVG.
// Used as a background decoration in the globe hero fallback and Phase 3 reveal.
export function AyutthayaSkyline({ className = '' }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 800 200"
      aria-hidden="true"
      className={className}
      fill="currentColor"
      preserveAspectRatio="xMidYMax meet"
    >
      {/* Far left small stupa */}
      <polygon points="40,195 50,140 60,195" />
      <circle cx="50" cy="135" r="5" />

      {/* Wat Mahathat (left area) */}
      <polygon points="100,195 115,80 130,50 145,80 160,195" />
      <polygon points="122,60 130,25 138,60" />
      <rect x="95" y="185" width="70" height="10" />

      {/* Small chedi */}
      <polygon points="210,195 220,150 230,195" />
      <circle cx="220" cy="145" r="6" />

      {/* Wat Phra Si Sanphet — 3 prangs (center, tallest) */}
      <rect x="290" y="130" width="30" height="65" />
      <polygon points="290,130 305,80 320,130" />
      <rect x="350" y="100" width="40" height="95" />
      <polygon points="350,100 370,30 390,100" />
      <polygon points="365,45 370,15 375,45" />
      <rect x="420" y="130" width="30" height="65" />
      <polygon points="420,130 435,80 450,130" />
      {/* Platform */}
      <rect x="270" y="190" width="200" height="10" />
      <rect x="300" y="180" width="140" height="10" />

      {/* Wat Rachaburana (right area) */}
      <polygon points="540,195 555,90 565,60 575,90 590,195" />
      <polygon points="560,70 565,35 570,70" />
      <polygon points="620,195 630,120 640,195" />
      <rect x="530" y="185" width="120" height="10" />

      {/* Far right stupa */}
      <polygon points="700,195 715,110 730,195" />
      <polygon points="710,120 715,90 720,120" />
      <circle cx="715" cy="85" r="5" />

      {/* Small decorative chedi far right */}
      <polygon points="770,195 775,165 780,195" />

      {/* Ground line */}
      <rect x="0" y="195" width="800" height="5" />
    </svg>
  )
}
