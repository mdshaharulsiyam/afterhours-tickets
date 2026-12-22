import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import '@fontsource-variable/dm-sans'
import '@fontsource/anton/latin-400.css'
import '../styles/index.css'
import Header from '../components/Header'
import { Feedback } from '../components/Feedback'
import { api, useData } from '../lib/api'
import { dashboard } from '@afterhours/api/destination'

export default function App({ Component, pageProps }) {
  const [user, setUser] = useState()
  const router = useRouter()
  const config = useData('/auth/config')
  const role = Component.role
  useEffect(() => {
    api('/auth/me')
      .catch(() => null)
      .then((session) => setUser((current) => (current === undefined ? session : current)))
  }, [])
  useEffect(() => {
    if (!role || !router.isReady || user === undefined) return
    if (!user) router.replace('/login?next=' + encodeURIComponent(router.asPath))
    else if (role !== user.role) router.replace(dashboard(user))
  }, [role, user, router.isReady, router.asPath])
  return (
    <>
      <Head>
        <title>Afterhours — Events in Dhaka</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/mark.svg" />
      </Head>
      <Header user={user} setUser={setUser} />
      <main className="wrap">
        {role && user?.role !== role ? (
          <Feedback />
        ) : (
          <Component {...pageProps} user={user} setUser={setUser} config={config.data} />
        )}
      </main>
    </>
  )
}
