import { Router } from 'express'
import { Event } from '../db/models.js'
import { transaction } from '../db/mongo.js'
import { id, requireThat } from '../http.js'
import { eventInput } from './schema.js'
import { authenticate, requireRole } from '../auth/session.js'

export const manage = Router()
manage.use(authenticate, requireRole('admin'))

manage.get('/', async (req, res) => {
  res.json(await Event.find({ deleted: false }).sort('starts_at'))
})

manage.post('/', async (req, res) => {
  const input = eventInput.parse(req.body)
  const event = await Event.create({ ...input, owner_id: req.user.id, available: input.capacity })
  res.status(201).json(event)
})

async function ownedEvent(req, session) {
  const event = await Event.findOne({ _id: id.parse(req.params.id), deleted: false }).session(session)
  requireThat(event, 404, 'Event not found.')
  requireThat(event.owner_id.equals(req.user.id), 403, 'Only the event owner can do that.')
  return event
}

manage.put('/:id', async (req, res) => {
  const input = eventInput.parse(req.body)
  const updated = await transaction(async (session) => {
    const event = await ownedEvent(req, session)
    const reserved = event.capacity - event.available
    requireThat(input.capacity >= reserved, 409, 'Capacity cannot be below reserved seats.')
    event.set({ ...input, available: input.capacity - reserved })
    return event.save({ session })
  })
  res.json(updated)
})

manage.delete('/:id', async (req, res) => {
  await transaction(async (session) => {
    const event = await ownedEvent(req, session)
    requireThat(event.available === event.capacity, 409, 'Events with active or paid tickets cannot be deleted.')
    event.deleted = true
    await event.save({ session })
  })
  res.json({ ok: true })
})
