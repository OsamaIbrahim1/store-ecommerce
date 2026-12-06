import React, { useContext } from 'react'
import { Link } from 'react-router-dom'
import { ShopContext } from '../context/ShopContext'
import { WishlistContext } from '../context/WishlistContext'
import Stars from './Stars'
import { HeartIcon } from './Icons'

// Pass the whole product: { _id, name, price, image, rating, reviewCount, stock, bestseller }
const ProductItems = ({ product }) => {
    const { currency } = useContext(ShopContext)
    const { has, toggle } = useContext(WishlistContext)
    const { _id: id, name, price, image, rating = 0, reviewCount = 0, stock, bestseller } = product
    const soldOut = stock === 0
    const saved = has(id)

    return (
        <div className='group relative'>
            <Link className='block' to={`/product/${id}`} aria-label={`${name}, ${currency}${price}${soldOut ? ', out of stock' : ''}`}>
                <div className='overflow-hidden bg-soft aspect-square'>
                    <img loading='lazy' className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${soldOut ? 'opacity-50 grayscale' : ''}`} src={image?.[0]} alt='' />
                </div>
                <p className='pt-3 text-sm line-clamp-1'>{name}</p>
                <div className='flex items-center gap-2 pt-1'>
                    <p className='text-sm font-medium'>{currency}{price}</p>
                    {reviewCount > 0 && (
                        <span className='flex items-center gap-1 text-xs text-muted'><Stars value={rating} size={12} />({reviewCount})</span>
                    )}
                </div>
            </Link>

            <div className='absolute left-2 top-2 flex flex-col gap-1 pointer-events-none'>
                {soldOut && <span className='bg-danger text-white text-[10px] font-medium px-2 py-0.5 rounded-sm'>OUT OF STOCK</span>}
                {!soldOut && bestseller && <span className='bg-brand text-brand-fg text-[10px] font-medium px-2 py-0.5 rounded-sm'>BESTSELLER</span>}
            </div>

            <button type='button' onClick={() => toggle(id)} aria-pressed={saved}
                aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
                className={`absolute right-2 top-2 grid place-items-center h-8 w-8 rounded-full bg-bg/90 shadow-card transition hover:scale-110 ${saved ? 'text-danger' : 'text-ink'}`}>
                <HeartIcon filled={saved} width={18} height={18} />
            </button>
        </div>
    )
}

export default ProductItems
