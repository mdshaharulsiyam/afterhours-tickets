import mongoose from 'mongoose'
import { ensureConfigured } from '../config.js'

let connecting

export async function connect() {
  ensureConfigured()
  if (mongoose.connection.readyState === 1) return
  if (!connecting) {
    connecting = mongoose
      .connect(process.env.MONGODB_URI, {
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 8000
      })
      .finally(() => {
        connecting = null
      })
  }
  await connecting
}

export function transaction(work) {
  return mongoose.connection.transaction(work)
}

export function model(name, fields, indexes = []) {
  const schema = new mongoose.Schema(fields, {
    toJSON: {
      virtuals: true,
      transform: (_, row) => {
        delete row._id
        delete row.__v
      }
    }
  })
  for (const index of indexes) schema.index(index)
  return mongoose.models[name] || mongoose.model(name, schema)
}
