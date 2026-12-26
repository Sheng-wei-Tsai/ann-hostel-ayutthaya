'use client'

// Multi-step booking flow: Dates → Beds → Guest details → Submit request
// No payment at booking time — owner approves, guest pays cash on arrival.

import * as React from 'react'
import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Check } from 'lucide-react'
import { DateRangePicker } from '@/components/booking/DateRangePicker'
import { BedSeatMap, type BedOption } from '@/components/booking/BedSeatMap'
import { StickyBookBar } from '@/components/booking/StickyBookBar'
import { useAvailabilityStream } from '@/lib/hooks/useAvailabilityStream'
import { createPendingReservation } from '@/server/actions/createPendingReservation'
import { bangkokDate } from '@/lib/stay-window'
import { buildPricingBreakdown, calculateNights } from '@/lib/pricing'
import { formatThb } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ChevronLeft, Loader2 } from 'lucide-react'

const STEPS = ['dates', 'beds', 'guest'] as const
type Step = (typeof STEPS)[number]

const PRICE_PER_NIGHT = 350

const ALL_BEDS: BedOption[] = [
  { id: 1, label: 'A', roomCode: 'male-dorm', gender: 'male' },
  { id: 2, label: 'B', roomCode: 'male-dorm', gender: 'male' },
  { id: 3, label: 'C', roomCode: 'male-dorm', gender: 'male' },
  { id: 4, label: 'D', roomCode: 'male-dorm', gender: 'male' },
  { id: 5, label: 'A', roomCode: 'female-dorm', gender: 'female' },
  { id: 6, label: 'B', roomCode: 'female-dorm', gender: 'female' },
  { id: 7, label: 'C', roomCode: 'female-dorm', gender: 'female' },
  { id: 8, label: 'D', roomCode: 'female-dorm', gender: 'female' },
]

function BookPageInner({ locale }: { locale: string }) {
  const t = useTranslations('book')
  const router = useRouter()
  const searchParams = useSearchParams()

  const from = searchParams.get('from')
  const to = searchParams.get('to')
  const validDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day
  const nights = from && to ? calculateNights(from, to) : 0
  const invalid = (from !== null && (!validDay(from) || from < bangkokDate())) ||
    (to !== null && (!validDay(to) || !from || nights < 1 || nights > 30))
  // A URL can supply a date range, but never a bed selection.
  const [step, setStepState] = useState<Step>(
    !invalid && from && to && searchParams.get('step') === 'beds' ? 'beds' : 'dates'
  )
  const [checkIn, setCheckIn] = useState<string | null>(invalid ? null : from)
  const [checkOut, setCheckOut] = useState<string | null>(invalid ? null : to)
  const [selectedBedIds, setSelectedBedIds] = useState<number[]>([])
  const [guestGender, setGuestGender] = useState<'male' | 'female' | null>(null)
  const [error, setError] = useState<string | null>(invalid ? t('dates.invalidStay') : null)
  const [loading, setLoading] = useState(false)

  function setStep(s: Step) {
    setStepState(s)
    const params = new URLSearchParams(searchParams.toString())
    params.set('step', s)
    if (checkIn) params.set('from', checkIn)
    if (checkOut) params.set('to', checkOut)
    router.replace(`?${params.toString()}`, { scroll: false })
  }

  const { beds: liveAvailability } = useAvailabilityStream({
    from: checkIn ?? '',
    to: checkOut ?? '',
    enabled: !!(checkIn && checkOut),
  })

  // Once a stay is chosen, bring Continue into view if it is below the fold or
  // behind the cookie banner (html's scroll-padding accounts for the banner).
  const continueRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (checkIn && checkOut) continueRef.current?.scrollIntoView({ block: 'nearest' })
  }, [checkIn, checkOut])

  function toggleBed(bedId: number) {
    setSelectedBedIds((prev) =>
      prev.includes(bedId) ? prev.filter((id) => id !== bedId) : [...prev, bedId]
    )
  }

  useEffect(() => {
    if (selectedBedIds.length > 0) {
      const firstBed = ALL_BEDS.find((b) => b.id === selectedBedIds[0])
      setGuestGender(firstBed?.gender ?? null)
    } else {
      setGuestGender(null)
    }
  }, [selectedBedIds])

  async function handleCreateReservation(guestData: Parameters<typeof createPendingReservation>[0]) {
    setLoading(true)
    setError(null)

    const result = await createPendingReservation(guestData)

    if (!result.ok) {
      setError(result.error)
      setLoading(false)
      return
    }

    router.push(`/${locale}/confirmation/${result.reservationCode}`)
  }

  const pricing =
    checkIn && checkOut && selectedBedIds.length > 0
      ? buildPricingBreakdown(selectedBedIds.length, checkIn, checkOut, PRICE_PER_NIGHT, 0)
      : null

  const stepIndex = STEPS.indexOf(step)

  const romanNumerals = ['i', 'ii', 'iii']

  return (
    <main className="min-h-[100dvh] bg-cream pb-28 md:pb-16">
      <div className="max-w-content mx-auto px-5 sm:px-6 lg:px-10 pt-7 sm:pt-10 lg:pt-20 lg:grid lg:grid-cols-[1fr_280px] lg:gap-16 lg:items-start">
        {pricing && (
          <aside className="hidden lg:block lg:order-last">
            <div className="sticky top-24 space-y-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-charcoal/90">
                {t('summary.title')}
              </p>
              <div className="space-y-3 font-body">
                <div className="flex justify-between items-baseline text-xs text-charcoal/90">
                  <span className="font-mono">{checkIn}</span>
                  <span className="font-mono">{checkOut}</span>
                </div>
                <div className="h-px bg-charcoal/10" />
                <div className="flex justify-between items-baseline text-sm text-charcoal/90">
                  <span>{t('summary.nights', { count: pricing.nights })}</span>
                  <span className="font-mono">×{pricing.bedCount}</span>
                </div>
                <div className="h-px bg-charcoal/10" />
                <div className="flex justify-between items-baseline">
                  <span className="text-xs font-mono uppercase tracking-wider text-charcoal/90">
                    {t('summary.payOnArrival')} · {formatThb(pricing.effectiveRateThb)} × {pricing.nights} × {pricing.bedCount}
                  </span>
                  <span className="font-display text-2xl text-brown">{formatThb(pricing.subtotalThb)}</span>
                </div>
              </div>
            </div>
          </aside>
        )}
        <div>
          <header className="mb-10 sm:mb-14 lg:mb-16">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-charcoal/90 mb-3 sm:mb-4">
              unit 2 · ayutthaya
            </p>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl lowercase text-brown leading-[0.95] tracking-tight text-balance">
              {t('title').toLowerCase()}.
            </h1>
          </header>

          <p aria-live="polite" className="text-sm text-brown mb-2">
            {t('stepProgress', { current: stepIndex + 1, total: STEPS.length, stepName: t(`steps.${step}`) })}
          </p>
          <nav aria-label={t('title')} className="flex flex-wrap items-baseline gap-x-5 gap-y-2 sm:gap-6 mb-10 sm:mb-14 font-mono text-xs">
            {stepIndex > 0 && (
              <button
                onClick={() => setStep(STEPS[stepIndex - 1]!)}
                className="text-charcoal/90 hover:text-brown transition-colors -ml-1 pr-2"
                aria-label={t('goBack')}
              >
                <ChevronLeft size={14} strokeWidth={1.5} className="inline" />
              </button>
            )}
            {STEPS.map((s, i) => {
              const active = i === stepIndex
              const done = i < stepIndex
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => done && setStep(s)}
                  aria-current={active ? 'step' : undefined}
                  disabled={!done}
                  className={cn(
                    'flex items-baseline gap-2 lowercase tracking-wider transition-colors',
                    active && 'text-brown',
                    done && 'text-charcoal/90 hover:text-brown cursor-pointer',
                    !active && !done && 'text-charcoal/25 cursor-default',
                  )}
                >
                  <span className="tabular-nums">{romanNumerals[i]}.</span>
                  <span className="font-body normal-case">{t(`steps.${s}`)}</span>
                  {done && <Check size={11} strokeWidth={1.5} aria-hidden="true" />}
                </button>
              )
            })}
          </nav>

          {error && (
            <div role="alert" className="mb-8 border-l-2 border-error pl-4 py-1 text-sm font-body text-error">
              {error}
            </div>
          )}

          {step === 'dates' && (
            <div className="space-y-12 step-enter">
              <DateRangePicker
                checkIn={checkIn}
                checkOut={checkOut}
                onChange={(ci, co) => {
                  setError(null)
                  setCheckIn(ci)
                  setCheckOut(co)
                  setSelectedBedIds([])
                  const params = new URLSearchParams(searchParams.toString())
                  if (ci) params.set('from', ci); else params.delete('from')
                  if (co) params.set('to', co); else params.delete('to')
                  params.set('step', 'dates')
                  router.replace(`?${params.toString()}`, { scroll: false })
                }}
                doubleMonth
              />
              <div className="pt-6 border-t border-charcoal/10">
                <Button ref={continueRef} size="lg" className="w-full sm:w-auto" disabled={!checkIn || !checkOut} onClick={() => setStep('beds')}>
                  {t('dates.continue')} →
                </Button>
              </div>
            </div>
          )}

          {step === 'beds' && (
            <div className="space-y-12 step-enter">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-charcoal/90 mb-6">
                  {t('beds.title')}
                </p>
                <BedSeatMap
                  beds={ALL_BEDS}
                  availability={liveAvailability}
                  selectedBedIds={selectedBedIds}
                  guestGender={guestGender}
                  checkIn={checkIn}
                  checkOut={checkOut}
                  onToggleBed={toggleBed}
                />
              </div>

              {pricing && (
                <div className="pt-6 border-t border-charcoal/10 flex items-baseline justify-between font-body lg:hidden">
                  <span className="text-xs font-mono uppercase tracking-wider text-charcoal/90">
                    {t('summary.payOnArrival')} · {formatThb(pricing.effectiveRateThb)} × {pricing.nights} × {pricing.bedCount}
                  </span>
                  <span className="font-display text-2xl text-brown">{formatThb(pricing.subtotalThb)}</span>
                </div>
              )}

              <div className="pt-6 border-t border-charcoal/10">
                <Button size="lg" className="w-full sm:w-auto" disabled={selectedBedIds.length === 0}
                  onClick={() => setStep('guest')}>
                  {t('beds.continue')} →
                </Button>
              </div>
            </div>
          )}

          {step === 'guest' && (
            <div className="step-enter">
              <GuestStep
                checkIn={checkIn!}
                checkOut={checkOut!}
                bedIds={selectedBedIds}
                guestGender={guestGender}
                locale={locale}
                loading={loading}
                onSubmit={handleCreateReservation}
              />
            </div>
          )}
        </div>
      </div>

      <StickyBookBar
        checkIn={checkIn}
        checkOut={checkOut}
        selectedBedCount={selectedBedIds.length}
        pricePerNightThb={PRICE_PER_NIGHT}
        onBook={() => step === 'dates' ? setStep('beds') : setStep('guest')}
      />
    </main>
  )
}

function GuestStep({
  checkIn,
  checkOut,
  bedIds,
  guestGender,
  locale,
  loading,
  onSubmit,
}: {
  checkIn: string
  checkOut: string
  bedIds: number[]
  guestGender: 'male' | 'female' | null
  locale: string
  loading: boolean
  onSubmit: (data: Parameters<typeof createPendingReservation>[0]) => void
}) {
  const t = useTranslations('book.guest')

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [country] = useState('')
  const [gender, setGender] = useState<'male' | 'female'>(guestGender ?? 'male')
  const [idLast4] = useState('')
  const [marketing] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function validateFullName(value: string): string | null {
    if (!value.trim() || value.trim().length < 2) return t('errors.fullNameRequired')
    return null
  }
  function validateEmail(value: string): string | null {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return t('errors.emailInvalid')
    return null
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    const nameErr = validateFullName(fullName)
    const emailErr = validateEmail(email)
    if (nameErr) errs.fullName = nameErr
    if (emailErr) errs.email = emailErr
    if (Object.keys(errs).length > 0) { setErrors(errs); return }

    onSubmit({
      checkIn,
      checkOut,
      bedIds,
      guest: {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone || undefined,
        country: country || undefined,
        gender,
        idDocumentLast4: idLast4 || undefined,
        marketingOptIn: marketing,
      },
      locale: locale as 'en' | 'th' | 'zh',
    })
  }

  const inputClass = (hasError?: boolean) => cn(
    'block w-full bg-transparent border-0 border-b py-2 text-base font-body text-charcoal',
    'placeholder:text-charcoal/90 focus:outline-none focus:border-brown transition-colors',
    hasError ? 'border-error' : 'border-charcoal/15',
  )
  const labelClass = 'block font-mono text-[10px] uppercase tracking-[0.18em] text-charcoal/90 mb-2'

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-charcoal/90">
        {t('title')}
      </p>

      <div>
        <label htmlFor="g-name" className={labelClass}>
          {t('fullName')} <span className="text-error">*</span>
        </label>
        <input
          id="g-name"
          type="text"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value)
            if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }))
          }}
          onBlur={(e) => {
            const err = validateFullName(e.target.value)
            if (err) setErrors((prev) => ({ ...prev, fullName: err }))
          }}
          autoComplete="name"
          aria-invalid={!!errors.fullName}
          aria-describedby={errors.fullName ? 'fullName-error' : undefined}
          className={inputClass(!!errors.fullName)}
        />
        {errors.fullName && (
          <p id="fullName-error" className="mt-2 text-xs font-mono text-error">{errors.fullName}</p>
        )}
      </div>

      <div>
        <label htmlFor="g-email" className={labelClass}>
          {t('email')} <span className="text-error">*</span>
        </label>
        <input
          id="g-email"
          type="email"
          inputMode="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (errors.email) setErrors((prev) => ({ ...prev, email: '' }))
          }}
          onBlur={(e) => {
            if (!e.target.value) return
            const err = validateEmail(e.target.value)
            if (err) setErrors((prev) => ({ ...prev, email: err }))
          }}
          autoComplete="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? 'email-error' : undefined}
          className={inputClass(!!errors.email)}
        />
        {errors.email && (
          <p id="email-error" className="mt-2 text-xs font-mono text-error">{errors.email}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
        <div>
          <label htmlFor="g-phone" className={labelClass}>{t('phone')}</label>
          <input id="g-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel"
            className={inputClass()}
          />
        </div>
        <div>
          <label htmlFor="g-gender" className={labelClass}>
            {t('gender')} <span className="text-error">*</span>
          </label>
          <select
            id="g-gender"
            value={gender}
            onChange={(e) => setGender(e.target.value as 'male' | 'female')}
            className={cn(inputClass(), 'appearance-none cursor-pointer pr-6')}
          >
            <option value="male">{t('male')}</option>
            <option value="female">{t('female')}</option>
          </select>
        </div>
      </div>

      <div className="pt-6 border-t border-charcoal/10">
        <p className="text-sm font-body text-charcoal/90 leading-relaxed">
          {t('cashNote')}
        </p>
      </div>

      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={loading}>
        {loading ? (
          <span className="flex items-center gap-2">
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            {t('submitting')}
          </span>
        ) : `${t('submit')} →`}
      </Button>
    </form>
  )
}

// Unwrap async params via React.use() — correct Next.js 15 pattern for client pages.
function BookPageRoot({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = React.use(params)
  return <BookPageInner locale={locale} />
}

export default function BookPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  return (
    <Suspense>
      <BookPageRoot params={params} />
    </Suspense>
  )
}
