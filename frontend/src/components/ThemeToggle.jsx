import React, { useContext } from 'react'
import { ThemeContext } from '../context/ThemeContext'
import { MoonIcon, SunIcon } from './Icons'

const ThemeToggle = () => {
    const { theme, toggleTheme } = useContext(ThemeContext)
    const dark = theme === 'dark'
    return (
        <button type='button' onClick={toggleTheme} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} className='p-1 hover:text-accent'>
            {dark ? <SunIcon /> : <MoonIcon />}
        </button>
    )
}

export default ThemeToggle
