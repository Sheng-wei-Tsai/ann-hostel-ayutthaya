import {
  pgTable,
  pgEnum,
  text,
  integer,
  real,
  boolean,
  timestamp,
  date,
  uniqueIndex,
  index,
  check,
  jsonb,
  serial,
} from 'drizzle-orm/pg-core'
import { relations, sql } from 'drizzle-orm'

// ─── Enums ────────────────────────────────────────────────────────────────────

export const genderEnum = pgEnum('gender', ['male', 'female'])

export const bedStatusEnum = pgEnum('bed_status', ['active', 'maintenance'])

export const reservationStatusEnum = pgEnum('reservation_status', [
  'pending',
  'pending_owner_approval',
  'confirmed',
  'cancelled',
  'noshow',
  'checkedin',
  'checkedout',
])

export const localeEnum = pgEnum('locale', ['en', 'th', 'zh'])

export const tourBookingStatusEnum = pgEnum('tour_booking_status', [
  'pending',
  'confirmed',
  'cancelled',
])

export const emailStatusEnum = pgEnum('email_status', [
  'pending',
  'sent',
  'failed',
  'stuck',                                        // needs a person: automatic retry would be a guess
])

export const emailKindEnum = pgEnum('email_kind', [
  'request_received',
  'confirmed',
  'rejected',
  'expired',
])

// ─── Rooms ────────────────────────────────────────────────────────────────────

export const rooms = pgTable('rooms', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),           // 'male-dorm' | 'female-dorm'
  gender: genderEnum('gender').notNull(),
  bedCount: integer('bed_count').notNull().default(4),
  priceThb: integer('price_thb').notNull().default(350),
  descriptionEn: text('description_en').notNull().default(''),
  descriptionTh: text('description_th').notNull().default(''),
  descriptionZh: text('description_zh').notNull().default(''),
  amenitiesEn: text('amenities_en').array().notNull().default(sql`'{}'::text[]`),
  amenitiesTh: text('amenities_th').array().notNull().default(sql`'{}'::text[]`),
  amenitiesZh: text('amenities_zh').array().notNull().default(sql`'{}'::text[]`),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// ─── Beds ─────────────────────────────────────────────────────────────────────

export const beds = pgTable('beds', {
  id: serial('id').primaryKey(),
  roomId: integer('room_id').notNull().references(() => rooms.id),
  label: text('label').notNull(),                  // 'A' | 'B' | 'C' | 'D'
  status: bedStatusEnum('status').notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('beds_room_label_unique').on(t.roomId, t.label),
])

// ─── Guest Accounts (identity layer — one row per unique email) ───────────────

export const guestAccounts = pgTable('guest_accounts', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  fullName: text('full_name').notNull(),
  phone: text('phone'),
  country: text('country'),
  gender: genderEnum('gender'),                     // nullable until first booking
  idDocumentLast4: text('id_document_last4'),
  marketingOptIn: boolean('marketing_opt_in').notNull().default(false),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  calendarToken: text('calendar_token').unique(),   // webcal subscription token
})

// ─── Guests ───────────────────────────────────────────────────────────────────

export const guests = pgTable('guests', {
  id: serial('id').primaryKey(),
  accountId: integer('account_id').references(() => guestAccounts.id),  // nullable, backfilled on login
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  country: text('country'),
  gender: genderEnum('gender').notNull(),
  idDocumentLast4: text('id_document_last4'),      // last 4 digits only
  marketingOptIn: boolean('marketing_opt_in').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('guests_email_unique').on(t.email),
  index('guests_account_idx').on(t.accountId),
])

// ─── Saved Flights (per guest account) ───────────────────────────────────────

export const savedFlights = pgTable('saved_flights', {
  id: serial('id').primaryKey(),
  accountId: integer('account_id').notNull().references(() => guestAccounts.id, { onDelete: 'cascade' }),
  flightNumber: text('flight_number').notNull(),
  arrivalAirport: text('arrival_airport').notNull(),  // 'BKK' | 'DMK'
  arrivalDate: date('arrival_date').notNull(),
  notes: text('notes'),
  // Enriched via flight lookup API at save time
  airlineName: text('airline_name'),
  departureCity: text('departure_city'),
  scheduledArrival: timestamp('scheduled_arrival', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('saved_flights_unique').on(t.accountId, t.flightNumber, t.arrivalDate),
  index('saved_flights_account_idx').on(t.accountId),
])

// ─── Reservations ─────────────────────────────────────────────────────────────

export const reservations = pgTable('reservations', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),           // human-readable confirmation code
  guestId: integer('guest_id').notNull().references(() => guests.id),
  status: reservationStatusEnum('status').notNull().default('pending'),
  checkIn: date('check_in').notNull(),
  checkOut: date('check_out').notNull(),
  nightlyRateThb: integer('nightly_rate_thb').notNull().default(350),
  totalThb: integer('total_thb').notNull(),
  depositThb: integer('deposit_thb').notNull().default(0),
  emailStatus: emailStatusEnum('email_status').notNull().default('pending'),           // guest-facing email
  emailKind: emailKindEnum('email_kind'),           // which guest email emailStatus describes; null = sent before this was recorded
  ownerEmailStatus: emailStatusEnum('owner_email_status').notNull().default('pending'), // owner approval request email
  locale: localeEnum('locale').notNull().default('en'),
  notes: text('notes'),
  pendingExpiresAt: timestamp('pending_expires_at', { withTimezone: true }),
  confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
  cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
  checkedOutAt: timestamp('checked_out_at', { withTimezone: true }),
  ownerDecisionAt: timestamp('owner_decision_at', { withTimezone: true }),
  ownerDecisionNote: text('owner_decision_note'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('reservations_status_idx').on(t.status),
  index('reservations_check_in_idx').on(t.checkIn),
  index('reservations_guest_idx').on(t.guestId),
  index('reservations_pending_expires_idx').on(t.pendingExpiresAt),
  check('check_out_after_check_in', sql`${t.checkOut} > ${t.checkIn}`),
  check('deposit_le_total', sql`${t.depositThb} <= ${t.totalThb}`),

])

// ─── Reservation Beds (one row per bed × night) ───────────────────────────────

export const reservationBeds = pgTable('reservation_beds', {
  id: serial('id').primaryKey(),
  reservationId: integer('reservation_id').notNull().references(() => reservations.id, { onDelete: 'cascade' }),
  bedId: integer('bed_id').notNull().references(() => beds.id),
  night: date('night').notNull(),                  // the specific night being occupied
}, (t) => [
  // THE core constraint — physically prevents double-booking
  uniqueIndex('reservation_beds_bed_night_unique').on(t.bedId, t.night),
  index('reservation_beds_reservation_idx').on(t.reservationId),
])

// ─── Lockbox Codes ────────────────────────────────────────────────────────────

export const lockboxCodes = pgTable('lockbox_codes', {
  id: serial('id').primaryKey(),
  bedId: integer('bed_id').notNull().references(() => beds.id),
  code: text('code').notNull(),
  reservationId: integer('reservation_id').references(() => reservations.id),
  assignedAt: timestamp('assigned_at', { withTimezone: true }),
  releasedAt: timestamp('released_at', { withTimezone: true }),
}, (t) => [
  index('lockbox_codes_bed_idx').on(t.bedId),
])

// ─── Blackouts (maintenance / owner holds) ────────────────────────────────────

export const blackouts = pgTable('blackouts', {
  id: serial('id').primaryKey(),
  bedId: integer('bed_id').notNull().references(() => beds.id),
  startsOn: date('starts_on').notNull(),
  endsOn: date('ends_on').notNull(),
  reason: text('reason'),
  createdBy: text('created_by').notNull().default('admin'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('blackouts_bed_dates_idx').on(t.bedId, t.startsOn, t.endsOn),
  check('blackout_ends_after_starts', sql`${t.endsOn} >= ${t.startsOn}`),
])

// ─── Tours ────────────────────────────────────────────────────────────────────

export const tours = pgTable('tours', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titleEn: text('title_en').notNull(),
  titleTh: text('title_th').notNull().default(''),
  titleZh: text('title_zh').notNull().default(''),
  descriptionEn: text('description_en').notNull().default(''),
  descriptionTh: text('description_th').notNull().default(''),
  descriptionZh: text('description_zh').notNull().default(''),
  durationMin: integer('duration_min').notNull(),
  priceThb: integer('price_thb').notNull(),
  maxPax: integer('max_pax').notNull().default(6),
  includesEn: text('includes_en').array().notNull().default(sql`'{}'::text[]`),
  coverBlobKey: text('cover_blob_key'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// ─── Tour Bookings ────────────────────────────────────────────────────────────

export const tourBookings = pgTable('tour_bookings', {
  id: serial('id').primaryKey(),
  reservationId: integer('reservation_id').references(() => reservations.id),
  guestId: integer('guest_id').notNull().references(() => guests.id),
  tourId: integer('tour_id').notNull().references(() => tours.id),
  tourDate: date('tour_date').notNull(),
  partySize: integer('party_size').notNull().default(1),
  status: tourBookingStatusEnum('status').notNull().default('pending'),
  totalThb: integer('total_thb').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('tour_bookings_tour_date_idx').on(t.tourId, t.tourDate),
  // Prevent same guest booking same tour on same date (partial — allows rebooking after cancel)
  uniqueIndex('tour_bookings_guest_tour_date_unique')
    .on(t.guestId, t.tourId, t.tourDate)
    .where(sql`${t.status} != 'cancelled'`),
])

// ─── Admin Users ──────────────────────────────────────────────────────────────

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  role: text('role').notNull().default('owner'),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// ─── Audit Log ────────────────────────────────────────────────────────────────

export const auditLog = pgTable('audit_log', {
  id: serial('id').primaryKey(),
  actor: text('actor').notNull(),                  // 'system' | 'admin' | 'owner-link' | 'guest'
  action: text('action').notNull(),                // e.g. 'reservation.confirmed'
  entity: text('entity').notNull(),                // table name
  entityId: integer('entity_id'),
  diff: jsonb('diff'),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('audit_log_entity_idx').on(t.entity, t.entityId),
  index('audit_log_at_idx').on(t.at),
])

// ─── Curated Events (admin-managed Thai/local events) ────────────────────────

export const curatedEvents = pgTable('curated_events', {
  id: serial('id').primaryKey(),
  titleEn: text('title_en').notNull(),
  titleTh: text('title_th').notNull().default(''),
  titleZh: text('title_zh').notNull().default(''),
  descriptionEn: text('description_en').notNull().default(''),
  descriptionTh: text('description_th').notNull().default(''),
  descriptionZh: text('description_zh').notNull().default(''),
  venue: text('venue').notNull().default(''),
  city: text('city').notNull().default('Ayutthaya'),
  eventDate: timestamp('event_date', { withTimezone: true }).notNull(),
  endDate: timestamp('end_date', { withTimezone: true }),                 // nullable — for multi-day events
  imageUrl: text('image_url'),
  ticketUrl: text('ticket_url'),
  priceMin: integer('price_min_thb'),
  category: text('category'),                                             // 'festival' | 'market' | 'concert' | 'food' | 'cultural' | 'sports'
  source: text('source').notNull().default('admin'),                      // 'admin' | 'eventpop' | 'tat'
  externalId: text('external_id').unique(),                               // External event ID if API-sourced
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('curated_events_date_idx').on(t.eventDate),
  index('curated_events_active_date_idx').on(t.active, t.eventDate),
])

// ─── Cached Events (Ticketmaster) ─────────────────────────────────────────────

export const cachedEvents = pgTable('cached_events', {
  id: serial('id').primaryKey(),
  externalId: text('external_id').notNull().unique(), // Ticketmaster event ID
  title: text('title').notNull(),
  venue: text('venue').notNull().default(''),
  city: text('city').notNull().default('Bangkok'),
  eventDate: timestamp('event_date', { withTimezone: true }).notNull(),
  imageUrl: text('image_url'),
  ticketUrl: text('ticket_url'),
  priceMin: integer('price_min_thb'),
  genre: text('genre'),
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, (t) => [
  index('cached_events_date_idx').on(t.eventDate),
  index('cached_events_expires_idx').on(t.expiresAt),
])

// ─── Cached Attractions (TAT Data API) ────────────────────────────────────────
// Historical buildings / temples around the hostel, synced daily by the
// events-flights cron. distanceKm is computed locally from the hostel coords.

export const cachedAttractions = pgTable('cached_attractions', {
  id: serial('id').primaryKey(),
  externalId: text('external_id').notNull().unique(),   // 'tat-place-<id>'
  name: text('name').notNull(),
  introduction: text('introduction'),
  category: text('category').notNull().default('Attraction'),
  latitude: real('latitude').notNull(),
  longitude: real('longitude').notNull(),
  distanceKm: real('distance_km').notNull(),
  imageUrl: text('image_url'),
  address: text('address'),
  province: text('province').notNull().default('Phra Nakhon Si Ayutthaya'),
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('cached_attractions_distance_idx').on(t.distanceKm),
])

export type CachedAttraction = typeof cachedAttractions.$inferSelect

// ─── Cached Flights (OpenSky Network) ─────────────────────────────────────────

export const cachedFlights = pgTable('cached_flights', {
  id: serial('id').primaryKey(),
  airportCode: text('airport_code').notNull(),        // 'DMK' | 'BKK'
  airportIcao: text('airport_icao').notNull(),        // 'VTBD' | 'VTBS'
  callsign: text('callsign').notNull(),
  originCountry: text('origin_country').notNull().default(''),
  departureIcao: text('departure_icao'),              // departure airport ICAO
  departureCity: text('departure_city'),
  scheduledArrival: timestamp('scheduled_arrival', { withTimezone: true }).notNull(),
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, (t) => [
  index('cached_flights_airport_idx').on(t.airportCode),
  index('cached_flights_arrival_idx').on(t.scheduledArrival),
  index('cached_flights_expires_idx').on(t.expiresAt),
])

// ─── Scheduled Flights (AviationStack — forward-looking arrivals) ─────────────

export const scheduledFlights = pgTable('scheduled_flights', {
  id: serial('id').primaryKey(),
  flightNumber: text('flight_number').notNull(),
  airportCode: text('airport_code').notNull(),           // 'BKK' | 'DMK'
  airlineIata: text('airline_iata'),
  airlineName: text('airline_name'),
  departureIata: text('departure_iata'),
  departureCity: text('departure_city'),
  scheduledArrival: timestamp('scheduled_arrival', { withTimezone: true }).notNull(),
  status: text('status'),                                // 'scheduled' | 'active' | 'landed' | 'cancelled'
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, (t) => [
  uniqueIndex('scheduled_flights_unique').on(t.flightNumber, t.scheduledArrival),
  index('scheduled_flights_airport_idx').on(t.airportCode),
  index('scheduled_flights_arrival_idx').on(t.scheduledArrival),
  index('scheduled_flights_expires_idx').on(t.expiresAt),
])

// ─── Cached Place Details (Google Places API New) ─────────────────────────────
// One row per Google Place ID. Covers both the hostel and nearby attractions.
// localId links back to the PLACES array id in src/lib/places.ts (e.g. 'wat-mahathat').

export const cachedPlaceDetails = pgTable('cached_place_details', {
  placeId: text('place_id').primaryKey(),      // Google Place ID (ChIJ...)
  localId: text('local_id'),                   // Our static Place id, nullable
  displayName: text('display_name').notNull().default(''),
  formattedAddress: text('formatted_address').notNull().default(''),
  lat: real('lat'),
  lng: real('lng'),
  rating: real('rating'),
  userRatingCount: integer('user_rating_count'),
  weekdayDescriptions: text('weekday_descriptions').array(),
  googleMapsUri: text('google_maps_uri'),
  websiteUri: text('website_uri'),
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, (t) => [
  index('cached_place_details_local_idx').on(t.localId),
  index('cached_place_details_expires_idx').on(t.expiresAt),
])

// ─── Cached Place Reviews (from hostel Google Place) ──────────────────────────

export const cachedPlaceReviews = pgTable('cached_place_reviews', {
  reviewName: text('review_name').primaryKey(), // Google resource name (places/.../reviews/...)
  placeId: text('place_id').notNull(),
  authorName: text('author_name').notNull().default(''),
  authorPhotoUri: text('author_photo_uri'),
  rating: integer('rating').notNull().default(5),
  textContent: text('text_content').notNull().default(''),
  languageCode: text('language_code').notNull().default('en'),
  publishTime: timestamp('publish_time', { withTimezone: true }),
  relativeTime: text('relative_time'),
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('cached_place_reviews_place_idx').on(t.placeId),
])

// ─── Cached Place Photos (from Google Places API New) ─────────────────────────

export const cachedPlacePhotos = pgTable('cached_place_photos', {
  id: serial('id').primaryKey(),
  placeId: text('place_id').notNull(),         // Google Place ID
  photoName: text('photo_name').notNull().unique(), // e.g. places/.../photos/...
  widthPx: integer('width_px').notNull().default(0),
  heightPx: integer('height_px').notNull().default(0),
  attributions: jsonb('attributions').notNull().default(sql`'[]'::jsonb`),
  position: integer('position').notNull().default(0),
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('cached_place_photos_place_position_idx').on(t.placeId, t.position),
])

// ─── Cached Walking Distances (hostel → each PLACES attraction) ───────────────

export const cachedDistance = pgTable('cached_distance', {
  localId: text('local_id').primaryKey(), // PLACES array id (e.g. 'wat-mahathat')
  walkingMeters: integer('walking_meters').notNull().default(0),
  walkingSeconds: integer('walking_seconds').notNull().default(0),
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull().defaultNow(),
})

// ─── Relations ────────────────────────────────────────────────────────────────

export const roomsRelations = relations(rooms, ({ many }) => ({
  beds: many(beds),
}))

export const bedsRelations = relations(beds, ({ one, many }) => ({
  room: one(rooms, { fields: [beds.roomId], references: [rooms.id] }),
  reservationBeds: many(reservationBeds),
  blackouts: many(blackouts),
  lockboxCodes: many(lockboxCodes),
}))

export const guestAccountsRelations = relations(guestAccounts, ({ many }) => ({
  guests: many(guests),
  savedFlights: many(savedFlights),
}))

export const guestsRelations = relations(guests, ({ one, many }) => ({
  account: one(guestAccounts, { fields: [guests.accountId], references: [guestAccounts.id] }),
  reservations: many(reservations),
  tourBookings: many(tourBookings),
}))

export const savedFlightsRelations = relations(savedFlights, ({ one }) => ({
  account: one(guestAccounts, { fields: [savedFlights.accountId], references: [guestAccounts.id] }),
}))

export const reservationsRelations = relations(reservations, ({ one, many }) => ({
  guest: one(guests, { fields: [reservations.guestId], references: [guests.id] }),
  reservationBeds: many(reservationBeds),
  tourBookings: many(tourBookings),
  lockboxCodes: many(lockboxCodes),
}))

export const reservationBedsRelations = relations(reservationBeds, ({ one }) => ({
  reservation: one(reservations, { fields: [reservationBeds.reservationId], references: [reservations.id] }),
  bed: one(beds, { fields: [reservationBeds.bedId], references: [beds.id] }),
}))

export const toursRelations = relations(tours, ({ many }) => ({
  tourBookings: many(tourBookings),
}))

export const tourBookingsRelations = relations(tourBookings, ({ one }) => ({
  reservation: one(reservations, { fields: [tourBookings.reservationId], references: [reservations.id] }),
  guest: one(guests, { fields: [tourBookings.guestId], references: [guests.id] }),
  tour: one(tours, { fields: [tourBookings.tourId], references: [tours.id] }),
}))

// ─── Consumed Tokens (replay protection) ─────────────────────────────────────
// One row per used magic-link / approval JWT. JTI is the PK — duplicate insert
// fails with a unique-constraint error, which we catch to reject replays.
// Housekeeping cron deletes rows where expiresAt < NOW().

export const consumedTokens = pgTable('consumed_tokens', {
  jti: text('jti').primaryKey(),
  consumedAt: timestamp('consumed_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
})

// ─── Type exports ─────────────────────────────────────────────────────────────

export type Room = typeof rooms.$inferSelect
export type NewRoom = typeof rooms.$inferInsert
export type Bed = typeof beds.$inferSelect
export type NewBed = typeof beds.$inferInsert
export type Guest = typeof guests.$inferSelect
export type NewGuest = typeof guests.$inferInsert
export type Reservation = typeof reservations.$inferSelect  // includes ownerEmailStatus
export type NewReservation = typeof reservations.$inferInsert
export type EmailKind = (typeof emailKindEnum.enumValues)[number]
export type ReservationBed = typeof reservationBeds.$inferSelect
export type Blackout = typeof blackouts.$inferSelect
export type Tour = typeof tours.$inferSelect
export type TourBooking = typeof tourBookings.$inferSelect
export type AuditLogEntry = typeof auditLog.$inferSelect
export type CachedEvent = typeof cachedEvents.$inferSelect
export type CachedFlight = typeof cachedFlights.$inferSelect
export type GuestAccount = typeof guestAccounts.$inferSelect
export type ConsumedToken = typeof consumedTokens.$inferSelect
export type NewGuestAccount = typeof guestAccounts.$inferInsert
export type SavedFlight = typeof savedFlights.$inferSelect
export type NewSavedFlight = typeof savedFlights.$inferInsert
export type CuratedEvent = typeof curatedEvents.$inferSelect
export type NewCuratedEvent = typeof curatedEvents.$inferInsert
export type ScheduledFlight = typeof scheduledFlights.$inferSelect
export type NewScheduledFlight = typeof scheduledFlights.$inferInsert
export type CachedPlaceDetail = typeof cachedPlaceDetails.$inferSelect
export type CachedPlaceReview = typeof cachedPlaceReviews.$inferSelect
export type CachedPlacePhoto = typeof cachedPlacePhotos.$inferSelect
export type CachedDistance = typeof cachedDistance.$inferSelect
