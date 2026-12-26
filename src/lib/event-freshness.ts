// Next's persistent data cache can deserialize timestamps as ISO strings.
type Timestamp = Date | string
export function isCurrentListing(
  event: { externalId: string; eventDate: Timestamp; expiresAt: Timestamp },
  now: Date,
) {
  return !event.externalId.startsWith('static-') &&
    new Date(event.eventDate) > now && new Date(event.expiresAt) > now
}
