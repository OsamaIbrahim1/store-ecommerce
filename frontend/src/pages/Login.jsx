import React, { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import { ShopContext } from '../context/ShopContext'
import { toast } from 'react-toastify'
import { backendUrl } from '../config'
import PasswordInput from '../components/PasswordInput'
import { formatCountdown, friendlyError, parseLockout } from '../lib/errors'

const Login = () => {

  const [currentState, setCurrentState] = useState('Login')
  const { token, setToken, navigate } = useContext(ShopContext)
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [lock, setLock] = useState(null) // { locked, seconds, message }
  const [submitting, setSubmitting] = useState(false)

  // countdown while the account is locked
  useEffect(() => {
    if (!lock || lock.seconds <= 0) return undefined
    const timer = setInterval(() => {
      setLock((current) => (current && current.seconds > 1 ? { ...current, seconds: current.seconds - 1 } : null))
    }, 1000)
    return () => clearInterval(timer)
  }, [lock])

  const onSubmitHandler = async (event) => {
    event.preventDefault()
    if (lock) return
    setSubmitting(true)
    try {
      const path = currentState === 'Sign Up' ? 'register' : 'login'
      const body = currentState === 'Sign Up' ? { name, email, password } : { email, password }
      const response = await axios.post(`${backendUrl}/api/user/${path}`, body)
      if (response.data.success) {
        setToken(response.data.token)
        localStorage.setItem('token', response.data.token)
      } else {
        toast.error(response.data.message)
      }
    } catch (error) {
      const lockout = parseLockout(error)
      if (lockout) setLock(lockout)
      else toast.error(friendlyError(error))
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    if (token) {
      navigate('/')
    }
  }, [token])

  return (
    <form onSubmit={onSubmitHandler} className='flex flex-col items-center w-[90%] sm:max-w-96 m-auto mt-14 gap-4' aria-label={currentState}>
      <div className='inline-flex items-center gap-2 mb-2 mt-10'>
        <h1 className='prata-regular text-3xl'>{currentState}</h1>
        <hr className='border-none h-[1.5px] w-8 bg-ink' />
      </div>

      {lock && (
        <div role='alert' className='w-full border border-danger/40 bg-danger/10 text-danger text-sm px-3 py-2 rounded-sm'>
          <p className='font-medium'>{lock.locked ? 'Account temporarily locked' : 'Too many attempts'}</p>
          <p>{lock.message}</p>
          <p>Try again in <span className='tabular-nums font-medium'>{formatCountdown(lock.seconds)}</span></p>
        </div>
      )}

      {currentState === 'Login' ? null : (
        <>
          <label htmlFor='name' className='sr-only'>Name</label>
          <input id='name' onChange={(e) => setName(e.target.value)} value={name} type='text' autoComplete='name' className='field' placeholder='Name' required />
        </>
      )}
      <label htmlFor='email' className='sr-only'>Email</label>
      <input id='email' onChange={(e) => setEmail(e.target.value)} value={email} type='email' autoComplete='email' className='field' placeholder='Email' required />
      <PasswordInput id='password' value={password} onChange={(e) => setPassword(e.target.value)} label='Password'
        autoComplete={currentState === 'Login' ? 'current-password' : 'new-password'} />
      <div className='w-full flex justify-between text-sm mt-[-8px] text-muted'>
        <Link to='/forgot-password' className='hover:text-ink'>Forgot Your Password?</Link>
        {currentState === 'Login'
          ? <button type='button' onClick={() => setCurrentState('Sign Up')} className='hover:text-ink'>Create Account</button>
          : <button type='button' onClick={() => setCurrentState('Login')} className='hover:text-ink'>Login Here</button>}
      </div>
      <button className='btn mt-4' disabled={!!lock || submitting}>{submitting ? 'Please wait…' : currentState === 'Login' ? 'Sign In' : 'Sign Up'}</button>
    </form>
  )
}

export default Login
