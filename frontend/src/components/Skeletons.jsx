import React from 'react'

export const ProductCardSkeleton = () => (
    <div aria-hidden='true'>
        <div className='skeleton aspect-square w-full' />
        <div className='skeleton h-3 w-3/4 mt-3' />
        <div className='skeleton h-3 w-1/3 mt-2' />
    </div>
)

export const ProductGridSkeleton = ({ count = 8, className = 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 gap-y-8' }) => (
    <div className={className} role='status' aria-label='Loading products'>
        {Array.from({ length: count }, (_, i) => <ProductCardSkeleton key={i} />)}
    </div>
)

export const EmptyState = ({ title, text, children }) => (
    <div className='text-center py-16 px-4'>
        <p className='text-lg font-medium'>{title}</p>
        {text && <p className='text-muted mt-2 text-sm'>{text}</p>}
        {children && <div className='mt-6 flex justify-center gap-3'>{children}</div>}
    </div>
)
