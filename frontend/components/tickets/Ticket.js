import { api, useAction } from '../../lib/api'
import { money, date, time, photo } from '../../lib/format'
import Quantity from './Quantity'

export default function Ticket({ booking: b, reload, checkout }) {
  const { run, error, busy } = useAction()
  const path = '/bookings/' + b.id
  function change(method, body, suffix = '') {
    run(async () => {
      const result = await api(path + suffix, method, body)
      if (result.url) location.assign(result.url)
      else reload()
    })
  }
  function cancel() {
    if (!confirm('Cancel this booking and release the seats?')) return
    if (b.session_id) change('POST', {}, '/close')
    else change('PATCH', { status: 'cancelled' })
  }
  const pending = b.status === 'pending'
  return (
    <article className="ticket panel">
      <img src={photo(b)} alt="" />
      <div>
        <span className={'status ' + b.status}>{b.status}</span>
        <h3>{b.title}</h3>
        <p>
          {date(b.starts_at)} · {time(b.starts_at)} · {b.venue}
        </p>
        <p className="muted">
          #{b.id.slice(-8)} · {b.quantity} × {money(b.price)} · {money(b.quantity * b.price)} total
        </p>
        {pending && <p>Hold ends at {time(b.expires_at)} Dhaka time</p>}
        {error && <p className="error">{error}</p>}
      </div>
      <div className="actions">
        {pending && (
          <>
            {!b.session_id && (
              <Quantity value={b.quantity} busy={busy} onChange={(quantity) => change('PATCH', { quantity })} />
            )}
            {checkout === 'off' ? (
              <span>Stripe setup required</span>
            ) : (
              <button
                className="primary"
                disabled={busy || !checkout}
                onClick={() => change('POST', {}, '/checkout')}
              >
                {b.session_id ? 'Resume Stripe' : 'Pay with Stripe'}
              </button>
            )}
            {b.session_id && (
              <button disabled={busy} onClick={() => change('POST', {}, '/verify')}>
                Verify payment
              </button>
            )}
            <button disabled={busy} onClick={cancel}>
              Cancel
            </button>
          </>
        )}
        {b.status === 'cancelled' && (
          <button
            className="outline"
            disabled={busy}
            onClick={() => confirm('Remove cancelled booking from history?') && change('DELETE')}
          >
            Delete
          </button>
        )}
      </div>
    </article>
  )
}
