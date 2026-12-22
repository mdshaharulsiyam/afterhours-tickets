import { api, useAction } from '../../lib/api'
import { categories, covers } from '@afterhours/api/options'

function dhakaTime(date) {
  return new Date(Date.parse(date) + 6 * 3600000).toISOString().slice(0, 16)
}

export default function EventForm({ event, close, reload }) {
  const { busy, error, run } = useAction()
  function save(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.currentTarget))
    body.price = Math.round(Number(body.price) * 100)
    body.capacity = Number(body.capacity)
    body.starts_at = new Date(body.starts_at + ':00+06:00').toISOString()
    run(async () => {
      if (event.id) await api('/manage/' + event.id, 'PUT', body)
      else await api('/manage', 'POST', body)
      reload()
      close()
    })
  }
  return (
    <form className="panel fields editor" onSubmit={save}>
      <h2 className="wide">{event.id ? 'Edit event' : 'New event'}</h2>
      <label>
        Title
        <input name="title" defaultValue={event.title} required minLength={3} maxLength={80} />
      </label>
      <label>
        Venue
        <input name="venue" defaultValue={event.venue} required minLength={3} maxLength={100} />
      </label>
      <label>
        Category
        <select name="category" defaultValue={event.category}>
          {categories.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <label>
        Cover photo
        <select name="photo" defaultValue={event.photo}>
          {covers.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <label>
        Price in USD
        <input
          name="price"
          type="number"
          min="1"
          step="0.01"
          max="10000"
          defaultValue={event.price ? event.price / 100 : ''}
          required
        />
      </label>
      <label>
        Capacity
        <input name="capacity" type="number" min="1" max="50000" defaultValue={event.capacity} required />
      </label>
      <label className="wide">
        Start time in Dhaka
        <input
          name="starts_at"
          type="datetime-local"
          min={dhakaTime(new Date())}
          defaultValue={event.starts_at ? dhakaTime(event.starts_at) : ''}
          required
        />
      </label>
      <label className="wide">
        Description
        <textarea name="description" defaultValue={event.description} minLength={10} maxLength={1200} required />
      </label>
      {error && <p className="wide error">{error}</p>}
      <button disabled={busy} className="primary">
        Save event
      </button>
      <button type="button" onClick={close}>
        Cancel
      </button>
    </form>
  )
}
