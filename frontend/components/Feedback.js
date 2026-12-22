import { LoaderCircle } from 'lucide-react'

export function Feedback({ error, reload }) {
  return (
    <div className="feedback" role="status">
      {error ? (
        <>
          <p className="error">{error}</p>
          <button className="outline" onClick={reload}>
            Try again
          </button>
        </>
      ) : (
        <>
          <LoaderCircle className="spin" size={22} /> Loading…
        </>
      )}
    </div>
  )
}

export function Empty({ children }) {
  return <div className="panel empty">{children}</div>
}

export function Stats({ values }) {
  return (
    <section className="stats">
      {Object.entries(values).map(([key, value]) => (
        <div className="panel" key={key}>
          <span className="muted">{key}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </section>
  )
}
