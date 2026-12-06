import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { MemoryRouter } from 'react-router-dom'
import Login from './Login'
import { ShopContext } from '../context/ShopContext'

vi.mock('axios')
vi.mock('react-toastify', () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() } }))

const renderLogin = (value = {}) =>
  render(
    <MemoryRouter>
      <ShopContext.Provider value={{ token: '', setToken: vi.fn(), navigate: vi.fn(), ...value }}>
        <Login />
      </ShopContext.Provider>
    </MemoryRouter>
  )

const fill = async () => {
  await userEvent.type(screen.getByLabelText('Email'), 'a@b.com')
  await userEvent.type(screen.getByLabelText('Password', { exact: true }), 'wrong-password')
}

beforeEach(() => vi.clearAllMocks())

describe('Login', () => {
  it('shows a lockout message with a countdown and disables the button on 429 ACCOUNT_LOCKED', async () => {
    axios.post.mockRejectedValue({
      message: 'Too many failed attempts. Try again in 15 minute(s)',
      apiCode: 'ACCOUNT_LOCKED',
      response: { status: 429, headers: { 'retry-after': '900' }, data: { code: 'ACCOUNT_LOCKED', message: 'Too many failed attempts. Try again in 15 minute(s)' } },
    })
    renderLogin()
    await fill()
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Account temporarily locked')
    expect(alert).toHaveTextContent('15:00')
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeDisabled()
  })

  it('stores the token after a successful login', async () => {
    const setToken = vi.fn()
    axios.post.mockResolvedValue({ data: { success: true, token: 'jwt-token' } })
    renderLogin({ setToken })
    await fill()
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }))
    await vi.waitFor(() => expect(setToken).toHaveBeenCalledWith('jwt-token'))
    expect(localStorage.getItem('token')).toBe('jwt-token')
    localStorage.removeItem('token')
  })

  it('has a working show/hide button on the password field', async () => {
    renderLogin()
    const input = screen.getByLabelText('Password', { exact: true })
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(input).toHaveAttribute('type', 'text')
  })
})
