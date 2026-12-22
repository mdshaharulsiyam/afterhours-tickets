import Stripe from 'stripe'
import { origin, stripeKey } from '../config.js'
import { Booking } from '../db/models.js'
import { cancel } from '../bookings/reserve.js'
import { requireThat } from '../http.js'

export const stripe = stripeKey ? new Stripe(stripeKey, { timeout: 10000 }) : null

export function createSession(booking, title) {
  return stripe.checkout.sessions.create({
    mode: 'payment',
    adaptive_pricing: { enabled: false },
    allowed_payment_method_types: ['card'],
    client_reference_id: booking.id,
    expires_at: Math.floor(Date.now() / 1000) + 1860,
    success_url: origin + '/tickets?verify=' + booking.id,
    cancel_url: origin + '/tickets',
    line_items: [
      {
        quantity: booking.quantity,
        price_data: { currency: 'usd', unit_amount: booking.price, product_data: { name: title } }
      }
    ]
  })
}

export async function reconcile(session) {
  if (session.status === 'expired') {
    await cancel({ session_id: session.id })
    return
  }
  requireThat(
    session.payment_status === 'paid' &&
      session.currency === 'usd' &&
      session.livemode === false &&
      session.payment_intent,
    409,
    'Payment has not been verified yet.'
  )
  const filter = {
    session_id: session.id,
    _id: session.client_reference_id,
    $expr: { $eq: [{ $multiply: ['$price', '$quantity'] }, session.amount_total] }
  }
  const paid = await Booking.updateOne(
    { ...filter, status: 'pending' },
    { status: 'paid', paid_at: new Date(), payment_ref: session.payment_intent }
  )
  if (!paid.modifiedCount) {
    const duplicate = await Booking.exists({ ...filter, payment_ref: session.payment_intent })
    requireThat(duplicate, 409, 'Payment did not match the reservation.')
  }
}

export async function webhook(req, res) {
  const signingSecret = process.env.STRIPE_WEBHOOK_SECRET
  requireThat(signingSecret && stripe, 503, 'Webhook is not configured.')
  let event
  try {
    event = stripe.webhooks.constructEvent(req.body, req.get('stripe-signature'), signingSecret)
  } catch {
    return res.sendStatus(400)
  }
  if (['checkout.session.completed', 'checkout.session.expired'].includes(event.type)) {
    const session = event.data.object
    if (await Booking.exists({ session_id: session.id })) await reconcile(session)
  }
  res.json({ received: true })
}
