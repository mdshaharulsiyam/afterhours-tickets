import { api, useAction, useData } from '../../lib/api'
import { Feedback, Stats } from '../../components/Feedback'

export default function Users({ user }) {
  const { data, error, reload } = useData('/users')
  const action = useAction()
  if (!data) return <Feedback error={error} reload={reload} />
  function update(target, change) {
    if (!confirm('Change access for ' + target.email + '?')) return
    action.run(async () => {
      await api('/users/' + target.id, 'PATCH', change)
      reload()
    })
  }
  return (
    <>
      <h1>Users</h1>
      <Stats
        values={{
          Accounts: data.length,
          Admins: data.filter((u) => u.role === 'admin').length,
          Blocked: data.filter((u) => u.blocked).length
        }}
      />
      {action.error && <p className="error">{action.error}</p>}
      {data.map((target) => (
        <article className="row panel" key={target.id}>
          <div>
            <h3>{target.name}</h3>
            <p className="muted">{target.email}</p>
          </div>
          <div className="actions">
            {user.id === target.id ? (
              <span>Admin · You</span>
            ) : (
              <>
                <select
                  aria-label={'Role of ' + target.name}
                  disabled={action.busy}
                  value={target.role}
                  onChange={(e) => update(target, { role: e.target.value })}
                >
                  <option value="attendee">Attendee</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  className="outline"
                  disabled={action.busy}
                  onClick={() => update(target, { blocked: !target.blocked })}
                >
                  {target.blocked ? 'Unblock' : 'Block'}
                </button>
              </>
            )}
          </div>
        </article>
      ))}
    </>
  )
}

Users.role = 'admin'
