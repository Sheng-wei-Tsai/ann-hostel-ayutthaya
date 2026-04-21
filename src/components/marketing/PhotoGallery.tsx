'use client'

import { useState } from 'react'
import Image from 'next/image'
import Lightbox from 'yet-another-react-lightbox'
import 'yet-another-react-lightbox/styles.css'

interface GalleryImage {
  src: string
  alt: string
}

interface PhotoGalleryProps {
  images: GalleryImage[]
  className?: string
}

export function PhotoGallery({ images, className = '' }: PhotoGalleryProps) {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)

  const slides = images.map((img) => ({ src: img.src }))

  return (
    <>
      <div className={`grid grid-cols-2 lg:grid-cols-3 gap-2 ${className}`}>
        {images.map((img, i) => (
          <button
            key={img.src}
            type="button"
            onClick={() => { setIndex(i); setOpen(true) }}
            className="relative aspect-[4/3] overflow-hidden rounded-xl bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-celadon"
            aria-label={img.alt}
          >
            <Image
              src={img.src}
              alt={img.alt}
              fill
              sizes="(min-width: 1024px) 33vw, 50vw"
              className="object-cover transition-transform duration-base group-hover:scale-105"
            />
          </button>
        ))}
      </div>

      <Lightbox
        open={open}
        close={() => setOpen(false)}
        index={index}
        slides={slides}
      />
    </>
  )
}
