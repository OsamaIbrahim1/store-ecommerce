import React, { useCallback, useContext, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import axios from 'axios'
import { ShopContext } from '../context/ShopContext'
import { WishlistContext } from '../context/WishlistContext'
import { backendUrl } from '../config'
import RelatedProducts from './RelatedProducts'
import Reviews from '../components/Reviews'
import Stars from '../components/Stars'
import { EmptyState } from '../components/Skeletons'
import { HeartIcon } from '../components/Icons'

const LOW_STOCK = 5

const Product = () => {
  const { productId } = useParams()
  const { currency, addToCart } = useContext(ShopContext)
  const { has, toggle } = useContext(WishlistContext)
  const [productData, setProductData] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | missing | error
  const [image, setImage] = useState('')
  const [size, setSize] = useState('')
  const [tab, setTab] = useState('description')

  const fetchProduct = useCallback(async (keepImage = false) => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/product/single`, { params: { productId } })
      setProductData(data.product)
      if (!keepImage) setImage(data.product.image[0])
      setStatus('ready')
    } catch (error) {
      setStatus(error.response?.status === 404 ? 'missing' : 'error')
    }
  }, [productId])

  useEffect(() => {
    setStatus('loading'); setSize(''); setTab('description')
    window.scrollTo?.(0, 0)
    fetchProduct()
  }, [fetchProduct])

  if (status === 'loading') {
    return (
      <div className='border-t pt-10 flex flex-col sm:flex-row gap-12' role='status' aria-label='Loading product'>
        <div className='skeleton flex-1 aspect-square' />
        <div className='flex-1 flex flex-col gap-4'>
          <div className='skeleton h-8 w-2/3' /><div className='skeleton h-4 w-1/3' /><div className='skeleton h-10 w-1/4' /><div className='skeleton h-20 w-full' />
        </div>
      </div>
    )
  }
  if (status !== 'ready') {
    return (
      <div className='border-t pt-10'>
        <EmptyState title={status === 'missing' ? 'This product does not exist' : 'Could not load this product'} text={status === 'missing' ? 'It may have been removed.' : 'Check your connection and try again.'}>
          {status === 'error' && <button className='btn-outline' onClick={() => { setStatus('loading'); fetchProduct() }}>Try again</button>}
          <Link to='/collection' className='btn'>Browse the collection</Link>
        </EmptyState>
      </div>
    )
  }

  const soldOut = productData.stock <= 0
  const lowStock = !soldOut && productData.stock <= LOW_STOCK
  const saved = has(productData._id)

  return (
    <div className='border-t pt-10'>
      <div className='flex gap-12 flex-col sm:flex-row'>
        {/* images */}
        <div className='flex-1 flex flex-col-reverse gap-3 sm:flex-row'>
          <div className='flex sm:flex-col overflow-x-auto sm:overflow-y-auto gap-2 sm:w-[18.7%] w-full'>
            {productData.image.map((item, index) => (
              <button key={index} type='button' onClick={() => setImage(item)} aria-label={`Show image ${index + 1}`}
                className={`w-[24%] sm:w-full flex-shrink-0 border-2 ${item === image ? 'border-ink' : 'border-transparent'}`}>
                <img src={item} className='w-full aspect-square object-cover' alt='' />
              </button>
            ))}
          </div>
          <div className='w-full sm:w-[80%] bg-soft'>
            <img className={`w-full h-auto ${soldOut ? 'opacity-60' : ''}`} src={image} alt={productData.name} />
          </div>
        </div>

        {/* info */}
        <div className='flex-1'>
          <h1 className='font-medium text-2xl'>{productData.name}</h1>
          <div className='flex items-center gap-2 mt-2 text-sm'>
            <Stars value={productData.rating} size={16} />
            <span className='text-muted'>{productData.reviewCount > 0 ? `${productData.rating.toFixed(1)} (${productData.reviewCount} review${productData.reviewCount === 1 ? '' : 's'})` : 'No reviews yet'}</span>
          </div>
          <p className='mt-5 text-3xl font-medium'>{currency}{productData.price}</p>

          <p className='mt-3 text-sm' aria-live='polite'>
            {soldOut ? <span className='text-danger font-medium'>Out of stock</span>
              : lowStock ? <span className='text-accent font-medium'>Only {productData.stock} left</span>
              : <span className='text-success font-medium'>In stock</span>}
          </p>

          <p className='mt-5 text-muted md:w-4/5'>{productData.description}</p>

          <div className='flex flex-col gap-4 my-8'>
            <p id='size-label'>Select Size</p>
            <div className='flex gap-2' role='radiogroup' aria-labelledby='size-label'>
              {productData.sizes.map((item) => (
                <button key={item} role='radio' aria-checked={item === size} onClick={() => setSize(item)} disabled={soldOut}
                  className={`border py-2 px-4 bg-soft disabled:opacity-40 ${item === size ? 'border-accent text-accent' : ''}`}>{item}</button>
              ))}
            </div>
          </div>

          <div className='flex gap-3'>
            <button onClick={() => addToCart(productData._id, size)} disabled={soldOut} className='btn'>{soldOut ? 'OUT OF STOCK' : 'ADD TO CART'}</button>
            <button type='button' onClick={() => toggle(productData._id)} aria-pressed={saved} aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              className={`btn-outline !px-3 ${saved ? 'text-danger' : ''}`}><HeartIcon filled={saved} /></button>
          </div>

          <hr className='mt-8 sm:w-4/5' />
          <div className='text-sm text-muted mt-5 flex flex-col gap-1'>
            <p>100% Original product.</p>
            <p>Cash on delivery is available on this product.</p>
            <p>Easy return and exchange policy within 7 days.</p>
          </div>
        </div>
      </div>

      {/* description / reviews */}
      <div className='mt-20'>
        <div className='flex' role='tablist'>
          <button role='tab' aria-selected={tab === 'description'} onClick={() => setTab('description')} className={`border px-5 py-3 text-sm font-bold ${tab === 'description' ? '' : 'text-muted bg-soft'}`}>Description</button>
          <button role='tab' aria-selected={tab === 'reviews'} onClick={() => setTab('reviews')} className={`border px-5 py-3 text-sm font-bold ${tab === 'reviews' ? '' : 'text-muted bg-soft'}`}>Reviews ({productData.reviewCount})</button>
        </div>
        <div className='border px-6 py-6 text-sm text-muted' role='tabpanel'>
          {tab === 'description' ? (
            <div className='flex flex-col gap-3'>
              <p>{productData.description}</p>
              <p>Category: {productData.category} · {productData.subCategory}. Available sizes: {productData.sizes.join(', ')}.</p>
            </div>
          ) : (
            <Reviews productId={productData._id} onChanged={() => fetchProduct(true)} />
          )}
        </div>
      </div>

      <RelatedProducts productId={productData._id} />
    </div>
  )
}

export default Product
