import Link from 'next/link'
import { useRouter } from 'next/router'
import { api, useAction } from '../../lib/api'
import { destination } from '@afterhours/api/destination'
import GoogleLogin from './GoogleLogin'

export default function Access({ register, setUser }) {
  const router = useRouter()
  const { run, busy, error } = useAction()
  const next = router.query.next
  const alternate = (register ? '/login' : '/register') + (next ? '?next=' + encodeURIComponent(next) : '')
  function submit(path, body) {
    run(async () => {
      const user = await api('/auth/' + path, 'POST', body)
      setUser(user)
      await router.replace(destination(user, next))
    })
  }
  function send(event) {
    event.preventDefault()
    submit(register ? 'register' : 'login', Object.fromEntries(new FormData(event.currentTarget)))
  }
  return (
    <section className="access panel">
      <span className="eyebrow">Afterhours</span>
      <h1>{register ? 'Create account' : 'Welcome back'}</h1>
      <form onSubmit={send} className="fields">
        {register && (
          <label>
            Name
            <input name="name" required minLength={2} maxLength={60} autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input name="email" required type="email" maxLength={254} autoComplete="email" />
        </label>
        <label>
          Password
          <input
            name="password"
            required
            type="password"
            minLength={8}
            maxLength={72}
            placeholder="At least 8 characters"
            autoComplete={register ? 'new-password' : 'current-password'}
          />
        </label>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button disabled={busy} className="primary">
          {busy ? 'Please wait…' : register ? 'Sign up' : 'Log in'}
        </button>
      </form>
      <GoogleLogin next={next} result={router.query.google} />
      <p>
        {register ? 'Already registered?' : 'New here?'}{' '}
        <Link href={alternate}>{register ? 'Log in' : 'Sign up'}</Link>
      </p>
    </section>
  )
}
