import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { MemoryRouter } from 'react-router-dom'
import { useContext } from 'react'
import WishlistProvider, { WishlistContext } from './WishlistContext'
import { ShopContext } from './ShopContext'
import { toast } from 'react-toastify'

vi.mock('axios')
vi.mock('react-toastify', () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() } }))

const Probe = () => {
  const { has, count, toggle } = useContext(WishlistContext)
  return (
    <div>
      <span data-testid='count'>{count}</span>
      <span data-testid='saved'>{String(has('p1'))}</span>
      <button onClick={() => toggle('p1')}>toggle</button>
    </div>
  )
}

const renderWith = (token) =>
  render(
    <MemoryRouter>
      <ShopContext.Provider value={{ token }}>
        <WishlistProvider><Probe /></WishlistProvider>
      </ShopContext.Provider>
    </MemoryRouter>
  )

beforeEach(() => vi.clearAllMocks())

describe('WishlistContext', () => {
  it('loads the saved ids for a logged-in customer', async () => {
    axios.get.mockResolvedValue({ data: { success: true, ids: ['p1', 'p2'] } })
    renderWith('tok')
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('2'))
    expect(screen.getByTestId('saved')).toHaveTextContent('true')
    expect(axios.get).toHaveBeenCalledWith(expect.stringContaining('/api/wishlist/ids'), { headers: { token: 'tok' } })
  })

  it('removes a product optimistically and calls DELETE', async () => {
    axios.get.mockResolvedValue({ data: { ids: ['p1'] } })
    axios.delete.mockResolvedValue({ data: { success: true } })
    renderWith('tok')
    await waitFor(() => expect(screen.getByTestId('saved')).toHaveTextContent('true'))
    await userEvent.click(screen.getByText('toggle'))
    expect(screen.getByTestId('saved')).toHaveTextContent('false')
    expect(axios.delete).toHaveBeenCalledWith(expect.stringContaining('/api/wishlist/p1'), { headers: { token: 'tok' } })
  })

  it('puts the heart back when the server refuses', async () => {
    axios.get.mockResolvedValue({ data: { ids: [] } })
    axios.put.mockRejectedValue({ message: 'Product not found', response: { data: { message: 'Product not found' } } })
    renderWith('tok')
    await waitFor(() => expect(axios.get).toHaveBeenCalled())
    await userEvent.click(screen.getByText('toggle'))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Product not found'))
    expect(screen.getByTestId('saved')).toHaveTextContent('false')
  })

  it('asks a guest to log in instead of calling the API', async () => {
    renderWith('')
    await userEvent.click(screen.getByText('toggle'))
    expect(toast.info).toHaveBeenCalled()
    expect(axios.put).not.toHaveBeenCalled()
  })
})
