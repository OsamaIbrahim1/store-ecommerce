import React, { useState } from 'react'
import { EyeIcon, EyeOffIcon } from './Icons'

// Password field with a show / hide button.
const PasswordInput = ({ value, onChange, label = 'Password', id = 'password', autoComplete = 'current-password', ...rest }) => {
    const [visible, setVisible] = useState(false)
    return (
        <div className='w-full'>
            <label htmlFor={id} className='sr-only'>{label}</label>
            <div className='relative'>
                <input id={id} name={id} type={visible ? 'text' : 'password'} value={value} onChange={onChange}
                    autoComplete={autoComplete} placeholder={label} className='field pr-11' required {...rest} />
                <button type='button' onClick={() => setVisible((v) => !v)} aria-pressed={visible}
                    aria-label={visible ? 'Hide password' : 'Show password'}
                    className='absolute inset-y-0 right-0 px-3 text-muted hover:text-ink'>
                    {visible ? <EyeOffIcon /> : <EyeIcon />}
                </button>
            </div>
        </div>
    )
}

export default PasswordInput
