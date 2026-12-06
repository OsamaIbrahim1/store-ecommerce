import React, { useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { backendUrl } from '../config'
import { friendlyError } from '../lib/errors'

const ForgotPassword = () => {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  const onSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    try {
      await axios.post(`${backendUrl}/api/user/forgot-password`, { email })
      setSent(true)
    } catch (error) {
      toast.error(friendlyError(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className='flex flex-col items-center w-[90%] sm:max-w-96 m-auto mt-14 gap-4' aria-label='Forgot password'>
      <div className='inline-flex items-center gap-2 mb-2 mt-10'>
        <h1 className='prata-regular text-3xl'>Forgot Password</h1>
        <hr className='border-none h-[1.5px] w-8 bg-ink' />
      </div>

      {sent ? (
        <div role='status' className='w-full border border-line bg-surface text-sm px-3 py-3 rounded-sm'>
          <p className='font-medium'>Check your inbox</p>
          <p className='text-muted'>If <span className='text-ink'>{email}</span> has an account, we sent a link to choose a new password. It is valid for 30 minutes.</p>
        </div>
      ) : (
        <>
          <p className='text-sm text-muted w-full'>Enter the e-mail you registered with and we will send you a link to reset your password.</p>
          <label htmlFor='email' className='sr-only'>Email</label>
          <input id='email' type='email' value={email} onChange={(e) => setEmail(e.target.value)} autoComplete='email' className='field' placeholder='Email' required />
          <button className='btn mt-2' disabled={submitting}>{submitting ? 'Sending…' : 'Send reset link'}</button>
        </>
      )}
      <Link to='/login' className='text-sm text-muted hover:text-ink'>Back to login</Link>
    </form>
  )
}

export default ForgotPassword
