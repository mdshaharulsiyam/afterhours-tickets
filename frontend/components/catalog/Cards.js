import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Bookmark, MapPin, Clock } from 'lucide-react'
import { date, time, money, photo } from '../../lib/format'

export function useSaved() {
  const [saved, setSaved] = useState([])
  useEffect(() => {
    setSaved(JSON.parse(localStorage.getItem('afterhours.saved') || '[]'))
  }, [])
  function toggle(id) {
    const ids = saved.includes(id) ? saved.filter((item) => item !== id) : [...saved, id]
    setSaved(ids)
    localStorage.setItem('afterhours.saved', JSON.stringify(ids))
  }
  return { saved, toggle }
}

export default function Cards({ events, saved, toggle }) {
  return (
    <div className="cards">
      {events.map((event) => (
        <article key={event.id} className="card">
          <Link href={'/events/' + event.id}>
            <div className="cover">
              <img src={photo(event)} alt="" loading="lazy" />
              <div className="date">
                <span>{date(event.starts_at, { month: 'short' })}</span>
                {date(event.starts_at, { day: '2-digit' })}
              </div>
            </div>
            <div className="caption">
              <div className="line">
                <span className="category">{event.category}</span>
                <strong>{event.available ? money(event.price) : 'Sold out'}</strong>
              </div>
              <h3>{event.title}</h3>
              <p>
                <MapPin />
                {event.venue}
              </p>
              <p>
                <Clock />
                {time(event.starts_at)}
              </p>
            </div>
          </Link>
          <button
            className="save"
            aria-label={'Save ' + event.title}
            aria-pressed={saved.includes(event.id)}
            onClick={() => toggle(event.id)}
          >
            <Bookmark size={18} />
          </button>
        </article>
      ))}
    </div>
  )
}
