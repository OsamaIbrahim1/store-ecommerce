import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect } from 'vitest'
import PasswordInput from './PasswordInput'

describe('PasswordInput', () => {
  it('hides the password until the eye button is pressed', async () => {
    render(<PasswordInput value='secret123' onChange={() => {}} />)
    const input = screen.getByLabelText('Password', { exact: true })
    expect(input).toHaveAttribute('type', 'password')

    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(input).toHaveAttribute('type', 'text')

    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(input).toHaveAttribute('type', 'password')
  })
})
