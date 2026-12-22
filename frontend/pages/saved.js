import { useEffect, useState } from 'react'
import Link from 'next/link'
import Cards, { useSaved } from '../components/catalog/Cards'
import { Empty } from '../components/Feedback'
import { api } from '../lib/api'

export default function Saved() {
  const { saved, toggle } = useSaved()
  const [events, setEvents] = useState([])
  useEffect(() => {
    let active = true
    Promise.all(saved.map((id) => api('/events/' + id).catch(() => null))).then((list) => {
      if (active) setEvents(list.filter(Boolean))
    })
    return () => {
      active = false
    }
  }, [saved])
  return (
    <>
      <h1>Saved events</h1>
      <p className="muted">Your bookmarks on this browser.</p>
      {events.length ? (
        <Cards events={events} saved={saved} toggle={toggle} />
      ) : (
        <Empty>
          Save events with the bookmark icon. <Link href="/">Discover events</Link>
        </Empty>
      )}
    </>
  )
}
