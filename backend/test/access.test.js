import test from 'node:test'
import assert from 'node:assert/strict'
import { account, request, createEvent, event } from './fixture.js'

test('anonymous, attendee and admin requests have distinct permissions', async () => {
  const admin = await account('admin')
  const user = await account()
  assert.equal((await request('/users')).status, 401)
  assert.equal((await request('/users', user.cookie)).status, 403)
  assert.equal((await request('/users', admin.cookie)).status, 200)
  assert.equal((await request('/bookings', admin.cookie)).status, 403)
  const change = (body) => request('/users/' + user.id, admin.cookie, 'PATCH', body)
  assert.equal((await change({ role: 'admin' })).status, 200)
  assert.equal((await request('/bookings', user.cookie)).status, 401)
  const login = () => request('/auth/login', '', 'POST', user)
  const fresh = await login()
  assert.equal((await fresh.json()).role, 'admin')
  assert.equal((await change({ blocked: true })).status, 200)
  assert.equal((await login()).status, 403)
  assert.equal((await request('/users', fresh.headers.get('set-cookie').split(';')[0])).status, 401)
})

test('only the owner can update or delete an event', async () => {
  const admin = await account('admin')
  const other = await account('admin')
  const id = await createEvent(admin)
  const path = '/manage/' + id
  assert.equal((await request(path, other.cookie, 'PUT', event)).status, 403)
  assert.equal((await request(path, other.cookie, 'DELETE', {})).status, 403)
  assert.equal((await request(path, admin.cookie, 'PUT', { ...event, price: -1 })).status, 400)
  assert.equal((await request(path, admin.cookie, 'PUT', { ...event, price: 1500 })).status, 200)
  const filtered = await request('/events?category=Music&q=concert&sort=low&page=1')
  assert.equal(
    (await filtered.json()).events.some((e) => e.id === id && e.price === 1500),
    true
  )
  assert.equal((await request(path, admin.cookie, 'DELETE', {})).status, 200)
  assert.equal((await request('/events/' + id)).status, 404)
})
