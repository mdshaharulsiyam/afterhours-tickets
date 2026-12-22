import { Router } from 'express'
import { Event } from '../db/models.js'
import { id, requireThat } from '../http.js'
import { filters } from './schema.js'

export const catalog = Router()
const order = { soon: 'starts_at', low: 'price', high: '-price' }
const upcoming = () => ({ deleted: false, starts_at: { $gt: new Date() } })

catalog.get('/', async (req, res) => {
  const { q, category, sort, page } = filters.parse(req.query)
  const size = 8
  const where = upcoming()
  if (category) where.category = category
  if (q) {
    const search = new RegExp(RegExp.escape(q), 'i')
    where.$or = [{ title: search }, { venue: search }]
  }
  const [events, total] = await Promise.all([
    Event.find(where)
      .sort(order[sort] + ' _id')
      .skip((page - 1) * size)
      .limit(size),
    Event.countDocuments(where)
  ])
  res.json({ events, total, size })
})

catalog.get('/featured', async (req, res) => {
  res.json(await Event.find(upcoming()).sort('-featured starts_at').limit(3))
})

catalog.get('/:id', async (req, res) => {
  const event = await Event.findOne({ _id: id.parse(req.params.id), deleted: false })
  requireThat(event, 404, 'Event not found.')
  res.json(event)
})
