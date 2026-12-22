import test from 'node:test'
import assert from 'node:assert/strict'
import { account, request, createEvent, Booking } from './fixture.js'

test('Stripe webhook checks the signature, amount, and payment status and tolerates retries', async () => {
  const { stripe } = await import('../payments/stripe.js')
  const admin = await account('admin')
  const eventId = await createEvent(admin)
  const user = await account()
  const response = await request('/bookings', user.cookie, 'POST', { eventId, quantity: 1 })
  const booking = await response.json()
  await Booking.findByIdAndUpdate(booking.id, { session_id: 'cs_fixture' })
  const session = {
    id: 'cs_fixture',
    payment_intent: 'pi_fixture',
    client_reference_id: String(booking.id),
    currency: 'usd',
    amount_total: 1200,
    payment_status: 'paid',
    livemode: false
  }
  function send(changes = {}, secret = process.env.STRIPE_WEBHOOK_SECRET) {
    const body = { type: 'checkout.session.completed', data: { object: { ...session, ...changes } } }
    const signature = stripe.webhooks.generateTestHeaderString({ payload: JSON.stringify(body), secret })
    return request('/webhook', '', 'POST', body, { 'stripe-signature': signature })
  }
  assert.equal((await send({}, 'invalid')).status, 400)
  assert.equal((await send({ amount_total: 5 })).status, 409)
  assert.equal((await send({ payment_status: 'unpaid' })).status, 409)
  assert.equal((await send()).status, 200)
  assert.equal((await send()).status, 200)
  const tickets = await request('/bookings', user.cookie)
  assert.equal((await tickets.json())[0].status, 'paid')
  assert.equal((await request('/payments/' + booking.id, user.cookie, 'PATCH', {})).status, 403)
  assert.equal((await request('/payments/' + booking.id, admin.cookie, 'PATCH', {})).status, 200)
})

test('checkout uses stored prices and restores seats exactly once after Stripe cancellation', async t => {
  const { stripe } = await import('../payments/stripe.js')
  const eventId = await createEvent(await account('admin'))
  const { cookie } = await account()
  const result = await request('/bookings', cookie, 'POST', { eventId, quantity: 1, price: 10 })
  const path = '/bookings/' + (await result.json()).id
  const sessions = stripe.checkout.sessions
  const session = { id: 'cs_cancel', url: 'https://checkout.stripe.com/test', expires_at: Date.now() / 1000 + 1900 }
  t.mock.method(sessions, 'create', async options => {
    assert.deepEqual(options.allowed_payment_method_types, ['card'])
    assert.equal(options.line_items[0].price_data.unit_amount, 1200)
    return session
  })
  t.mock.method(sessions, 'expire', async id => ({ id, status: 'expired' }))
  assert.equal((await request(path + '/checkout', cookie, 'POST', {})).status, 200)
  assert.equal((await request(path, cookie, 'PATCH', { quantity: 2 })).status, 404)
  assert.equal((await request(path + '/close', cookie, 'POST', {})).status, 200)
  assert.equal((await request(path + '/close', cookie, 'POST', {})).status, 200)
  const event = await request('/events/' + eventId)
  assert.equal((await event.json()).available, 1)
})
