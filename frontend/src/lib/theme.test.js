import { describe, it, expect } from 'vitest'
import { applyTheme, resolveInitialTheme, saveTheme } from './theme'

const storage = (initial = {}) => {
  const data = { ...initial }
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v }, data }
}

describe('theme helpers', () => {
  it('prefers the saved theme over the system one', () => {
    expect(resolveInitialTheme(storage({ theme: 'light' }), true)).toBe('light')
    expect(resolveInitialTheme(storage({ theme: 'dark' }), false)).toBe('dark')
  })
  it('falls back to the system preference', () => {
    expect(resolveInitialTheme(storage(), true)).toBe('dark')
    expect(resolveInitialTheme(storage(), false)).toBe('light')
  })
  it('survives a storage that throws (private mode)', () => {
    const broken = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
    expect(resolveInitialTheme(broken, true)).toBe('dark')
    expect(() => saveTheme(broken, 'dark')).not.toThrow()
  })
  it('toggles the dark class on the root element', () => {
    applyTheme(document.documentElement, 'dark')
    expect(document.documentElement).toHaveClass('dark')
    applyTheme(document.documentElement, 'light')
    expect(document.documentElement).not.toHaveClass('dark')
  })
})
