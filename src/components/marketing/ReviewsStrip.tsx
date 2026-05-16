import { getTranslations } from 'next-intl/server'
import { eq, desc } from 'drizzle-orm'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'
import { getDb } from '@/lib/db'
import { cachedPlaceReviews } from '@db/schema'
import { REVIEWS } from '@/lib/reviews'

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span
          key={i}
          className={i < rating ? 'text-gold' : 'text-sand'}
          aria-hidden="true"
        >
          ★
        </span>
      ))}
    </div>
  )
}

export async function ReviewsStrip() {
  const t = await getTranslations('reviews')

  const hostelPlaceId = process.env.GOOGLE_HOSTEL_PLACE_ID
  const db = getDb()

  const liveReviews = hostelPlaceId
    ? await db
        .select()
        .from(cachedPlaceReviews)
        .where(eq(cachedPlaceReviews.placeId, hostelPlaceId))
        .orderBy(desc(cachedPlaceReviews.rating))
        .limit(6)
    : []

  const usingLive = liveReviews.length > 0

  return (
    <section className="py-24 px-5 bg-cream" aria-labelledby="reviews-heading">
      <div className="max-w-content mx-auto">
        <RevealOnScroll className="text-center mb-16">
          <div className="section-rule">
            <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
          </div>
          <h2 id="reviews-heading" className="font-display text-4xl md:text-5xl text-brown">
            {t('title')}
          </h2>
          <p className="font-body text-sm text-charcoal/50 mt-3">{t('subtitle')}</p>
        </RevealOnScroll>

        {usingLive ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {liveReviews.map((review, i) => (
              <RevealOnScroll key={review.reviewName} delay={i * 60}>
                <figure className="bg-white rounded-2xl border border-sand/60 shadow-card p-6 flex flex-col gap-3 h-full">
                  <StarRating rating={review.rating} />
                  <blockquote className="font-body text-sm text-charcoal/70 leading-relaxed flex-1">
                    &ldquo;{review.textContent}&rdquo;
                  </blockquote>
                  <figcaption className="font-body text-xs text-charcoal/40 font-medium tracking-wide uppercase">
                    {review.authorName}
                    {review.relativeTime ? ` · ${review.relativeTime}` : ''}
                  </figcaption>
                </figure>
              </RevealOnScroll>
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {REVIEWS.map((review, i) => (
              <RevealOnScroll key={review.id} delay={i * 60}>
                <figure className="bg-white rounded-2xl border border-sand/60 shadow-card p-6 flex flex-col gap-3 h-full">
                  <StarRating rating={review.rating} />
                  <blockquote className="font-body text-sm text-charcoal/70 leading-relaxed flex-1">
                    &ldquo;{t(`items.${review.textKey}`)}&rdquo;
                  </blockquote>
                  <figcaption className="font-body text-xs text-charcoal/40 font-medium tracking-wide uppercase">
                    {review.name} · {review.country}
                  </figcaption>
                </figure>
              </RevealOnScroll>
            ))}
          </div>
        )}

        <RevealOnScroll className="text-center mt-10">
          <p className="font-body text-xs text-charcoal/35">
            {usingLive ? t('sourceGoogle') : t('source')}
          </p>
        </RevealOnScroll>
      </div>
    </section>
  )
}
