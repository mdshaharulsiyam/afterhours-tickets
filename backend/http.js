import { z } from 'zod'

export const id = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid ID')

export function requireThat(condition, status, message) {
  if (!condition) throw Object.assign(new Error(message), { status })
}

export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error instanceof z.ZodError) {
    const issue = error.issues[0]
    return res.status(400).json({ error: [issue.path.join('.'), issue.message].filter(Boolean).join(' · ') })
  }
  if (error.code === 11000) return res.status(409).json({ error: 'That record already exists.' })
  if (error.status && error.status < 500) return res.status(error.status).json({ error: error.message })
  console.error(error.name, error.code || 'server error')
  res
    .status(error.status || 500)
    .json({ error: error.status === 503 ? error.message : 'Something went wrong. Please try again.' })
}
