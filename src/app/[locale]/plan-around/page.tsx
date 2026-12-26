import { hostel } from '@/lib/hostel'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { GoogleMapEmbed } from '@/components/marketing/GoogleMapEmbed'
import { DurationPicker } from '@/components/marketing/DurationPicker'
import { PlaceCard } from '@/components/marketing/PlaceCard'
import { ItineraryDayHeader } from '@/components/marketing/ItineraryDayHeader'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'
import { Button } from '@/components/ui/button'
import { Link } from '@/lib/i18n'
import { DURATION_ORDER, getItinerary } from '@/lib/itineraries'
import { PLACES_MAP } from '@/lib/places'
import type { ItineraryDuration } from '@/lib/itineraries'

function formatArrivalTime(minsFromStart: number): string {
  const startHour = 9
  const totalMins = startHour * 60 + minsFromStart
  const h = Math.floor(totalMins / 60) % 24
  const m = totalMins % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'plan' })
  return {
    title: t('title'),
    description: t('subtitle'),
    openGraph: {
      title: `${t('title')} — UNIT 2 Ayutthaya`,
      description: t('subtitle'),
      type: 'website',
      locale,
      siteName: hostel.name,
    },
  }
}

interface PlanAroundPageProps {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ duration?: string }>
}

export default async function PlanAroundPage({ params, searchParams }: PlanAroundPageProps) {
  const { locale } = await params
  const { duration: rawDuration } = await searchParams

  const validDurations = new Set<string>(DURATION_ORDER)
  const duration: ItineraryDuration = (rawDuration && validDurations.has(rawDuration))
    ? (rawDuration as ItineraryDuration)
    : '3hr'

  const t = await getTranslations({ locale, namespace: 'plan' })
  const itinerary = getItinerary(duration)!

  const durationLabels = Object.fromEntries(
    DURATION_ORDER.map((d) => [d, t(`duration.${d}`)])
  ) as Record<ItineraryDuration, string>

  const allStops = itinerary.days.flatMap((day) => day.stops)
  const totalStops = allStops.length

  const paceLabel = t(`pace.${itinerary.pace}`)
  const transportLabel = t(`transport.${itinerary.modeOfTransport}`)

  const whatsappMsg = encodeURIComponent(
    `Hi! I'm interested in the ${durationLabels[duration]} plan from UNIT 2. Can you help me arrange a bicycle rental?`
  )
  const whatsappUrl = `${hostel.whatsapp}?text=${whatsappMsg}`

  return (
    <main id="main-content">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="pt-14 pb-12 sm:py-20 md:py-28 px-5 text-center max-w-3xl mx-auto">
        <KranokDivider className="py-5 sm:py-6" />
        <RevealOnScroll>
          <p className="font-body text-xs uppercase tracking-widest text-gold/70 mb-3 sm:mb-4">
            UNIT 2 · AYUTTHAYA
          </p>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl text-brown leading-tight mb-4 sm:mb-5 text-balance">
            {t('title')}
          </h1>
          <p className="font-body text-base md:text-lg text-charcoal/55 leading-relaxed mb-7 sm:mb-8">
            {t('subtitle')}
          </p>

          {/* Summary pill row */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-8 sm:mb-10 font-body text-xs text-charcoal/45">
            <span className="px-3 py-1.5 rounded-full bg-sand/60 border border-sand">
              {t('summary', { stops: totalStops, totalMins: itinerary.totalMins })}
            </span>
            <span className="px-3 py-1.5 rounded-full bg-sand/60 border border-sand">
              {paceLabel}
            </span>
            <span className="px-3 py-1.5 rounded-full bg-sand/60 border border-sand">
              {transportLabel}
            </span>
          </div>
        </RevealOnScroll>

        {/* Duration picker */}
        <Suspense
          fallback={
            <div className="flex flex-wrap gap-2 justify-center">
              {DURATION_ORDER.map((d) => (
                <div key={d} className="h-10 w-24 rounded-full bg-sand/40 animate-pulse" />
              ))}
            </div>
          }
        >
          <DurationPicker current={duration} labels={durationLabels} />
        </Suspense>

        {/* Bike rental note */}
        {itinerary.bikeRentalNote && (
          <RevealOnScroll>
            <p className="mt-8 font-body text-xs text-charcoal/40 italic max-w-md mx-auto leading-relaxed">
              {locale === 'th'
                ? itinerary.bikeRentalNote.th
                : locale === 'zh' || locale === 'zh-TW'
                  ? itinerary.bikeRentalNote.zh
                  : itinerary.bikeRentalNote.en}
            </p>
          </RevealOnScroll>
        )}
      </section>

      {/* ── Itinerary timeline ───────────────────────────────────────────── */}
      <section className="px-5 pb-20 max-w-content mx-auto">
        {itinerary.days.map((day, dayIndex) => {
          const dayLabel = locale === 'th'
            ? day.labelTh
            : locale === 'zh' || locale === 'zh-TW'
              ? day.labelZh
              : day.labelEn

          const dayMins = day.stops.length > 0
            ? (day.stops[day.stops.length - 1]!.arriveAfterMins +
               (PLACES_MAP[day.stops[day.stops.length - 1]!.placeId]?.visitMins ?? 60))
            : 0

          let globalStopOffset = 0
          for (let i = 0; i < dayIndex; i++) {
            globalStopOffset += itinerary.days[i]!.stops.length
          }

          return (
            <div key={dayIndex}>
              <ItineraryDayHeader
                label={dayLabel}
                stopCount={day.stops.length}
                totalMins={dayMins}
                dayIndex={dayIndex}
                totalDays={itinerary.days.length}
                minutesLabel={t('minutesAbbr')}
                stopsLabel={t('stopsLabel')}
              />

              <div className="space-y-4">
                {day.stops.map((stop, stopIndex) => {
                  const place = PLACES_MAP[stop.placeId]
                  if (!place) return null

                  const note = locale === 'th'
                    ? stop.noteTh
                    : locale === 'zh' || locale === 'zh-TW'
                      ? stop.noteZh
                      : stop.noteEn

                  return (
                    <RevealOnScroll key={stop.placeId} delay={stopIndex * 40}>
                      <PlaceCard
                        place={place}
                        locale={locale}
                        stopNumber={globalStopOffset + stopIndex + 1}
                        arrivalTime={formatArrivalTime(stop.arriveAfterMins)}
                        note={note}
                        tipLabel={t('tip')}
                        fromHostelLabel={t.raw('fromHostel') as string}
                        entryFreeLabel={t('entry.free')}
                        entryFeeLabel={t.raw('entry.thb') as string}
                        openLabel={t.raw('openHours') as string}
                      />
                    </RevealOnScroll>
                  )
                })}
              </div>
            </div>
          )
        })}
      </section>

      <KranokDivider />

      {/* ── Map ──────────────────────────────────────────────────────────── */}
      <section className="py-12 sm:py-16 px-5 max-w-content mx-auto">
        <RevealOnScroll className="text-center mb-8 sm:mb-10">
          <div className="section-rule">
            <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
          </div>
          <h2 className="font-display text-3xl md:text-4xl text-brown mb-3">{t('mapLegend')}</h2>
          <p className="font-body text-sm text-charcoal/45">
            {t('mapHostelNote', { hostelName: hostel.name })}
          </p>
        </RevealOnScroll>

        <GoogleMapEmbed height={420} className="mb-6" placeId={hostel.placeId} />

        {/* Static stop legend */}
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-2 pt-4 border-t border-sand">
          {allStops.map((stop, i) => {
            const place = PLACES_MAP[stop.placeId]
            if (!place) return null
            const name = locale === 'th'
              ? place.nameTh
              : locale === 'zh' || locale === 'zh-TW'
                ? place.nameZh
                : place.nameEn
            return (
              <div key={stop.placeId} className="flex items-start gap-2.5 py-2">
                <span className="font-display text-xs text-gold/50 w-5 shrink-0 tabular-nums mt-0.5">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="font-body text-sm text-charcoal/65 leading-snug">{name}</span>
              </div>
            )
          })}
        </div>
      </section>

      {/* ── CTAs ─────────────────────────────────────────────────────────── */}
      <section className="py-14 sm:py-20 px-5 bg-charcoal">
        <RevealOnScroll className="max-w-lg mx-auto text-center space-y-5 sm:space-y-6">
          <div className="w-8 h-px bg-gold/40 mx-auto" />
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl text-cream">
            {t('ctaHeadline')}
          </h2>
          <p className="font-body text-base text-cream/50 leading-relaxed">
            {t('ctaBody')}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Button asChild variant="primary" size="lg">
              <Link href="/book">{t('ctaBook')}</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-cream/20 text-cream/70 hover:bg-cream/10"
            >
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                {t('ctaWhatsapp')}
              </a>
            </Button>
          </div>
        </RevealOnScroll>
      </section>
    </main>
  )
}
