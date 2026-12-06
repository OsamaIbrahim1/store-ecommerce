import React, { useContext, useEffect, useRef, useState } from 'react'
import { assets } from '../assets/assets'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ShopContext } from '../context/ShopContext'
import { WishlistContext } from '../context/WishlistContext'
import ThemeToggle from './ThemeToggle'
import { CartIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from './Icons'

const LINKS = [['/', 'HOME'], ['/collection', 'COLLECTION'], ['/about', 'ABOUT'], ['/contact', 'CONTACT']]

const Badge = ({ n }) => n > 0 ? (
    <span className='absolute -right-2 -top-2 min-w-4 h-4 px-1 grid place-items-center rounded-full bg-accent text-white text-[10px] leading-none'>{n}</span>
) : null

const Navbar = () => {
    const [menuOpen, setMenuOpen] = useState(false)
    const [searchOpen, setSearchOpen] = useState(false)
    const [term, setTerm] = useState('')
    const [profileOpen, setProfileOpen] = useState(false)
    const searchRef = useRef(null)
    const { getCartCount, navigate, token, logout } = useContext(ShopContext)
    const { count: wishCount } = useContext(WishlistContext)
    const location = useLocation()
    const cartCount = getCartCount()

    useEffect(() => { setMenuOpen(false); setProfileOpen(false) }, [location.pathname])
    useEffect(() => { if (searchOpen) searchRef.current?.focus() }, [searchOpen])

    const submitSearch = (event) => {
        event.preventDefault()
        const q = term.trim()
        navigate(q ? `/collection?q=${encodeURIComponent(q)}` : '/collection')
        setSearchOpen(false)
    }

    return (
        <header className='sticky top-0 z-40 bg-bg/90 backdrop-blur border-b -mx-4 px-4 sm:-mx-[5vw] sm:px-[5vw] md:-mx-[7vw] md:px-[7vw] lg:-mx-[9vw] lg:px-[9vw]'>
            <div className='flex items-center justify-between py-4 font-medium'>
                <Link to='/' aria-label='Forever home'>
                    <img src={assets.logo} className='w-32 sm:w-36 icon-img' alt='Forever' />
                </Link>

                <nav aria-label='Main' className='hidden sm:flex gap-6 text-sm'>
                    {LINKS.map(([to, label]) => (
                        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex flex-col items-center gap-1 ${isActive ? 'text-ink' : 'text-muted hover:text-ink'}`}>
                            <p>{label}</p>
                            <hr className='w-2/4 border-none h-[1.5px] bg-ink hidden' />
                        </NavLink>
                    ))}
                </nav>

                <div className='flex items-center gap-4 sm:gap-5'>
                    <button type='button' onClick={() => setSearchOpen((v) => !v)} aria-label='Search products' aria-expanded={searchOpen} className='p-1 hover:text-accent'><SearchIcon /></button>
                    <ThemeToggle />
                    <Link to='/wishlist' aria-label={`Wishlist, ${wishCount} item${wishCount === 1 ? '' : 's'}`} className='relative p-1 hover:text-accent'>
                        <HeartIcon /><Badge n={wishCount} />
                    </Link>

                    <div className='relative' onMouseEnter={() => token && setProfileOpen(true)} onMouseLeave={() => setProfileOpen(false)}>
                        <button type='button' aria-label={token ? 'Account menu' : 'Log in'} aria-haspopup={token ? 'menu' : undefined} aria-expanded={token ? profileOpen : undefined}
                            onClick={() => (token ? setProfileOpen((v) => !v) : navigate('/login'))} className='p-1 hover:text-accent'><UserIcon /></button>
                        {token && profileOpen && (
                            <div role='menu' className='absolute right-0 pt-2 z-50'>
                                <div className='flex flex-col w-40 py-2 bg-bg border rounded shadow-card text-sm'>
                                    <button role='menuitem' onClick={() => navigate('/orders')} className='text-left px-4 py-2 text-muted hover:text-ink hover:bg-soft'>Orders</button>
                                    <button role='menuitem' onClick={() => navigate('/wishlist')} className='text-left px-4 py-2 text-muted hover:text-ink hover:bg-soft'>Wishlist</button>
                                    <button role='menuitem' onClick={logout} className='text-left px-4 py-2 text-muted hover:text-ink hover:bg-soft'>Logout</button>
                                </div>
                            </div>
                        )}
                    </div>

                    <Link to='/cart' aria-label={`Cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`} className='relative p-1 hover:text-accent'>
                        <CartIcon /><Badge n={cartCount} />
                    </Link>
                    <button type='button' onClick={() => setMenuOpen(true)} aria-label='Open menu' className='p-1 sm:hidden'><MenuIcon /></button>
                </div>
            </div>

            {searchOpen && (
                <form onSubmit={submitSearch} role='search' className='pb-4'>
                    <label htmlFor='nav-search' className='sr-only'>Search products</label>
                    <div className='flex items-center gap-3 border border-ink/30 rounded-full px-4 py-2'>
                        <SearchIcon width={16} height={16} />
                        <input ref={searchRef} id='nav-search' value={term} onChange={(e) => setTerm(e.target.value)} placeholder='Search products' className='flex-1 outline-none text-sm' />
                        <button type='button' onClick={() => setSearchOpen(false)} aria-label='Close search'><CloseIcon width={16} height={16} /></button>
                    </div>
                </form>
            )}

            {/* mobile drawer */}
            <div className={`fixed inset-0 z-50 bg-bg transition-transform duration-300 sm:hidden ${menuOpen ? 'translate-x-0' : 'translate-x-full'}`} aria-hidden={!menuOpen} {...(!menuOpen && { inert: '' })}>
                <div className='flex items-center justify-between p-4 border-b'>
                    <span className='font-medium'>Menu</span>
                    <button type='button' onClick={() => setMenuOpen(false)} aria-label='Close menu'><CloseIcon /></button>
                </div>
                <nav aria-label='Mobile' className='flex flex-col'>
                    {[...LINKS, ['/wishlist', 'WISHLIST'], ['/orders', 'ORDERS']].map(([to, label]) => (
                        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `py-3 pl-6 border-b ${isActive ? 'bg-brand text-brand-fg' : 'text-muted'}`}>{label}</NavLink>
                    ))}
                </nav>
            </div>
        </header>
    )
}

export default Navbar
