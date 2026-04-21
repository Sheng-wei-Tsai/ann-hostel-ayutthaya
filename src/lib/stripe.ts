// Stripe client — lazy singleton.
// Never import from client components. Use server actions only.

import Stripe from 'stripe'

let _stripe: Stripe | null = null

export function getStripe(): Stripe {
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: '2025-02-24.acacia',
      typescript: true,
    })
  }
  return _stripe
}

/** Create a Payment Intent for the deposit amount. */
export async function createDepositPaymentIntent({
  amountThb,
  reservationCode,
  guestEmail,
  locale,
}: {
  amountThb: number
  reservationCode: string
  guestEmail: string
  locale: string
}): Promise<Stripe.PaymentIntent> {
  const stripe = getStripe()
  return stripe.paymentIntents.create({
    amount: amountThb * 100,  // Stripe uses satang (smallest unit), 100 satang = 1 THB
    currency: 'thb',
    receipt_email: guestEmail,
    metadata: {
      reservationCode,
      locale,
    },
    automatic_payment_methods: { enabled: true },
  })
}

/** Issue a full refund for a Payment Intent. Returns null if already refunded. */
export async function refundPaymentIntent(
  paymentIntentId: string
): Promise<Stripe.Refund | null> {
  const stripe = getStripe()
  try {
    const pi = await stripe.paymentIntents.retrieve(paymentIntentId)
    const chargeId = typeof pi.latest_charge === 'string' ? pi.latest_charge : pi.latest_charge?.id
    if (!chargeId) return null
    return await stripe.refunds.create({ charge: chargeId })
  } catch (err) {
    if ((err as Stripe.StripeRawError).code === 'charge_already_refunded') return null
    throw err
  }
}

/** Parse and verify a Stripe webhook event. Throws on invalid signature. */
export function constructStripeEvent(
  payload: string | Buffer,
  signature: string,
  secret: string
): Stripe.Event {
  return getStripe().webhooks.constructEvent(payload, signature, secret)
}
