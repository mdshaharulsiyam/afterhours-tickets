import { randomBytes } from 'node:crypto'
import { OAuth2Client } from 'google-auth-library'
import { clientId, clientSecret, cookies, origin } from '../config.js'
import { User } from '../db/models.js'
import { destination } from './destination.js'
import { startSession } from './session.js'

const redirectUri = origin + '/api/auth/google/callback'
const google = new OAuth2Client(clientId, clientSecret, redirectUri)
const temporary = { ...cookies, path: '/api/auth/google', maxAge: 600000 }

export async function beginGoogle(req, res) {
  if (!clientId || !clientSecret) return res.redirect(302, '/login?google=unavailable')
  const state = randomBytes(32).toString('hex')
  const { codeVerifier, codeChallenge } = await google.generateCodeVerifierAsync()
  const next = typeof req.query.next === 'string' ? req.query.next.slice(0, 512) : ''
  res.cookie('google_state', state, temporary)
  res.cookie('google_verifier', codeVerifier, temporary)
  res.cookie('google_next', next, temporary)
  res.redirect(
    302,
    google.generateAuthUrl({
      scope: ['openid', 'email', 'profile'],
      prompt: 'select_account',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256'
    })
  )
}

async function verifiedProfile(code, codeVerifier) {
  const { tokens } = await google.getToken({ code, codeVerifier })
  const ticket = await google.verifyIdToken({ idToken: tokens.id_token, audience: clientId })
  return ticket.getPayload()
}

export async function finishGoogle(req, res) {
  const { google_state: state, google_verifier: verifier, google_next: next } = req.cookies
  for (const name of ['google_state', 'google_verifier', 'google_next']) {
    res.clearCookie(name, { ...cookies, path: temporary.path })
  }
  res.set('Referrer-Policy', 'no-referrer')
  const fail = (reason) => res.redirect(303, '/login?google=' + reason)
  if (!state || !verifier || req.query.state !== state) return fail('expired')
  if (req.query.error || typeof req.query.code !== 'string') return fail('cancelled')

  const profile = await verifiedProfile(req.query.code, verifier).catch(() => null)
  if (!profile?.sub || !profile.email || !profile.email_verified) return fail('invalid')
  const { sub, email, name } = profile
  try {
    const user = await User.findOneAndUpdate(
      { google_id: sub },
      { $set: { name: name || email }, $setOnInsert: { email: email.toLowerCase() } },
      { returnDocument: 'after', upsert: true }
    )
    if (user.blocked) return fail('blocked')
    startSession(res, user)
    res.redirect(303, destination(user, next))
  } catch (error) {
    return fail(error.code === 11000 ? 'existing' : 'unavailable')
  }
}
