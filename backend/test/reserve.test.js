import test from 'node:test'
import assert from 'node:assert/strict'
import { account, request, createEvent, Booking } from './fixture.js'

test('two concurrent requests for the final seat yield one reservation', async () => {
  const owner = await account('admin')
  const eventId = await createEvent(owner)
  const users = await Promise.all([account(), account()])
  const reserve = (user) => request('/bookings', user.cookie, 'POST', { eventId, quantity: 1, price: 1 })
  const responses = await Promise.all(users.map(reserve))
  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409])
  const winner = responses.findIndex((r) => r.ok)
  const booking = await responses[winner].json()
  assert.equal(booking.price, 1200)
  const path = '/bookings/' + booking.id
  const cookie = users[winner].cookie
  const other = users[1 - winner].cookie
  assert.equal((await request('/manage/' + eventId, owner.cookie, 'DELETE', {})).status, 409)
  assert.equal((await request(path, other, 'PATCH', { quantity: 1 })).status, 404)
  assert.equal((await request(path, cookie, 'PATCH', { quantity: 2 })).status, 409)
  assert.equal((await request(path, cookie, 'PATCH', { status: 'paid' })).status, 400)
  assert.equal((await request(path, cookie, 'PATCH', { status: 'cancelled' })).status, 200)
  assert.equal((await request(path, other, 'DELETE', {})).status, 404)
  assert.equal((await request(path, cookie, 'DELETE', {})).status, 200)
  const retry = await reserve(users[1 - winner])
  assert.equal(retry.status, 201)
  const pending = await retry.json()
  await Booking.findByIdAndUpdate(pending.id, { expires_at: new Date(Date.now() - 1000) })
  assert.equal((await reserve(users[winner])).status, 201)
})
