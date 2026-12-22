import { useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { CalendarDays, MapPin, ArrowLeft } from 'lucide-react'
import { Feedback } from '../../components/Feedback'
import Quantity from '../../components/tickets/Quantity'
import { api, useAction, useData } from '../../lib/api'
import { money, date, time, photo } from '../../lib/format'

export default function Details({ user }) {
  const router = useRouter()
  const { data: event, error, reload } = useData(router.isReady ? '/events/' + router.query.id : null)
  const [quantity, setQuantity] = useState(1)
  const action = useAction()
  if (!event) return <Feedback error={error} reload={reload} />
  function reserve() {
    if (!user) return router.push('/login?next=' + encodeURIComponent(router.asPath))
    action.run(async () => {
      await api('/bookings', 'POST', { eventId: event.id, quantity })
      await router.push('/tickets')
    })
  }
  const open = event.available > 0 && new Date(event.starts_at) > new Date()
  return (
    <>
      <Link className="back" href="/">
        <ArrowLeft size={17} />
        Discover
      </Link>
      <div className="detail">
        <section>
          <img src={photo(event)} alt="" />
          <span className="category">{event.category}</span>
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
          <p className="description">{event.description}</p>
        </section>
        <aside className="panel">
          <h2>General admission</h2>
          <p className="muted">
            {money(event.price)} per person · {event.available} seats left
          </p>
          {user?.role === 'admin' ? (
            <Link className="primary" href="/admin">
              Manage events
            </Link>
          ) : open ? (
            <>
              <div className="line">
                Tickets
                <Quantity value={quantity} max={event.available} onChange={setQuantity} />
              </div>
              <div className="line">
                <strong>Total</strong>
                <h3>{money(event.price * quantity)}</h3>
              </div>
              <button className="primary" disabled={action.busy} onClick={reserve}>
                {user ? 'Reserve tickets' : 'Log in to reserve'}
              </button>
              <p className="muted">We’ll hold your seats for 15 minutes. Pay from My tickets to confirm.</p>
            </>
          ) : (
            <p>Booking closed</p>
          )}
          {action.error && <p className="error">{action.error}</p>}
        </aside>
      </div>
    </>
  )
}
