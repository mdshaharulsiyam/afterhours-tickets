import dotenv from 'dotenv'
import { resolve } from 'node:path'

dotenv.config({ path: [resolve('../backend/.env'), resolve('backend/.env')], quiet: true })

const env = process.env
export const origin = env.APP_URL || 'http://localhost:3000'
export const secret = env.JWT_SECRET
export const clientId = env.GOOGLE_CLIENT_ID || ''
export const clientSecret = env.GOOGLE_CLIENT_SECRET || ''
export const stripeKey = env.STRIPE_SECRET_KEY
export const cookies = { secure: origin.startsWith('https:'), httpOnly: true, sameSite: 'lax', path: '/' }

export function ensureConfigured() {
  if (!env.MONGODB_URI || !secret || secret.length < 32) throw Error('Set MONGODB_URI and a long JWT_SECRET')
  if (stripeKey && !stripeKey.startsWith('sk_test_')) throw Error('Use a Stripe test secret key')
}
