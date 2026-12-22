import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import mongoose from 'mongoose'
import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import { before, after } from 'node:test'
import { strict as assert } from 'node:assert'

const replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
process.env.MONGODB_URI = replica.getUri('afterhours_test')
process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret'
process.env.GOOGLE_CLIENT_ID = 'test.apps.googleusercontent.com'
process.env.STRIPE_SECRET_KEY = 'sk_test_fixture'
process.env.STRIPE_WEBHOOK_SECRET = randomUUID()
process.env.JWT_SECRET = randomUUID()
process.env.APP_URL = 'http://localhost:3000'
const { default: app } = await import('../app.js')
const { connect } = await import('../db/mongo.js')
export const { User, Booking, Event } = await import('../db/models.js')
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
const base = 'http://127.0.0.1:' + server.address().port + '/api'

before(async () => {
  await connect()
  await Promise.all([User.init(), Event.init(), Booking.init()])
})

after(async () => {
  server.close()
  await mongoose.disconnect()
  await replica.stop()
})

export function request(path, cookie = '', method = 'GET', data, headers = {}) {
  return fetch(base + path, {
    method,
    redirect: 'manual',
    headers: { cookie, 'content-type': 'application/json', ...headers },
    body: JSON.stringify(data)
  })
}

export async function account(role = 'attendee') {
  const email = randomUUID() + '@example.com'
  const password = randomUUID()
  const result = await request('/auth/register', '', 'POST', { name: 'Test', email, password, role: 'admin' })
  assert.equal(result.status, 200)
  const user = await result.json()
  assert.equal(user.role, 'attendee')
  if (role === 'admin') await User.findByIdAndUpdate(user.id, { role: 'admin' })
  return { ...user, password, cookie: result.headers.get('set-cookie').split(';')[0] }
}

export const event = {
  title: 'Test concert',
  category: 'Music',
  photo: 'rock',
  venue: 'Dhaka',
  price: 1200,
  capacity: 1,
  starts_at: new Date(Date.now() + 86400000).toISOString(),
  description: 'An outdoor concert'
}

export async function createEvent(owner) {
  const response = await request('/manage', owner.cookie, 'POST', event)
  assert.equal(response.status, 201)
  return (await response.json()).id
}
