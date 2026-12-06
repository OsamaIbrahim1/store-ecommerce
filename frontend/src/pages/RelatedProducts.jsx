import React, { useEffect, useState } from 'react'
import axios from 'axios'
import Title from '../components/Title'
import ProductItems from '../components/ProductItems'
import { ProductGridSkeleton } from '../components/Skeletons'
import { backendUrl } from '../config'

const GRID = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 gap-y-6'

const RelatedProducts = ({ productId }) => {
    const [related, setRelated] = useState(null)

    useEffect(() => {
        let cancelled = false
        setRelated(null)
        axios.get(`${backendUrl}/api/product/related`, { params: { productId, limit: 5 } })
            .then(({ data }) => !cancelled && setRelated(data.products || []))
            .catch(() => !cancelled && setRelated([]))
        return () => { cancelled = true }
    }, [productId])

    if (related && related.length === 0) return null
    return (
        <section className='my-24'>
            <div className='text-center text-3xl py-2'>
                <Title text1={'RELATED'} text2={'PRODUCTS'} />
            </div>
            {related === null ? <ProductGridSkeleton count={5} className={GRID} /> : (
                <div className={GRID}>{related.map((item) => <ProductItems key={item._id} product={item} />)}</div>
            )}
        </section>
    )
}

export default RelatedProducts
