// Keyless Google Maps iframe embed — no API key or billing required.
// Hostel coordinates: 14.3569° N, 100.5680° E (77/5 Ho Ratthanachai, Ayutthaya)

interface GoogleMapEmbedProps {
  className?: string
  height?: number
}

export function GoogleMapEmbed({ className = '', height = 400 }: GoogleMapEmbedProps) {
  const src =
    'https://maps.google.com/maps?q=14.3569,100.5680&z=16&output=embed'

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-sand ${className}`} style={{ height }}>
      <iframe
        title="UNIT 2 Hostel location map"
        src={src}
        width="100%"
        height="100%"
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
        className="border-0 w-full h-full"
      />
    </div>
  )
}
