'use client'

// Multi-step booking flow: Dates → Beds → Guest details + Payment
// CLAUDE.md: all mutations via server actions; Stripe Elements for payment.

import * as React from 'react'
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { loadStripe } from '@stripe/stripe-js'
import { Elements } from '@stripe/react-stripe-js'
import { cn } from '@/lib/utils'
import { DateRangePicker } from '@/components/booking/DateRangePicker'
import { BedSeatMap, type BedOption } from '@/components/booking/BedSeatMap'
import { CheckoutForm } from '@/components/booking/CheckoutForm'
import { StickyBookBar } from '@/components/booking/StickyBookBar'
import { useAvailabilityStream } from '@/lib/hooks/useAvailabilityStream'
import { createPendingReservation } from '@/server/actions/createPendingReservation'
import { buildPricingBreakdown } from '@/lib/pricing'
import { formatThb } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ChevronLeft } from 'lucide-react'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PK!)

const STEPS = ['dates', 'beds', 'guest'] as const
type Step = (typeof STEPS)[number]

const DEPOSIT_PERCENT = parseInt(process.env.NEXT_PUBLIC_DEPOSIT_PERCENT ?? '30', 10)
const PRICE_PER_NIGHT = 350

// Static bed options — matches DB seed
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

  const [step, setStep] = useState<Step>('dates')
  const [checkIn, setCheckIn] = useState<string | null>(searchParams.get('from'))
  const [checkOut, setCheckOut] = useState<string | null>(searchParams.get('to'))
  const [selectedBedIds, setSelectedBedIds] = useState<number[]>([])
  const [guestGender, setGuestGender] = useState<'male' | 'female' | null>(null)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [reservationCode, setReservationCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const { beds: liveAvailability } = useAvailabilityStream({
    from: checkIn ?? '',
    to: checkOut ?? '',
    enabled: !!(checkIn && checkOut),
  })

  function toggleBed(bedId: number) {
    setSelectedBedIds((prev) =>
      prev.includes(bedId) ? prev.filter((id) => id !== bedId) : [...prev, bedId]
    )
  }

  // Infer guest gender from first selected bed
  useEffect(() => {
    if (selectedBedIds.length > 0) {
      const firstBed = ALL_BEDS.find((b) => b.id === selectedBedIds[0])
      setGuestGender(firstBed?.gender ?? null)
    } else {
      setGuestGender(null)
    }
  }, [selectedBedIds])

  async function handleProceedToPayment() {
    if (!checkIn || !checkOut || selectedBedIds.length === 0) return
    setLoading(true)
    setError(null)

    // We need guest details — move to checkout step
    setStep('guest')
    setLoading(false)
  }

  async function handleCreateReservation(guestData: Parameters<typeof createPendingReservation>[0]) {
    setLoading(true)
    setError(null)

    const result = await createPendingReservation(guestData)

    if (!result.ok) {
      setError(result.error)
      setLoading(false)
      return
    }

    setClientSecret(result.clientSecret)
    setLoading(false)
  }

  function handlePaymentSuccess(code: string) {
    router.push(`/${locale}/confirmation/${code}`)
  }

  const pricing =
    checkIn && checkOut && selectedBedIds.length > 0
      ? buildPricingBreakdown(selectedBedIds.length, checkIn, checkOut, PRICE_PER_NIGHT, DEPOSIT_PERCENT)
      : null

  const stepIndex = STEPS.indexOf(step)

  return (
    <main className="min-h-screen bg-cream pb-28 md:pb-12">
      <div className="max-w-content mx-auto px-5 py-10 lg:grid lg:grid-cols-3 lg:gap-10 lg:items-start">
      {/* Desktop sidebar — order-last so it renders after steps on mobile */}
      {pricing && (
        <aside className="hidden lg:block lg:col-span-1 lg:order-last">
          <div className="sticky top-24 rounded-2xl bg-white border border-sand shadow-card p-6 space-y-4">
            <h3 className="font-display text-lg text-brown">{t('summary.title')}</h3>
            <div className="space-y-2 text-sm font-body">
              <div className="flex justify-between text-charcoal/70">
                <span>{checkIn} → {checkOut}</span>
                <span className="text-charcoal font-medium">{pricing.nights}n</span>
              </div>
              <div className="flex justify-between text-charcoal/70">
                <span>{pricing.bedCount} bed{pricing.bedCount !== 1 ? 's' : ''} × {pricing.nights} night{pricing.nights !== 1 ? 's' : ''}</span>
                <strong className="text-charcoal">{formatThb(pricing.subtotalThb)}</strong>
              </div>
              <div className="border-t border-sand pt-2 flex justify-between text-charcoal/50 text-xs">
                <span>Deposit ({DEPOSIT_PERCENT}%)</span>
                <span className="text-terracotta font-medium">{formatThb(pricing.depositThb)}</span>
              </div>
              <div className="flex justify-between text-charcoal/50 text-xs">
                <span>Balance at hostel</span>
                <span>{formatThb(pricing.balanceDueThb)}</span>
              </div>
            </div>
          </div>
        </aside>
      )}
      <div className="lg:col-span-2">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          {stepIndex > 0 && (
            <button
              onClick={() => setStep(STEPS[stepIndex - 1]!)}
              className="p-2 rounded-lg hover:bg-sand/50 text-charcoal/60 hover:text-brown transition-colors"
              aria-label="Go back"
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <div>
            <h1 className="font-display text-2xl text-brown">{t('title')}</h1>
            <p className="text-sm font-body text-charcoal/50">
              Step {stepIndex + 1} of {STEPS.length} — {t(`steps.${step}`)}
            </p>
          </div>
        </div>

        {/* Step indicator */}
        <div className="flex gap-1 mb-8">
          {STEPS.map((s, i) => (
            <div
              key={s}
              className={cn(
                'h-1 flex-1 rounded-full transition-colors duration-base',
                i <= stepIndex ? 'bg-brown' : 'bg-sand'
              )}
            />
          ))}
        </div>

        {error && (
          <div className="mb-6 rounded-xl bg-error/10 border border-error/30 p-4 text-sm font-body text-error">
            {error}
          </div>
        )}

        {/* Step: Dates */}
        {step === 'dates' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-sand/50 shadow-card p-6">
              <DateRangePicker
                checkIn={checkIn}
                checkOut={checkOut}
                onChange={(ci, co) => {
                  setCheckIn(ci)
                  setCheckOut(co)
                  setSelectedBedIds([])
                }}
                doubleMonth
              />
            </div>
            <Button
              size="lg"
              className="w-full"
              disabled={!checkIn || !checkOut}
              onClick={() => setStep('beds')}
            >
              {t('dates.continue')}
            </Button>
          </div>
        )}

        {/* Step: Beds */}
        {step === 'beds' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-sand/50 shadow-card p-6">
              <h2 className="font-display text-xl text-brown mb-5">{t('beds.title')}</h2>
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
              <div className="rounded-xl border border-sand bg-sand/20 p-4 text-sm font-body">
                <div className="flex justify-between text-charcoal/70 mb-1">
                  <span>
                    {pricing.nights} night{pricing.nights !== 1 ? 's' : ''} ×{' '}
                    {pricing.bedCount} bed{pricing.bedCount !== 1 ? 's' : ''}
                  </span>
                  <strong className="text-charcoal">{formatThb(pricing.subtotalThb)}</strong>
                </div>
                <div className="flex justify-between text-charcoal/50 text-xs">
                  <span>Deposit due now ({DEPOSIT_PERCENT}%)</span>
                  <span className="text-terracotta font-medium">{formatThb(pricing.depositThb)}</span>
                </div>
              </div>
            )}

            <Button
              size="lg"
              className="w-full"
              disabled={selectedBedIds.length === 0}
              onClick={handleProceedToPayment}
            >
              {t('beds.continue')}
            </Button>
          </div>
        )}

        {/* Step: Guest + Payment */}
        {step === 'guest' && (
          <div>
            {!clientSecret ? (
              <GuestAndPaymentStep
                checkIn={checkIn!}
                checkOut={checkOut!}
                bedIds={selectedBedIds}
                guestGender={guestGender}
                locale={locale}
                loading={loading}
                onSubmit={handleCreateReservation}
              />
            ) : (
              <Elements
                stripe={stripePromise}
                options={{
                  clientSecret,
                  appearance: {
                    theme: 'flat',
                    variables: {
                      colorPrimary: '#6C5242',
                      colorBackground: '#FAF4E7',
                      colorText: '#2B2420',
                      borderRadius: '8px',
                      fontFamily: 'Inter, system-ui, sans-serif',
                    },
                  },
                }}
              >
                <CheckoutForm
                  clientSecret={clientSecret}
                  totalThb={pricing!.subtotalThb}
                  depositThb={pricing!.depositThb}
                  pricing={pricing!}
                  locale={locale}
                  onSuccess={handlePaymentSuccess}
                  onError={(msg) => setError(msg)}
                />
              </Elements>
            )}
          </div>
        )}
      </div>
      </div>

      {/* Mobile sticky bar */}
      <StickyBookBar
        checkIn={checkIn}
        checkOut={checkOut}
        selectedBedCount={selectedBedIds.length}
        pricePerNightThb={PRICE_PER_NIGHT}
        depositPercent={DEPOSIT_PERCENT}
        onBook={() => step === 'dates' ? setStep('beds') : handleProceedToPayment()}
      />
    </main>
  )
}

// Guest form inside booking flow — collects info then fires createPendingReservation
function GuestAndPaymentStep({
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
  const [country, setCountry] = useState('')
  const [gender, setGender] = useState<'male' | 'female'>(guestGender ?? 'male')
  const [idLast4, setIdLast4] = useState('')
  const [marketing, setMarketing] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!fullName.trim() || fullName.trim().length < 2) errs.fullName = 'Required'
    if (!email.includes('@')) errs.email = 'Invalid email'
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

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="font-display text-xl text-brown mb-5">{t('title')}</h2>

      <div>
        <label className="text-sm font-body font-medium text-charcoal block mb-1">
          {t('fullName')} <span className="text-error">*</span>
        </label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          autoComplete="name"
          className={cn(
            'flex h-10 w-full rounded-lg border bg-cream px-3 py-2 text-sm font-body text-charcoal',
            'placeholder:text-charcoal/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown',
            errors.fullName ? 'border-error' : 'border-sand hover:border-brown/40'
          )}
        />
        {errors.fullName && <p className="mt-1 text-xs text-error">{errors.fullName}</p>}
      </div>

      <div>
        <label className="text-sm font-body font-medium text-charcoal block mb-1">
          {t('email')} <span className="text-error">*</span>
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          className={cn(
            'flex h-10 w-full rounded-lg border bg-cream px-3 py-2 text-sm font-body text-charcoal',
            'placeholder:text-charcoal/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown',
            errors.email ? 'border-error' : 'border-sand hover:border-brown/40'
          )}
        />
        {errors.email && <p className="mt-1 text-xs text-error">{errors.email}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm font-body font-medium text-charcoal block mb-1">{t('phone')}</label>
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel"
            className="flex h-10 w-full rounded-lg border border-sand bg-cream px-3 py-2 text-sm font-body text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown"
          />
        </div>
        <div>
          <label className="text-sm font-body font-medium text-charcoal block mb-1">
            {t('gender')} <span className="text-error">*</span>
          </label>
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value as 'male' | 'female')}
            className="flex h-10 w-full rounded-lg border border-sand bg-cream px-3 py-2 text-sm font-body text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown"
          >
            <option value="male">{t('male')}</option>
            <option value="female">{t('female')}</option>
          </select>
        </div>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? 'Processing…' : t('continue')}
      </Button>
    </form>
  )
}

export default function BookPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const [locale, setLocale] = React.useState('en')
  React.useEffect(() => {
    params.then(({ locale: l }) => setLocale(l))
  }, [params])

  return (
    <Suspense>
      <BookPageInner locale={locale} />
    </Suspense>
  )
}
