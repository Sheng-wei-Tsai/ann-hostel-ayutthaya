// Map embed component.
// Uses Google Maps Embed API when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set.
// Falls back to OpenStreetMap (no key needed) when key is absent.
// Hostel coordinates: 14.3570° N, 100.5777° E (Unit2 Hostel Ayutthaya, Google Places)

const OSM_SRC =
  'https://www.openstreetmap.org/export/embed.html' +
  '?bbox=100.5727%2C14.3530%2C100.5827%2C14.3610' +
  '&layer=mapnik' +
  '&marker=14.3570%2C100.5777'

interface GoogleMapEmbedProps {
  className?: string
  height?: number
  placeId?: string
}

export function GoogleMapEmbed({
  className = '',
  height = 400,
  placeId,
}: GoogleMapEmbedProps) {
  const mapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY

  let src: string
  if (mapsKey) {
    const q = placeId ? `place_id:${placeId}` : '14.3570,100.5777'
    src = `https://www.google.com/maps/embed/v1/place?key=${mapsKey}&q=${encodeURIComponent(q)}&zoom=16`
  } else {
    src = OSM_SRC
  }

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
