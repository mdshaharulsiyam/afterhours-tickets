import { z } from 'zod'
import { categories, covers } from './options.js'

const category = z.enum(categories)
export const eventInput = z.object({
  title: z.string().trim().min(3).max(80),
  venue: z.string().trim().min(3).max(100),
  category,
  photo: z.enum(covers),
  description: z.string().trim().min(10).max(1200),
  starts_at: z.iso.datetime().refine((date) => Date.parse(date) > Date.now(), 'Choose a future date'),
  price: z.number().int().min(100).max(1000000),
  capacity: z.number().int().min(1).max(50000)
})

export const filters = z.object({
  q: z.string().trim().max(80).default(''),
  category: category.optional(),
  sort: z.enum(['soon', 'low', 'high']).default('soon'),
  page: z.coerce.number().int().min(1).max(100000).default(1)
})
