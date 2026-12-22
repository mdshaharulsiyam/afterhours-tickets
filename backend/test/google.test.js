import test from 'node:test'
import assert from 'node:assert/strict'
import { OAuth2Client } from 'google-auth-library'
import { request, User } from './fixture.js'

const location = (response) => response.headers.get('location')
const cookies = (response) =>
  response.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ')

async function start(next = '') {
  const response = await request('/auth/google?next=' + encodeURIComponent(next))
  assert.equal(response.status, 302)
  const url = new URL(location(response))
  assert.equal(url.origin, 'https://accounts.google.com')
  assert.equal(url.searchParams.get('redirect_uri'), 'http://localhost:3000/api/auth/google/callback')
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256')
  assert.ok(url.searchParams.get('code_challenge'))
  const state = url.searchParams.get('state')
  const path = '/auth/google/callback?state=' + state
  return (query) => request(path + '&' + query, cookies(response))
}

function mockGoogle(t, profile) {
  t.mock.method(OAuth2Client.prototype, 'getToken', async ({ code, codeVerifier }) => {
    assert.equal(code, 'approved')
    assert.ok(codeVerifier)
    return { tokens: { id_token: 'fixture' } }
  })
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async ({ audience, idToken }) => {
    assert.equal(audience, 'test.apps.googleusercontent.com')
    assert.equal(idToken, 'fixture')
    return { getPayload: () => profile }
  })
}

test('Google returns to an allowed event, issues a working cookie and reuses the same user', async (t) => {
  const profile = { sub: 'demo-id', email: 'verified@example.com', name: 'Anna', email_verified: true }
  mockGoogle(t, profile)
  const event = '/events/1234567890abcdef12345678'
  const finish = await start(event)
  const first = await finish('code=approved')
  assert.equal(first.status, 303)
  assert.equal(location(first), event)
  const me = await request('/auth/me', cookies(first))
  assert.equal(me.status, 200)
  assert.equal((await me.json()).role, 'attendee')
  const repeat = await start('https://example.org/redirect')
  assert.equal(location(await repeat('code=approved')), '/tickets')
  assert.equal(await User.countDocuments({ google_id: profile.sub }), 1)
  await User.updateOne({ google_id: profile.sub }, { blocked: true })
  const blocked = await start()
  assert.equal(location(await blocked('code=approved')), '/login?google=blocked')
})

test('Google rejects expired state, cancellations and unverified accounts', async (t) => {
  mockGoogle(t, { sub: 'unverified', email: 'user@example.com', email_verified: false })
  const missing = await request('/auth/google/callback?state=unknown&code=approved')
  assert.equal(location(missing), '/login?google=expired')
  const cancel = await start()
  assert.equal(location(await cancel('error=access_denied')), '/login?google=cancelled')
  const finish = await start()
  const result = await finish('code=approved')
  assert.equal(location(result), '/login?google=invalid')
  assert.equal((await request('/auth/me', cookies(result))).status, 401)
})
