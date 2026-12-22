import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { cookies, stripeKey } from '../config.js'
import { User } from '../db/models.js'
import { requireThat } from '../http.js'
import { authenticate, startSession } from './session.js'
import { beginGoogle, finishGoogle } from './google.js'

export const auth = Router()
const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(8)
    .max(72)
    .refine((value) => Buffer.byteLength(value) <= 72, 'Use at most 72 bytes')
})

auth.get('/config', (req, res) => res.json({ checkout: stripeKey ? 'stripe' : 'off' }))
auth.get('/me', authenticate, (req, res) => res.json(req.user))
auth.post('/logout', (req, res) => res.clearCookie('session', cookies).json({ ok: true }))
auth.use(
  rateLimit({
    validate: { xForwardedForHeader: false },
    windowMs: 60000,
    limit: 30,
    message: { error: 'Try again in one minute.' }
  })
)
auth.get('/google', beginGoogle)
auth.get('/google/callback', finishGoogle)

auth.post('/register', async (req, res) => {
  const schema = credentials.extend({ name: z.string().trim().min(2).max(60) })
  const { name, email, password } = schema.parse(req.body)
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) })
  res.json(startSession(res, user))
})

auth.post('/login', async (req, res) => {
  const { email, password } = credentials.parse(req.body)
  const user = await User.findOne({ email }).select('+password')
  requireThat(user?.password && (await bcrypt.compare(password, user.password)), 401, 'Incorrect email or password.')
  res.json(startSession(res, user))
})
