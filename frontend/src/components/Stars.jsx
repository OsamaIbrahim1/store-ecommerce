import React from 'react'

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z'

// Read-only stars; supports halves through a clipped overlay.
const Stars = ({ value = 0, size = 14, className = '' }) => {
    const rating = Math.max(0, Math.min(5, Number(value) || 0))
    return (
        <span className={`inline-flex items-center gap-0.5 ${className}`} role='img' aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
            {[0, 1, 2, 3, 4].map((i) => {
                const fill = Math.max(0, Math.min(1, rating - i))
                return (
                    <svg key={i} width={size} height={size} viewBox='0 0 24 24' aria-hidden='true'>
                        <defs>
                            <clipPath id={`clip-${size}-${i}-${Math.round(fill * 100)}`}><rect x='0' y='0' width={24 * fill} height='24' /></clipPath>
                        </defs>
                        <path d={STAR} className='fill-line' />
                        <path d={STAR} className='fill-accent' clipPath={`url(#clip-${size}-${i}-${Math.round(fill * 100)})`} />
                    </svg>
                )
            })}
        </span>
    )
}

// Clickable 1-5 picker for the review form.
export const RatingInput = ({ value, onChange }) => (
    <div role='radiogroup' aria-label='Your rating' className='flex gap-1'>
        {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type='button' role='radio' aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
                onClick={() => onChange(n)} className='p-0.5'>
                <svg width='26' height='26' viewBox='0 0 24 24' aria-hidden='true'>
                    <path d={STAR} className={n <= value ? 'fill-accent' : 'fill-line'} />
                </svg>
            </button>
        ))}
    </div>
)

export default Stars
