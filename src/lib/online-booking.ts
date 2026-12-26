/**
 * The only place that decides whether the site takes booking requests.
 * Off unless the setting is exactly `true`, because a request is only useful
 * once the owner and the guest can both be emailed about it.
 */
export function onlineBookingEnabled(value = process.env.ONLINE_BOOKING_ENABLED): boolean {
  return value === 'true'
}

type Messages = { [key: string]: string | Messages }

function merge(base: Messages, changes: Messages): Messages {
  const result = { ...base }
  for (const [key, change] of Object.entries(changes)) {
    const current = result[key]
    result[key] = typeof change === 'object' && typeof current === 'object' ? merge(current, change) : change
  }
  return result
}

/**
 * `bookingOff` in messages/*.json mirrors the strings that would otherwise send
 * a guest to online booking or tell them to wait for an email.
 */
export function messagesForBookingMode(messages: Messages, enabled = onlineBookingEnabled()): Messages {
  const { bookingOff, ...base } = messages
  return enabled || typeof bookingOff !== 'object' ? base : merge(base, bookingOff)
}
