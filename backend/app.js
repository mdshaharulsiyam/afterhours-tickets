import express from 'express'
import cookieParser from 'cookie-parser'
import { origin } from './config.js'
import { connect } from './db/mongo.js'
import mongoose from 'mongoose'
import { handleError, requireThat } from './http.js'
import { auth } from './auth/routes.js'
import { users } from './users/routes.js'
import { catalog } from './events/catalog.js'
import { manage } from './events/manage.js'
import { bookings, payments } from './bookings/routes.js'
import { webhook } from './payments/stripe.js'
import { releaseExpired } from './payments/checkout.js'

const app = express()
app.disable('x-powered-by')
if (process.env.VERCEL) app.set('trust proxy', 1)
app.use(async (req, res, next) => {
  await connect()
  res.set('Cache-Control', 'no-store')
  next()
})
app.get('/api/health', async (req, res) => {
  await mongoose.connection.db.command({ ping: 1 })
  res.json({ status: 'ok' })
})
app.post('/api/webhook', express.raw({ type: 'application/json' }), webhook)
app.use((req, res, next) => {
  if (!['GET', 'HEAD'].includes(req.method)) {
    requireThat(!req.get('origin') || req.get('origin') === origin, 403, 'Unexpected request origin.')
    requireThat(req.is('application/json'), 415, 'Send JSON.')
  }
  next()
})
app.use(express.json({ limit: '20kb' }), cookieParser())
app.use('/api/auth', auth)
app.use('/api/users', users)
app.use('/api', releaseExpired)
app.use('/api/events', catalog)
app.use('/api/manage', manage)
app.use('/api/bookings', bookings)
app.use('/api/payments', payments)
app.use((req, res) => res.status(404).json({ error: 'Route not found.' }))
app.use(handleError)

export default app
