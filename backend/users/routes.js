import { Router } from 'express'
import { z } from 'zod'
import { User } from '../db/models.js'
import { id, requireThat } from '../http.js'
import { authenticate, requireRole } from '../auth/session.js'

export const users = Router()
users.use(authenticate, requireRole('admin'))

users.get('/', async (req, res) => {
  res.json(await User.find().select('name email role blocked').sort('_id'))
})

users.patch('/:id', async (req, res) => {
  const target = id.parse(req.params.id)
  requireThat(target !== req.user.id, 403, 'You cannot change your own access.')
  const change = z
    .union([z.strictObject({ role: z.enum(['attendee', 'admin']) }), z.strictObject({ blocked: z.boolean() })])
    .parse(req.body)
  const user = await User.findByIdAndUpdate(
    target,
    { $set: change, $inc: { version: 1 } },
    { returnDocument: 'after' }
  )
  requireThat(user, 404, 'User not found.')
  res.json(user)
})
