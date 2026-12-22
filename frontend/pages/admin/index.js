import { useState } from 'react'
import { Plus } from 'lucide-react'
import { api, useAction, useData } from '../../lib/api'
import { money, date, photo } from '../../lib/format'
import { Empty, Feedback, Stats } from '../../components/Feedback'
import EventForm from '../../components/admin/EventForm'

export default function Admin({ user }) {
  const [editing, setEditing] = useState(null)
  const { data, error, reload } = useData('/manage')
  const action = useAction()
  if (!data) return <Feedback error={error} reload={reload} />
  function remove(event) {
    if (!confirm('Delete ' + event.title + '?')) return
    action.run(async () => {
      await api('/manage/' + event.id, 'DELETE')
      reload()
    })
  }
  function edit(event) {
    setEditing(event)
    window.scrollTo(0, 0)
  }
  return (
    <>
      <div className="line">
        <h1>Events</h1>
        {!editing && (
          <button className="primary" onClick={() => edit({})}>
            <Plus size={17} />
            New event
          </button>
        )}
      </div>
      <Stats
        values={{
          'All events': data.length,
          'Reserved seats': data.reduce((sum, e) => sum + e.capacity - e.available, 0),
          'Open seats': data.reduce((sum, e) => sum + e.available, 0)
        }}
      />
      {editing && <EventForm key={editing.id} event={editing} close={() => setEditing(null)} reload={reload} />}
      {action.error && (
        <p className="error" role="alert">
          {action.error}
        </p>
      )}
      {!data.length && <Empty>Create your first event.</Empty>}
      {data.map((event) => (
        <article className="row panel" key={event.id}>
          <img src={photo(event)} alt="" />
          <div>
            <h3>{event.title}</h3>
            <p className="muted">
              {date(event.starts_at)} · {money(event.price)} · {event.available}/{event.capacity} available
            </p>
          </div>
          {event.owner_id === user.id && (
            <div className="actions">
              <button className="outline" onClick={() => edit(event)}>
                Edit
              </button>
              <button disabled={action.busy} onClick={() => remove(event)}>
                Delete
              </button>
            </div>
          )}
        </article>
      ))}
    </>
  )
}

Admin.role = 'admin'
