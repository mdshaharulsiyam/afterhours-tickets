import { useEffect, useState } from 'react'

export async function api(path, method = 'GET', data = {}) {
  const options =
    method === 'GET'
      ? {}
      : {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        }
  const response = await fetch('/api' + path, options)
  if (response.status === 401 && !path.startsWith('/auth/')) {
    location.assign('/login?next=' + encodeURIComponent(location.pathname + location.search))
  }
  const result = await response.json()
  if (!response.ok) throw Error(result.error || 'Request failed.')
  return result
}

export function useData(path) {
  const [state, setState] = useState({})
  const [version, setVersion] = useState(0)
  const reload = () => setVersion((current) => current + 1)
  useEffect(() => {
    if (!path) return
    let active = true
    api(path)
      .then((data) => {
        if (active) setState({ path, data })
      })
      .catch((error) => {
        if (active) setState({ path, error: error.message })
      })
    return () => {
      active = false
    }
  }, [path, version])
  return { ...(path === state.path ? state : {}), reload }
}

export function useAction() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function run(action) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (issue) {
      setError(issue.message)
    } finally {
      setBusy(false)
    }
  }
  return { error, busy, run }
}
