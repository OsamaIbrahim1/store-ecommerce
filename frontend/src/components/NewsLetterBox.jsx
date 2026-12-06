import React, { useState } from 'react'
import { toast } from 'react-toastify'

const NewsLetterBox = () => {
    const [email, setEmail] = useState('')

    const onSubmitHandler = (event) => {
        event.preventDefault()
        toast.success('Thanks for subscribing!')
        setEmail('')
    }

    return (
        <div className='text-center'>
            <p className='text-2xl font-medium'>Subscribe now & get 20% off</p>
            <p className='text-muted mt-3'>Be the first to hear about new arrivals and offers.</p>
            <form onSubmit={onSubmitHandler} className='w-full sm:w-1/2 flex items-center gap-3 mx-auto my-6 border pl-3 rounded-sm'>
                <label htmlFor='newsletter' className='sr-only'>Email address</label>
                <input id='newsletter' value={email} onChange={(e) => setEmail(e.target.value)} className='w-full sm:flex-1 outline-none' type='email' placeholder='Enter Your Email' required />
                <button type='submit' className='bg-brand text-brand-fg text-xs px-10 py-4'>SUBSCRIBE</button>
            </form>
        </div>
    )
}

export default NewsLetterBox
