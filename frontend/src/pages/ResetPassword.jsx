import React, { useState } from 'react'
import axios from 'axios'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { backendUrl } from '../config'
import PasswordInput from '../components/PasswordInput'
import { friendlyError } from '../lib/errors'

const ResetPassword = () => {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const mismatch = confirm.length > 0 && password !== confirm

  const onSubmit = async (event) => {
    event.preventDefault()
    if (password !== confirm) return
    setSubmitting(true)
    try {
      await axios.post(`${backendUrl}/api/user/reset-password`, { token, password })
      toast.success('Password updated, please log in')
      navigate('/login')
    } catch (error) {
      toast.error(friendlyError(error))
    } finally {
      setSubmitting(false)
    }
  }

  if (!token) {
    return (
      <div className='w-[90%] sm:max-w-96 m-auto mt-24 text-center text-sm'>
        <p className='mb-4'>This reset link is incomplete.</p>
        <Link to='/forgot-password' className='underline'>Request a new link</Link>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className='flex flex-col items-center w-[90%] sm:max-w-96 m-auto mt-14 gap-4' aria-label='Reset password'>
      <div className='inline-flex items-center gap-2 mb-2 mt-10'>
        <h1 className='prata-regular text-3xl'>New Password</h1>
        <hr className='border-none h-[1.5px] w-8 bg-ink' />
      </div>
      <PasswordInput id='new-password' value={password} onChange={(e) => setPassword(e.target.value)} label='New password' autoComplete='new-password' />
      <PasswordInput id='confirm-password' value={confirm} onChange={(e) => setConfirm(e.target.value)} label='Confirm password' autoComplete='new-password' />
      <p className='w-full text-xs text-muted -mt-2'>At least 8 characters.</p>
      {mismatch && <p role='alert' className='w-full text-xs text-danger -mt-2'>The passwords do not match.</p>}
      <button className='btn mt-2' disabled={submitting || mismatch || password.length < 8}>{submitting ? 'Saving…' : 'Update password'}</button>
      <Link to='/login' className='text-sm text-muted hover:text-ink'>Back to login</Link>
    </form>
  )
}

export default ResetPassword
