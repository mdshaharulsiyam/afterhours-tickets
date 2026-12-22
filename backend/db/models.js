import { Schema } from 'mongoose'
import { model } from './mongo.js'
import { categories, covers } from '../events/options.js'

const reference = (ref) => ({ type: Schema.Types.ObjectId, ref, required: true })
const text = { type: String, required: true }
const unique = { type: String, unique: true, sparse: true }
const price = { type: Number, min: 100, required: true }

export const User = model('User', {
  name: text,
  email: { ...text, unique: true, lowercase: true },
  password: { type: String, select: false },
  google_id: { ...unique, select: false },
  role: { type: String, enum: ['attendee', 'admin'], default: 'attendee' },
  blocked: { type: Boolean, default: false },
  version: { type: Number, default: 1 }
})

export const Event = model(
  'Event',
  {
    owner_id: reference('User'),
    title: text,
    venue: text,
    description: text,
    category: { ...text, enum: categories },
    photo: { ...text, enum: covers },
    starts_at: { type: Date, required: true },
    capacity: { type: Number, min: 1, required: true },
    available: { type: Number, min: 0, required: true },
    featured: { type: Boolean, default: false },
    deleted: { type: Boolean, default: false },
    price
  },
  [{ deleted: 1, starts_at: 1 }]
)

export const Booking = model(
  'Booking',
  {
    user_id: reference('User'),
    event_id: reference('Event'),
    quantity: { type: Number, required: true, min: 1, max: 6 },
    price,
    status: { type: String, enum: ['pending', 'paid', 'completed', 'cancelled'], default: 'pending' },
    expires_at: { type: Date, default: () => new Date(Date.now() + 15 * 60000) },
    created_at: { type: Date, default: Date.now },
    session_id: unique,
    payment_ref: unique,
    paid_at: Date
  },
  [
    { user_id: 1, created_at: -1 },
    { status: 1, expires_at: 1 }
  ]
)
