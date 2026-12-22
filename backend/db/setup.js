import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connect } from './mongo.js'
import { User, Event, Booking } from './models.js'
import { lineup } from './lineup.js'

async function seedUser(name, role, password) {
  if (!password || password.length < 10 || Buffer.byteLength(password) > 72) {
    throw Error('Use seed passwords of at least ten characters and up to 72 bytes')
  }
  const email = role + '@afterhours.test'
  return User.findOneAndUpdate(
    { email },
    {
      $setOnInsert: { name, role, email, password: await bcrypt.hash(password, 12) }
    },
    { upsert: true, returnDocument: 'after' }
  )
}

function sampleEvent(owner_id, [title, category, venue, photo, dollars, description], index) {
  const starts_at = new Date()
  starts_at.setUTCDate(starts_at.getUTCDate() + 3 + index * 2)
  starts_at.setUTCHours(13, 0, 0, 0)
  const capacity = category === 'Workshop' ? 20 : 250
  return {
    owner_id,
    title,
    category,
    venue,
    photo,
    description,
    starts_at,
    price: dollars * 100,
    capacity,
    available: capacity,
    featured: ['sunset', 'festival', 'rock'].includes(photo)
  }
}

try {
  await connect()
  await Promise.all([User.init(), Event.init(), Booking.init()])
  const admin = await seedUser('Ari Rahman', 'admin', process.env.ADMIN_PASSWORD)
  await seedUser('Maya Khan', 'attendee', process.env.ATTENDEE_PASSWORD)
  if (!(await Event.exists({}))) {
    await Event.insertMany(lineup.map((item, index) => sampleEvent(admin.id, item, index)))
  }
  console.log('Afterhours MongoDB ready')
} finally {
  await mongoose.disconnect()
}
