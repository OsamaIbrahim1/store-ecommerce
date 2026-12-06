import React, { useCallback, useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { ShopContext } from '../context/ShopContext'
import { backendUrl } from '../config'
import { friendlyError } from '../lib/errors'
import Stars, { RatingInput } from './Stars'
import Pagination from './Pagination'
import { Link } from 'react-router-dom'

const Reviews = ({ productId, onChanged }) => {
    const { token } = useContext(ShopContext)
    const [data, setData] = useState({ reviews: [], total: 0, page: 1, pages: 1 })
    const [page, setPage] = useState(1)
    const [loading, setLoading] = useState(true)
    const [eligibility, setEligibility] = useState(null)
    const [rating, setRating] = useState(0)
    const [comment, setComment] = useState('')
    const [saving, setSaving] = useState(false)

    const load = useCallback(async () => {
        try {
            const { data: res } = await axios.get(`${backendUrl}/api/review`, { params: { productId, page, size: 5 } })
            setData(res)
        } catch (error) {
            toast.error(friendlyError(error))
        } finally {
            setLoading(false)
        }
    }, [productId, page])

    const loadEligibility = useCallback(async () => {
        if (!token) return setEligibility(null)
        try {
            const { data: res } = await axios.get(`${backendUrl}/api/review/eligibility`, { params: { productId }, headers: { token } })
            setEligibility(res)
            setRating(res.review?.rating || 0)
            setComment(res.review?.comment || '')
        } catch {
            setEligibility({ canReview: false, review: null })
        }
    }, [productId, token])

    useEffect(() => { load() }, [load])
    useEffect(() => { loadEligibility() }, [loadEligibility])

    const submit = async (event) => {
        event.preventDefault()
        if (!rating) return toast.error('Choose a rating from 1 to 5 stars')
        setSaving(true)
        try {
            await axios.post(`${backendUrl}/api/review`, { productId, rating, comment }, { headers: { token } })
            toast.success('Review saved')
            await Promise.all([load(), loadEligibility()])
            onChanged?.()
        } catch (error) {
            toast.error(friendlyError(error))
        } finally {
            setSaving(false)
        }
    }

    const remove = async () => {
        try {
            await axios.delete(`${backendUrl}/api/review/${productId}`, { headers: { token } })
            toast.success('Review deleted')
            setRating(0); setComment('')
            await Promise.all([load(), loadEligibility()])
            onChanged?.()
        } catch (error) {
            toast.error(friendlyError(error))
        }
    }

    return (
        <div className='flex flex-col gap-6'>
            {/* write a review */}
            {!token ? (
                <p className='text-sm text-muted'><Link to='/login' className='underline text-ink'>Log in</Link> to review products you bought.</p>
            ) : eligibility && !eligibility.canReview ? (
                <p className='text-sm text-muted bg-soft px-4 py-3 rounded-sm'>You can review after your order is delivered.</p>
            ) : eligibility ? (
                <form onSubmit={submit} className='flex flex-col gap-3 border rounded-sm p-4'>
                    <p className='font-medium text-sm'>{eligibility.review ? 'Edit your review' : 'Write a review'}</p>
                    <RatingInput value={rating} onChange={setRating} />
                    <label htmlFor='review-comment' className='sr-only'>Your review</label>
                    <textarea id='review-comment' value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} rows={3}
                        placeholder='Share what you liked (optional)' className='field' />
                    <div className='flex gap-3'>
                        <button className='btn !py-2' disabled={saving}>{saving ? 'Saving…' : 'Submit review'}</button>
                        {eligibility.review && <button type='button' onClick={remove} className='btn-outline'>Delete</button>}
                    </div>
                </form>
            ) : null}

            {/* list */}
            {loading ? (
                <div className='flex flex-col gap-3' role='status' aria-label='Loading reviews'>
                    {[0, 1].map((i) => <div key={i} className='skeleton h-16 w-full' />)}
                </div>
            ) : data.reviews.length === 0 ? (
                <p className='text-sm text-muted'>No reviews yet.</p>
            ) : (
                <ul className='flex flex-col divide-y'>
                    {data.reviews.map((r) => (
                        <li key={r._id} className='py-4'>
                            <div className='flex items-center gap-3'>
                                <Stars value={r.rating} />
                                <span className='text-sm font-medium'>{r.userName}</span>
                                <span className='text-xs text-muted'>{new Date(r.createdAt).toLocaleDateString()}</span>
                            </div>
                            {r.comment && <p className='mt-2 text-sm text-muted'>{r.comment}</p>}
                        </li>
                    ))}
                </ul>
            )}
            <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </div>
    )
}

export default Reviews
