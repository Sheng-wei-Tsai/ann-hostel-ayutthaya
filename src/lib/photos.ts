// Photo manifest — maps semantic names to optimized WebP paths in public/photos/.
// All paths are served by Next.js static file serving.
// Source: rooms/ and outlook/ at repo root, optimized via pnpm photos:optimize.

export const ROOM_PHOTOS = {
  'male-dorm': {
    hero: '/photos/rooms/male-rooms.webp',
    gallery: [
      '/photos/rooms/beds-1.webp',
      '/photos/rooms/beds-2.webp',
      '/photos/rooms/male-rooms-entry.webp',
      '/photos/rooms/lockers-1.webp',
      '/photos/rooms/shower-1.webp',
    ],
  },
  'female-dorm': {
    hero: '/photos/rooms/female-bed-1.webp',
    gallery: [
      '/photos/rooms/female-bed-2.webp',
      '/photos/rooms/females-rooms.webp',
      '/photos/rooms/females-rooms-entry.webp',
      '/photos/rooms/lockers-2.webp',
      '/photos/rooms/shower-2.webp',
    ],
  },
} as const

export const COMMON_PHOTOS = {
  exteriorHero: '/photos/outlook/exterior-1.webp',
  exterior: [
    '/photos/outlook/exterior-1.webp',
    '/photos/outlook/exterior-2.webp',
  ],
  selfCheckinKeys: '/photos/rooms/self-check-in-keys.webp',
  bathroom: '/photos/rooms/public-toilet.webp',
  shower: '/photos/rooms/shower-1.webp',
  lockers: '/photos/rooms/lockers-1.webp',
} as const

export type RoomSlugWithPhotos = keyof typeof ROOM_PHOTOS
