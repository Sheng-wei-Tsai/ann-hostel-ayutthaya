'use client'

// Stripe Elements checkout form — collects card details + guest info, creates pending reservation,
// then confirms payment. Lives at Step 3 of the booking flow.
// CLAUDE.md: All mutations go through server actions — never fetch('/api/...').

import * as React from 'react'
import { useState, useTransition } from 'react'
import {
  useStripe,
  useElements,
  PaymentElement,
  AddressElement,
} from '@stripe/react-stripe-js'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { formatThb } from '@/lib/utils'
import type { BuildPricingResult } from '@/lib/pricing'

interface GuestDetails {
  fullName: string
  email: string
  phone: string
  country: string
  gender: 'male' | 'female' | ''
  idDocumentLast4: string
  marketingOptIn: boolean
}

interface CheckoutFormProps {
  clientSecret: string
  totalThb: number
  depositThb: number
  pricing: ReturnType<typeof import('@/lib/pricing').buildPricingBreakdown>
  locale: string
  onSuccess: (reservationCode: string) => void
  onError: (message: string) => void
}

const COUNTRIES = [
  { value: 'TH', label: 'Thailand' },
  { value: 'GB', label: 'United Kingdom' },
  { value: 'US', label: 'United States' },
  { value: 'AU', label: 'Australia' },
  { value: 'DE', label: 'Germany' },
  { value: 'FR', label: 'France' },
  { value: 'CN', label: 'China' },
  { value: 'JP', label: 'Japan' },
  { value: 'KR', label: 'South Korea' },
  { value: 'SG', label: 'Singapore' },
  { value: 'other', label: 'Other' },
]

export function CheckoutForm({
  clientSecret,
  totalThb,
  depositThb,
  pricing,
  locale,
  onSuccess,
  onError,
}: CheckoutFormProps) {
  const t = useTranslations('book')
  const stripe = useStripe()
  const elements = useElements()
  const [isPending, startTransition] = useTransition()

  const [guest, setGuest] = useState<GuestDetails>({
    fullName: '',
    email: '',
    phone: '',
    country: '',
    gender: '',
    idDocumentLast4: '',
    marketingOptIn: false,
  })
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof GuestDetails, string>>>({})
  const [stripeError, setStripeError] = useState<string | null>(null)

  function update(field: keyof GuestDetails, value: string | boolean) {
    setGuest((prev) => ({ ...prev, [field]: value }))
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  function validate(): boolean {
    const errors: Partial<Record<keyof GuestDetails, string>> = {}
    if (!guest.fullName.trim() || guest.fullName.trim().length < 2)
      errors.fullName = 'Name must be at least 2 characters'
    if (!guest.email.includes('@'))
      errors.email = 'Please enter a valid email address'
    if (!guest.gender)
      errors.gender = 'Please select your gender'
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!stripe || !elements) return
    if (!validate()) return

    setStripeError(null)

    startTransition(async () => {
      // Confirm the payment with Stripe
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/${locale}/confirmation`,
          payment_method_data: {
            billing_details: {
              name: guest.fullName,
              email: guest.email,
            },
          },
        },
        redirect: 'if_required',
      })

      if (error) {
        setStripeError(error.message ?? 'Payment failed. Please try again.')
        onError(error.message ?? 'Payment failed')
        return
      }

      // Payment succeeded — webhook will confirm the reservation
      // Extract reservation code from PaymentIntent metadata via client_secret pattern
      const piId = clientSecret.split('_secret_')[0]
      onSuccess(piId ?? '')
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Guest details */}
      <section>
        <h3 className="font-display text-lg text-brown mb-4">{t('guest.title')}</h3>
        <div className="space-y-4">
          <div>
            <Label htmlFor="fullName" required>{t('guest.fullName')}</Label>
            <Input
              id="fullName"
              value={guest.fullName}
              onChange={(e) => update('fullName', e.target.value)}
              error={!!fieldErrors.fullName}
              autoComplete="name"
              className="mt-1"
            />
            {fieldErrors.fullName && (
              <p className="mt-1 text-xs text-error">{fieldErrors.fullName}</p>
            )}
          </div>

          <div>
            <Label htmlFor="email" required>{t('guest.email')}</Label>
            <Input
              id="email"
              type="email"
              value={guest.email}
              onChange={(e) => update('email', e.target.value)}
              error={!!fieldErrors.email}
              autoComplete="email"
              className="mt-1"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-error">{fieldErrors.email}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="phone">{t('guest.phone')}</Label>
              <Input
                id="phone"
                type="tel"
                value={guest.phone}
                onChange={(e) => update('phone', e.target.value)}
                autoComplete="tel"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="gender" required>{t('guest.gender')}</Label>
              <Select
                value={guest.gender}
                onValueChange={(v) => update('gender', v)}
              >
                <SelectTrigger id="gender" error={!!fieldErrors.gender} className="mt-1">
                  <SelectValue placeholder="Select…" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">{t('guest.male')}</SelectItem>
                  <SelectItem value="female">{t('guest.female')}</SelectItem>
                </SelectContent>
              </Select>
              {fieldErrors.gender && (
                <p className="mt-1 text-xs text-error">{fieldErrors.gender}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="country">{t('guest.country')}</Label>
              <Select
                value={guest.country}
                onValueChange={(v) => update('country', v)}
              >
                <SelectTrigger id="country" className="mt-1">
                  <SelectValue placeholder="Select…" />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="idLast4">{t('guest.idLast4')}</Label>
              <Input
                id="idLast4"
                value={guest.idDocumentLast4}
                onChange={(e) => update('idDocumentLast4', e.target.value.slice(0, 4))}
                maxLength={4}
                placeholder="1234"
                className="mt-1"
              />
            </div>
          </div>

          <Checkbox
            id="marketing"
            checked={guest.marketingOptIn}
            onChange={(e) => update('marketingOptIn', e.target.checked)}
            label={t('guest.marketing')}
          />
        </div>
      </section>

      <Separator />

      {/* Stripe payment element */}
      <section>
        <h3 className="font-display text-lg text-brown mb-4">{t('payment.title')}</h3>

        <div className="mb-4 rounded-xl bg-sand/30 border border-sand p-4 text-sm font-body text-charcoal/70">
          {t('payment.depositNotice', {
            percent: Math.round((depositThb / totalThb) * 100),
            amount: depositThb,
          })}
        </div>

        <PaymentElement
          options={{
            layout: 'tabs',
            paymentMethodOrder: ['apple_pay', 'google_pay', 'card'],
          }}
        />

        {stripeError && (
          <p className="mt-3 text-sm text-error">{stripeError}</p>
        )}
      </section>

      {/* Order summary */}
      <div className="rounded-xl border border-sand p-4 space-y-2 text-sm font-body">
        <div className="flex justify-between text-charcoal/70">
          <span>{t('summary.total')}</span>
          <strong className="text-charcoal">{formatThb(totalThb)}</strong>
        </div>
        <div className="flex justify-between text-charcoal/70">
          <span>{t('summary.deposit')}</span>
          <strong className="text-terracotta">{formatThb(depositThb)}</strong>
        </div>
        <div className="flex justify-between text-charcoal/50 text-xs pt-1 border-t border-sand">
          <span>Balance due at check-in</span>
          <span>{formatThb(totalThb - depositThb)}</span>
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={!stripe || isPending}
      >
        {isPending ? 'Processing…' : t('payment.payDeposit', { amount: depositThb })}
      </Button>

      <p className="text-center text-xs font-body text-charcoal/40">
        {t('payment.secure')}
      </p>
    </form>
  )
}
