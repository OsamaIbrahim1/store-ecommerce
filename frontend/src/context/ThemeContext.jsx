import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { applyTheme, resolveInitialTheme, saveTheme } from '../lib/theme'

export const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} })

const systemPrefersDark = () =>
    typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches

const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState(() => {
        try {
            return resolveInitialTheme(window.localStorage, systemPrefersDark())
        } catch {
            return resolveInitialTheme(null, systemPrefersDark())
        }
    })

    useEffect(() => {
        applyTheme(document.documentElement, theme)
    }, [theme])

    const toggleTheme = useCallback(() => {
        setTheme((current) => {
            const next = current === 'dark' ? 'light' : 'dark'
            try { saveTheme(window.localStorage, next) } catch { /* ignore */ }
            return next
        })
    }, [])

    const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme])
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export default ThemeProvider
