import { Router } from 'express'
import { id, requireThat } from '../http.js'
import { Booking } from '../db/models.js'
import { authenticate, requireRole } from '../auth/session.js'
import { reserve, update, ownedBooking } from './reserve.js'
import { checkout, closeSession, verify } from '../payments/checkout.js'

export const bookings = Router()
export const payments = Router()
bookings.use(authenticate, requireRole('attendee'))
payments.use(authenticate, requireRole('admin'))

async function history(filter) {
  const records = await Booking.find(filter)
    .sort('-created_at')
    .populate('event_id', 'title venue photo starts_at')
    .populate('user_id', 'email')
  return records.map((booking) => {
    const { event_id: event, user_id: user, ...details } = booking.toJSON()
    return {
      ...details,
      email: user.email,
      title: event.title,
      venue: event.venue,
      photo: event.photo,
      starts_at: event.starts_at
    }
  })
}

bookings.get('/', async (req, res) => {
  res.json(await history({ user_id: req.user.id }))
})
bookings.post('/', reserve)
bookings.patch('/:id', update)
bookings.post('/:id/checkout', checkout)
bookings.post('/:id/verify', verify)
bookings.post('/:id/close', closeSession)

bookings.delete('/:id', async (req, res) => {
  const result = await Booking.deleteOne({ ...ownedBooking(req), status: 'cancelled' })
  requireThat(result.deletedCount, 404, 'No cancelled booking found.')
  res.json({ ok: true })
})

payments.get('/', async (req, res) => {
  res.json(await history({}))
})

payments.patch('/:id', async (req, res) => {
  const result = await Booking.updateOne({ _id: id.parse(req.params.id), status: 'paid' }, { status: 'completed' })
  requireThat(result.modifiedCount, 409, 'Only paid tickets can be checked in.')
  res.json({ ok: true })
})
