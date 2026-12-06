import React, { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { assets } from '../assets/assets'
import Icon from './Icon'

const NAV = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/list', label: 'Products', icon: 'products' },
  { to: '/add', label: 'Add product', icon: 'add' },
  { to: '/orders', label: 'Orders', icon: 'orders' },
  { to: '/users', label: 'Customers', icon: 'users' },
]

const NavItems = ({ onNavigate }) => (
  <nav className="flex flex-col gap-1 p-3" aria-label="Main">
    {NAV.map((item) => (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-primary/10 text-primary' : 'text-muted hover:bg-subtle hover:text-fg'}`
        }
      >
        <Icon name={item.icon} />
        {item.label}
      </NavLink>
    ))}
  </nav>
)

const Layout = ({ theme, onToggleTheme, onLogout, children }) => {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])

  return (
    <div className="min-h-screen lg:pl-64">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface lg:block">
        <div className="flex h-16 items-center border-b border-line px-5">
          <img className="h-6" src={assets.logo} alt="Forever" />
          <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-primary">Admin</span>
        </div>
        <NavItems />
      </aside>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 w-64 border-r border-line bg-surface" role="dialog" aria-label="Navigation">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <img className="h-6" src={assets.logo} alt="Forever" />
              <button type="button" className="btn-icon" onClick={() => setOpen(false)} aria-label="Close menu"><Icon name="close" /></button>
            </div>
            <NavItems onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur sm:px-6">
        <button type="button" className="btn-icon lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
        <div className="hidden lg:block" />
        <div className="flex items-center gap-1">
          <button type="button" className="btn-icon" onClick={onToggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <button type="button" className="btn-outline ml-2" onClick={onLogout}><Icon name="logout" className="h-4 w-4" />Logout</button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  )
}

export default Layout
