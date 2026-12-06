import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import Pagination, { pageWindow } from './Pagination'

describe('pageWindow', () => {
  it('lists every page when there are few', () => expect(pageWindow(1, 3)).toEqual([1, 2, 3]))
  it('collapses the middle', () => {
    expect(pageWindow(5, 10)).toEqual([1, '…', 4, 5, 6, '…', 10])
    expect(pageWindow(1, 10)).toEqual([1, 2, 3, 4, '…', 10])
    expect(pageWindow(10, 10)).toEqual([1, '…', 7, 8, 9, 10])
  })
})

describe('Pagination', () => {
  it('renders nothing but the total for a single page', () => {
    render(<Pagination page={1} pages={1} total={3} onChange={() => {}} />)
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.getByText('3 total')).toBeInTheDocument()
  })

  it('moves with Next and page buttons, and disables Previous on the first page', async () => {
    const onChange = vi.fn()
    render(<Pagination page={1} pages={5} total={50} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onChange).toHaveBeenLastCalledWith(2)
    await userEvent.click(screen.getByRole('button', { name: 'Page 5' }))
    expect(onChange).toHaveBeenLastCalledWith(5)
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page')
  })

  it('does not call back for the current page', async () => {
    const onChange = vi.fn()
    render(<Pagination page={2} pages={3} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Page 2' }))
    expect(onChange).not.toHaveBeenCalled()
  })
})
