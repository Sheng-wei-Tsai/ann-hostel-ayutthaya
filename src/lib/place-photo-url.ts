// Builds a proxy URL for Google Places New API photos.
// Actual fetch + key happen server-side in /api/place-photo — key never reaches browser.
export function buildPlacePhotoUrl(
  photoName: string | null | undefined,
  maxWidthPx = 800,
): string | null {
  if (!photoName) return null
  return `/api/place-photo?name=${encodeURIComponent(photoName)}&w=${maxWidthPx}`
}
