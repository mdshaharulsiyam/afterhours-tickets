import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { api, useAction, useData } from '../lib/api'
import { money } from '../lib/format'
import { Empty, Feedback, Stats } from '../components/Feedback'
import Ticket from '../components/tickets/Ticket'

export default function Tickets({ config }) {
  const { data, error, reload } = useData('/bookings')
  const action = useAction()
  const router = useRouter()
  const verify = router.query.verify
  useEffect(() => {
    if (!/^[a-f0-9]{24}$/.test(verify)) return
    action.run(async () => {
      await api('/bookings/' + verify + '/verify', 'POST')
      reload()
      router.replace('/tickets', undefined, { shallow: true })
    })
  }, [verify])
  useEffect(() => {
    const pending = data?.filter((b) => b.status === 'pending') || []
    if (!pending.length) return
    const delay = Math.min(...pending.map((b) => Date.parse(b.expires_at))) - Date.now()
    const timer = setTimeout(reload, Math.max(5000, delay + 500))
    return () => clearTimeout(timer)
  }, [data])
  if (!data) return <Feedback error={error} reload={reload} />
  const paid = data.filter((b) => b.paid_at)
  return (
    <>
      <h1>My tickets</h1>
      <Stats
        values={{
          'Paid tickets': paid.reduce((sum, b) => sum + b.quantity, 0),
          'Pending bookings': data.filter((b) => b.status === 'pending').length,
          'Total paid': money(paid.reduce((sum, b) => sum + b.price * b.quantity, 0))
        }}
      />
      {action.busy && <p>Verifying payment…</p>}
      {action.error && <p className="error">{action.error}</p>}
      {data.length ? (
        data.map((booking) => (
          <Ticket key={booking.id} booking={booking} reload={reload} checkout={config?.checkout} />
        ))
      ) : (
        <Empty>
          No tickets yet. <Link href="/">Find your first event</Link>
        </Empty>
      )}
    </>
  )
}

Tickets.role = 'attendee'
