import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import CartTotal from './CartTotal'
import { ShopContext } from '../context/ShopContext'

const renderWith = (cartAmount) =>
  render(
    <ShopContext.Provider value={{ currency: '$', delivery_fee: 10, getCartAmount: () => cartAmount }}>
      <CartTotal />
    </ShopContext.Provider>
  )

describe('CartTotal', () => {
  it('adds the delivery fee to the subtotal', () => {
    renderWith(100)
    expect(screen.getByText('$100.00')).toBeInTheDocument()
    expect(screen.getByText('$ 110.00')).toBeInTheDocument()
  })

  it('shows a zero total for an empty cart (no delivery fee charged)', () => {
    renderWith(0)
    expect(screen.getByText('$ 0.00')).toBeInTheDocument()
  })
})
