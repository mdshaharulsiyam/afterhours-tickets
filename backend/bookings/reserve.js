import { z } from 'zod'
import { id, requireThat } from '../http.js'
import { transaction } from '../db/mongo.js'
import { Booking, Event } from '../db/models.js'

const quantity = z.number().int().min(1).max(6)

async function takeSeats(session, eventId, count) {
  const event = await Event.findOneAndUpdate(
    { _id: eventId, deleted: false, starts_at: { $gt: new Date() }, available: { $gte: count } },
    { $inc: { available: -count } },
    { session, returnDocument: 'after' }
  )
  requireThat(event, 409, 'The event or requested seats are no longer available.')
  return event
}

export async function reserve(req, res) {
  const input = z.object({ eventId: id, quantity }).parse(req.body)
  const booking = await transaction(async (session) => {
    const event = await takeSeats(session, input.eventId, input.quantity)
    const hold = new Booking({
      user_id: req.user.id,
      event_id: event.id,
      quantity: input.quantity,
      price: event.price
    })
    return hold.save({ session })
  })
  res.status(201).json(booking)
}

export function ownedBooking(req) {
  return { _id: id.parse(req.params.id), user_id: req.user.id }
}

export async function cancel(filter) {
  return transaction(async (session) => {
    const hold = await Booking.findOneAndUpdate(
      { ...filter, status: 'pending' },
      { status: 'cancelled' },
      { session }
    )
    if (!hold) return false
    await Event.updateOne({ _id: hold.event_id }, { $inc: { available: hold.quantity } }, { session })
    return true
  })
}

export async function update(req, res) {
  const input = z
    .union([z.strictObject({ quantity }), z.strictObject({ status: z.literal('cancelled') })])
    .parse(req.body)
  const filter = { ...ownedBooking(req), session_id: null }
  if (input.status) {
    requireThat(await cancel(filter), 404, 'No editable booking found.')
  } else {
    await transaction(async (session) => {
      const hold = await Booking.findOne({ ...filter, status: 'pending', expires_at: { $gt: new Date() } }).session(
        session
      )
      requireThat(hold, 404, 'No editable booking found.')
      await takeSeats(session, hold.event_id, input.quantity - hold.quantity)
      hold.quantity = input.quantity
      await hold.save({ session })
    })
  }
  res.json({ ok: true })
}
