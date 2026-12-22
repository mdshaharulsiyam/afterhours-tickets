import jwt from 'jsonwebtoken'
import { cookies, secret } from '../config.js'
import { User } from '../db/models.js'
import { requireThat } from '../http.js'

export function startSession(res, user) {
  requireThat(!user.blocked, 403, 'This account has been blocked.')
  const { id, name, email, role, version } = user
  const token = jwt.sign({ id, version }, secret, { expiresIn: '8h' })
  res.cookie('session', token, { ...cookies, maxAge: 28800000 })
  return { id, name, email, role }
}

export async function authenticate(req, res, next) {
  let claims
  try {
    claims = jwt.verify(req.cookies.session, secret, { algorithms: ['HS256'] })
  } catch {
    return res.status(401).json({ error: 'Sign in to continue.' })
  }
  const user = await User.findOne({ _id: claims.id, version: claims.version }).select('name email role blocked')
  requireThat(user && !user.blocked, 401, 'Session ended. Please sign in again.')
  req.user = user
  next()
}

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res.status(403).json({ error: 'You do not have permission.' })
    }
    next()
  }
}
