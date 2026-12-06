import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { toast } from 'react-toastify'
import Login from './Login'

vi.mock('axios', () => ({ default: { post: vi.fn() } }))
vi.mock('react-toastify', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

const fillAndSubmit = async () => {
  await userEvent.type(screen.getByPlaceholderText('your@email.com'), 'admin@shop.test')
  await userEvent.type(screen.getByPlaceholderText('Enter your password'), 'secret-pass')
  await userEvent.click(screen.getByRole('button', { name: 'Login' }))
}

describe('admin Login', () => {
  beforeEach(() => vi.clearAllMocks())

  it('hands the token to the app after a successful login', async () => {
    axios.post.mockResolvedValue({ data: { success: true, token: 'jwt-token' } })
    const setToken = vi.fn()
    render(<Login setToken={setToken} />)

    await fillAndSubmit()

    await waitFor(() => expect(setToken).toHaveBeenCalledWith('jwt-token'))
    expect(axios.post.mock.calls[0][0]).toMatch(/\/api\/user\/admin$/)
    expect(axios.post.mock.calls[0][1]).toEqual({ email: 'admin@shop.test', password: 'secret-pass' })
  })

  it('shows the server error and does not log in when the request fails', async () => {
    axios.post.mockRejectedValue(new Error('Invalid email or password'))
    const setToken = vi.fn()
    render(<Login setToken={setToken} />)

    await fillAndSubmit()

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Invalid email or password'))
    expect(setToken).not.toHaveBeenCalled()
  })
})

describe('password visibility', () => {
  it('toggles the password field with the eye button', async () => {
    render(<Login setToken={vi.fn()} />)
    const input = screen.getByPlaceholderText('Enter your password')
    expect(input).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(input).toHaveAttribute('type', 'text')
    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(input).toHaveAttribute('type', 'password')
  })
})
