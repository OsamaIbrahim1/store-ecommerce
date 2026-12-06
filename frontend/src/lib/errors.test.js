import { describe, it, expect } from 'vitest'
import { formatCountdown, friendlyError, parseLockout } from './errors'

const err = (status, data = {}, headers = {}) => ({ message: data.message, response: { status, data, headers } })

describe('friendlyError', () => {
  it('uses the server message', () => {
    expect(friendlyError(err(400, { message: 'Bad size' }))).toBe('Bad size')
  })
  it('adds advice for OUT_OF_STOCK', () => {
    expect(friendlyError(err(409, { message: 'Only 2 left of Tee', code: 'OUT_OF_STOCK' }))).toMatch(/Only 2 left of Tee.*adjust your cart/)
  })
})

describe('parseLockout', () => {
  it('ignores other statuses', () => {
    expect(parseLockout(err(401, { message: 'Invalid email or password' }))).toBeNull()
  })
  it('reads Retry-After for a locked account', () => {
    expect(parseLockout(err(429, { message: 'Locked', code: 'ACCOUNT_LOCKED' }, { 'retry-after': '900' }))).toEqual({ locked: true, seconds: 900, message: 'Locked' })
  })
  it('defaults to a minute when the header is missing', () => {
    expect(parseLockout(err(429, { message: 'Slow down' })).seconds).toBe(60)
  })
})

describe('formatCountdown', () => {
  it('formats m:ss', () => {
    expect(formatCountdown(605)).toBe('10:05')
  })
})
