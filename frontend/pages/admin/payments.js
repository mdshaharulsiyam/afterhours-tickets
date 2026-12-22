import { api, useAction, useData } from '../../lib/api'
import { date, money } from '../../lib/format'
import { Empty, Feedback, Stats } from '../../components/Feedback'

export default function Payments() {
  const { data, error, reload } = useData('/payments')
  const action = useAction()
  if (!data) return <Feedback error={error} reload={reload} />
  const paid = data.filter((b) => b.paid_at)
  function checkIn(booking) {
    if (!confirm('Check in all tickets for booking #' + booking.id + '?')) return
    action.run(async () => {
      await api('/payments/' + booking.id, 'PATCH')
      reload()
    })
  }
  return (
    <>
      <h1>Payments</h1>
      <Stats
        values={{
          Bookings: data.length,
          Payments: paid.length,
          'Total paid': money(paid.reduce((sum, b) => sum + b.quantity * b.price, 0))
        }}
      />
      {action.error && <p className="error">{action.error}</p>}
      {!data.length && <Empty>No bookings yet.</Empty>}
      {data.map((b) => (
        <article className="row panel" key={b.id}>
          <div>
            <span className={'status ' + b.status}>{b.status}</span>
            <h3>
              #{b.id.slice(-8)} · {b.title}
            </h3>
            <p>
              {b.email} · {b.quantity} × {money(b.price)} · {money(b.quantity * b.price)}
            </p>
            {b.paid_at && (
              <p className="muted">
                {date(b.paid_at)} · {b.payment_ref}
              </p>
            )}
          </div>
          {b.status === 'paid' && (
            <div className="actions">
              <button disabled={action.busy} className="outline" onClick={() => checkIn(b)}>
                Check in
              </button>
            </div>
          )}
        </article>
      ))}
    </>
  )
}

Payments.role = 'admin'
