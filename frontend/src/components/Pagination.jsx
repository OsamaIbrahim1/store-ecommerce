import React from 'react'
import { pageWindow } from '../lib/filters'

const Pagination = ({ page, pages, onChange }) => {
    if (pages <= 1) return null
    return (
        <nav aria-label='Pagination' className='flex items-center justify-center gap-1 mt-10 text-sm'>
            <button className='btn-outline !px-3 !py-1.5' disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
            {pageWindow(page, pages).map((n, i) =>
                n === '…' ? (
                    <span key={`gap-${i}`} className='px-2 text-muted'>…</span>
                ) : (
                    <button key={n} onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined}
                        className={`h-9 min-w-9 px-2 rounded-sm border ${n === page ? 'bg-brand text-brand-fg border-brand' : 'hover:bg-soft'}`}>{n}</button>
                )
            )}
            <button className='btn-outline !px-3 !py-1.5' disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
        </nav>
    )
}

export default Pagination
