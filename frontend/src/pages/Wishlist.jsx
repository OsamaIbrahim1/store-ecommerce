import React, { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { ShopContext } from '../context/ShopContext'
import { WishlistContext } from '../context/WishlistContext'
import { backendUrl } from '../config'
import Title from '../components/Title'
import ProductItems from '../components/ProductItems'
import { EmptyState, ProductGridSkeleton } from '../components/Skeletons'

const Wishlist = () => {
    const { token } = useContext(ShopContext)
    const { ids } = useContext(WishlistContext)
    const [products, setProducts] = useState(null)

    useEffect(() => {
        if (!token) return setProducts([])
        let cancelled = false
        axios.get(`${backendUrl}/api/wishlist`, { headers: { token } })
            .then(({ data }) => !cancelled && setProducts(data.products || []))
            .catch(() => !cancelled && setProducts([]))
        return () => { cancelled = true }
    }, [token])

    // a heart removed on this page disappears from the list at once
    const visible = (products || []).filter((p) => ids.has(p._id))

    return (
        <div className='border-t pt-14'>
            <div className='text-2xl mb-6'><Title text1={'MY'} text2={'WISHLIST'} /></div>
            {!token ? (
                <EmptyState title='Log in to see your wishlist' text='Save products with the heart and find them here.'>
                    <Link to='/login' className='btn'>Log in</Link>
                </EmptyState>
            ) : products === null ? (
                <ProductGridSkeleton count={4} />
            ) : visible.length === 0 ? (
                <EmptyState title='Your wishlist is empty' text='Tap the heart on any product to save it for later.'>
                    <Link to='/collection' className='btn'>Browse the collection</Link>
                </EmptyState>
            ) : (
                <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 gap-y-8'>
                    {visible.map((p) => <ProductItems key={p._id} product={p} />)}
                </div>
            )}
        </div>
    )
}

export default Wishlist
