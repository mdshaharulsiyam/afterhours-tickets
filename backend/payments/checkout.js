import { Booking, Event } from '../db/models.js'
import { requireThat } from '../http.js'
import { ownedBooking, cancel } from '../bookings/reserve.js'
import { stripe, createSession, reconcile } from './stripe.js'

async function startCheckout(hold, title) {
  const session = await createSession(hold, title)
  const linked = await Booking.updateOne(
    { _id: hold.id, status: 'pending', session_id: null, quantity: hold.quantity, expires_at: { $gt: new Date() } },
    { session_id: session.id, expires_at: new Date(session.expires_at * 1000) }
  )
  if (!linked.modifiedCount) {
    await stripe.checkout.sessions.expire(session.id)
  }
  requireThat(linked.modifiedCount, 409, 'Booking changed. Refresh your tickets.')
  return session
}

export async function checkout(req, res) {
  requireThat(stripe, 503, 'Stripe sandbox is not configured.')
  const hold = await Booking.findOne({ ...ownedBooking(req), status: 'pending', expires_at: { $gt: new Date() } })
  requireThat(hold, 404, 'No pending reservation found.')
  const event = await Event.findOne({ _id: hold.event_id, starts_at: { $gt: new Date() } })
  requireThat(event, 409, 'The event has started.')
  const session = hold.session_id
    ? await stripe.checkout.sessions.retrieve(hold.session_id)
    : await startCheckout(hold, event.title)
  requireThat(session.url, 409, 'Checkout closed. Refresh your tickets.')
  res.json({ url: session.url })
}

async function findSession(req) {
  const booking = await Booking.findOne(ownedBooking(req))
  requireThat(stripe && booking?.session_id, 404, 'Checkout session not found.')
  return booking.session_id
}

export async function verify(req, res) {
  await reconcile(await stripe.checkout.sessions.retrieve(await findSession(req)))
  res.json({ ok: true })
}

export async function closeSession(req, res) {
  await reconcile(await stripe.checkout.sessions.expire(await findSession(req)))
  res.json({ ok: true })
}

export async function releaseExpired(req, res, next) {
  const expired = await Booking.find({ status: 'pending', expires_at: { $lte: new Date() } }).limit(20)
  await Promise.all(
    expired.map(async (hold) => {
      if (!hold.session_id) return cancel({ _id: hold.id, session_id: null })
      if (!stripe) return
      try {
        await reconcile(await stripe.checkout.sessions.retrieve(hold.session_id))
      } catch (error) {
        console.error('Stripe status check failed', error.name)
      }
    })
  )
  next()
}
