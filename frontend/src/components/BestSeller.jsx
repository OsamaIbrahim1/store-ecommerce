import React, { useContext } from 'react'
import { ShopContext } from '../context/ShopContext'
import Title from './Title'
import ProductItems from './ProductItems'
import { ProductGridSkeleton } from './Skeletons'

const GRID = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 gap-y-6'

const BestSeller = () => {
    const { products, productsLoading } = useContext(ShopContext)
    const best = products.filter((item) => item.bestseller).slice(0, 5)
    if (!productsLoading && best.length === 0) return null

    return (
        <section className='my-10'>
            <div className='text-center text-3xl py-8'>
                <Title text1={'BEST'} text2={'SELLERS'} />
                <p className='w-3/4 m-auto text-xs sm:text-sm md:text-base text-muted'>The pieces our customers keep coming back for.</p>
            </div>
            {productsLoading ? <ProductGridSkeleton count={5} className={GRID} /> : (
                <div className={GRID}>
                    {best.map((item) => <ProductItems key={item._id} product={item} />)}
                </div>
            )}
        </section>
    )
}

export default BestSeller
