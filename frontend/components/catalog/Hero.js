import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, MapPin } from 'lucide-react'
import { date, time, money, photo } from '../../lib/format'
import { useData } from '../../lib/api'
import { Feedback } from '../Feedback'

export default function Hero() {
  const { data, error, reload } = useData('/events/featured')
  const [current, setCurrent] = useState(0)
  if (!data)
    return (
      <div className="hero">
        <Feedback error={error} reload={reload} />
      </div>
    )
  if (!data.length) return null
  const event = data[current]
  const slide = (offset) => setCurrent((current + offset + data.length) % data.length)
  return (
    <section className="hero" aria-label="Featured events">
      <img key={event.id} className="backdrop" src={photo(event)} alt="" fetchPriority="high" />
      <div className="feature">
        <span className="eyebrow">
          <i /> Featured event
        </span>
        <h1>{event.title}</h1>
        <div className="meta">
          <span>
            <CalendarDays />
            {date(event.starts_at)} · {time(event.starts_at)}
          </span>
          <span>
            <MapPin />
            {event.venue}
          </span>
        </div>
        <div className="cta">
          <Link className="primary" href={'/events/' + event.id}>
            Get tickets <ArrowUpRight size={19} />
          </Link>
          <span>
            From <strong>{money(event.price)}</strong>
          </span>
        </div>
      </div>
      {data.length > 1 && (
        <div className="slides">
          <div className="dots">
            {data.map((item, i) => (
              <button
                key={item.id}
                aria-label={'Show ' + item.title}
                aria-pressed={i === current}
                onClick={() => setCurrent(i)}
              />
            ))}
          </div>
          <button className="icon" aria-label="Previous event" onClick={() => slide(-1)}>
            <ChevronLeft />
          </button>
          <button className="icon" aria-label="Next event" onClick={() => slide(1)}>
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  )
}
