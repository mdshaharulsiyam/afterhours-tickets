import Link from 'next/link'
import { useRouter } from 'next/router'
import { AudioLines, LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { api } from '../lib/api'

export default function Header({ user, setUser }) {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const admin = user?.role === 'admin'
  const links = admin
    ? { '/': 'Discover', '/admin': 'Events', '/admin/users': 'Users', '/admin/payments': 'Payments' }
    : { '/': 'Discover', '/saved': 'Saved', '/tickets': 'My tickets' }
  async function logout() {
    await api('/auth/logout', 'POST')
    await router.replace('/')
    setUser(null)
  }
  return (
    <header
      onClick={(e) => {
        if (e.target.closest('a')) setOpen(false)
      }}
    >
      <div className="wrap top">
        <Link href="/" className="brand">
          <AudioLines size={33} strokeWidth={3} />
          Afterhours
        </Link>
        <nav className={open ? 'open' : ''}>
          {Object.entries(links).map(([path, title]) => (
            <Link className={router.pathname === path ? 'active' : ''} href={path} key={path}>
              {title}
            </Link>
          ))}
        </nav>
        <div className="account">
          {user ? (
            <>
              <span>{user.name.split(' ')[0]}</span>
              <button className="icon" aria-label="Sign out" onClick={logout}>
                <LogOut size={19} />
              </button>
            </>
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link className="primary" href="/register">
                Sign up
              </Link>
            </>
          )}
          <button aria-label="Toggle menu" aria-expanded={open} className="menu" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}
