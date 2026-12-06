import React, { useContext, useEffect } from 'react'
import { ShopContext } from '../context/ShopContext'
import { useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import { friendlyError } from '../lib/errors'
import { backendUrl } from '../config'

const Verify = () => {

    const { navigate, token, setCartItems } = useContext(ShopContext)
    const [searchParams, setSearchParams] = useSearchParams()

    const success = searchParams.get('success')
    const orderId = searchParams.get('orderId')
    const sessionId = searchParams.get('session_id')

    const verifyPayment = async () => {
        try {
            if (!token) {
                return null
            }

            const response = await axios.post(`${backendUrl}/api/order/verifyStripe`, { orderId, success, sessionId }, { headers: { token } })
            if (response.data.success) {
                setCartItems({})
                navigate('/orders')
            } else {
                toast.error(response.data.message)
                navigate('/cart')
            }
        } catch (error) {
            console.log(error)
            toast.error(friendlyError(error))
            navigate('/cart')
        }
    }

    useEffect(() => {
        verifyPayment()
    }, [token])
    return (
        <div className='min-h-[60vh] flex items-center justify-center text-muted'>
            Confirming your payment...
        </div>
    )
}

export default Verify
