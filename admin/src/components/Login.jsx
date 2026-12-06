import React, { useState } from 'react'
import { toast } from 'react-toastify'
import axios from 'axios'
import { backendUrl } from '../config'
import Icon from './Icon'

const Login = ({ setToken }) => {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [show, setShow] = useState(false)
    const [busy, setBusy] = useState(false)

    const onSubmitHandler = async (e) => {
        e.preventDefault()
        setBusy(true)
        try {
            const response = await axios.post(`${backendUrl}/api/user/admin`, { email, password })
            if (response.data.success) {
                setToken(response.data.token)
            } else {
                toast.error(response.data.message)
            }
        } catch (error) {
            toast.error(error.message)
        } finally {
            setBusy(false)
        }
    }

    return (
        <div className='flex min-h-screen items-center justify-center bg-bg px-4'>
            <div className='card w-full max-w-sm p-8'>
                <h1 className='text-2xl font-semibold tracking-tight'>Admin Panel</h1>
                <p className='mb-6 mt-1 text-sm text-muted'>Sign in to manage the store</p>
                <form onSubmit={onSubmitHandler} className='space-y-4'>
                    <div>
                        <label htmlFor='admin-email' className='label'>Email address</label>
                        <input id='admin-email' className='input' onChange={(e) => setEmail(e.target.value)} value={email} type='email' placeholder='your@email.com' autoComplete='username' required />
                    </div>
                    <div>
                        <label htmlFor='admin-password' className='label'>Password</label>
                        <div className='relative'>
                            <input id='admin-password' className='input pr-11' onChange={(e) => setPassword(e.target.value)} value={password} type={show ? 'text' : 'password'} placeholder='Enter your password' autoComplete='current-password' required />
                            <button type='button' onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className='btn-icon absolute right-1 top-1/2 -translate-y-1/2'>
                                <Icon name={show ? 'eyeOff' : 'eye'} />
                            </button>
                        </div>
                    </div>
                    <button className='btn-primary w-full' type='submit' disabled={busy}>Login</button>
                </form>
            </div>
        </div>
    )
}

export default Login
