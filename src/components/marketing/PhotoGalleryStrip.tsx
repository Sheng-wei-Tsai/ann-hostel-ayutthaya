'use client'

import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { useState } from 'react'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'
import { COMMON_PHOTOS, ROOM_PHOTOS } from '@/lib/photos'

// Exactly 9 photos: the 2×2 hero + 8 squares tile a 4-column grid into three
// full rows (12 cells) with no leftover gap on desktop.
const PHOTOS = [
  { src: COMMON_PHOTOS.exteriorHero,             alt: 'UNIT 2 Hostel exterior' },
  { src: ROOM_PHOTOS['male-dorm'].hero,           alt: 'Male dormitory' },
  { src: ROOM_PHOTOS['female-dorm'].gallery[1],   alt: 'Female dormitory' },
  { src: ROOM_PHOTOS['male-dorm'].gallery[0],     alt: 'Bunk beds' },
  { src: ROOM_PHOTOS['female-dorm'].gallery[0],   alt: 'Female dorm beds' },
  { src: ROOM_PHOTOS['male-dorm'].gallery[2],     alt: 'Room entry' },
  { src: COMMON_PHOTOS.lockers,                  alt: 'Storage lockers' },
  { src: COMMON_PHOTOS.shower,                   alt: 'Shower room' },
  { src: COMMON_PHOTOS.selfCheckinKeys,          alt: 'Self check-in' },
]

export function PhotoGalleryStrip() {
  const t = useTranslations('gallery')
  const [lightbox, setLightbox] = useState<number | null>(null)
  const heroPhoto = PHOTOS[0]!
  const restPhotos = PHOTOS.slice(1)

  const prev = () => setLightbox((i) => (i === null ? null : (i - 1 + PHOTOS.length) % PHOTOS.length))
  const next = () => setLightbox((i) => (i === null ? null : (i + 1) % PHOTOS.length))

  return (
    <section className="bg-cream py-14 sm:py-16 md:py-20 px-5">
      <div className="max-w-content mx-auto">
        <RevealOnScroll>
          <div className="section-rule justify-start mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
          </div>
          <div className="flex items-end justify-between mb-6 sm:mb-8">
            <div>
              <h2 className="font-display text-3xl md:text-4xl text-brown">{t('title')}</h2>
              <p className="font-body text-charcoal/45 mt-1 text-sm">{t('subtitle')}</p>
            </div>
          </div>
        </RevealOnScroll>

        {/* Mosaic: 2×2 hero + 8 squares = three full rows on desktop, no gaps.
            Mobile: wide hero on top, then a 2-column square grid. */}
        <RevealOnScroll delay={60}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
            <button
              className="relative col-span-2 aspect-[4/3] md:aspect-auto md:row-span-2 md:h-full rounded-2xl overflow-hidden bg-sand group cursor-pointer"
              onClick={() => setLightbox(0)}
              aria-label={heroPhoto.alt}
            >
              <Image
                src={heroPhoto.src}
                alt={heroPhoto.alt}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-charcoal/0 group-hover:bg-charcoal/10 transition-colors duration-300" />
            </button>

            {/* Remaining photos */}
            {restPhotos.map((photo, i) => (
              <button
                key={photo.src}
                className="relative rounded-xl overflow-hidden aspect-square bg-sand group cursor-pointer"
                onClick={() => setLightbox(i + 1)}
                aria-label={photo.alt}
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(min-width: 768px) 25vw, 50vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-charcoal/0 group-hover:bg-charcoal/10 transition-colors duration-300" />
              </button>
            ))}
          </div>
        </RevealOnScroll>
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-50 bg-charcoal/95 flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          <button
            className="absolute top-5 right-5 text-cream/60 hover:text-cream transition-colors"
            onClick={() => setLightbox(null)}
            aria-label="Close"
          >
            <X size={28} />
          </button>
          <button
            className="absolute left-4 text-cream/60 hover:text-cream transition-colors p-2"
            onClick={(e) => { e.stopPropagation(); prev() }}
            aria-label="Previous"
          >
            <ChevronLeft size={36} />
          </button>
          <div
            className="relative w-full max-w-4xl mx-4 sm:mx-12 aspect-[4/3]"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={PHOTOS[lightbox]!.src}
              alt={PHOTOS[lightbox]!.alt}
              fill
              sizes="100vw"
              className="object-contain"
              priority
            />
          </div>
          <button
            className="absolute right-4 text-cream/60 hover:text-cream transition-colors p-2"
            onClick={(e) => { e.stopPropagation(); next() }}
            aria-label="Next"
          >
            <ChevronRight size={36} />
          </button>
          <p className="absolute bottom-5 text-cream/30 text-sm font-body">
            {lightbox + 1} / {PHOTOS.length}
          </p>
        </div>
      )}
    </section>
  )
}
