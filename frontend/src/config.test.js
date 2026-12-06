import { describe, it, expect, vi, afterEach } from 'vitest'

describe('backendUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('strips trailing slashes from VITE_BACKEND_URL', async () => {
    vi.stubEnv('VITE_BACKEND_URL', 'https://api.example.com//')
    const { backendUrl } = await import('./config')
    expect(backendUrl).toBe('https://api.example.com')
  })

  it('falls back to localhost for local development', async () => {
    vi.stubEnv('VITE_BACKEND_URL', '')
    const { backendUrl } = await import('./config')
    expect(backendUrl).toBe('http://localhost:4000')
  })
})
