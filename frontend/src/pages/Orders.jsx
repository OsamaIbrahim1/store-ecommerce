import React, { useCallback, useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShopContext } from '../context/ShopContext'
import Title from '../components/Title'
import { EmptyState } from '../components/Skeletons'
import { toast } from 'react-toastify'
import axios from 'axios'
import { backendUrl } from '../config'
import { friendlyError } from '../lib/errors'

const STATUS_STYLE = {
    Cancelled: 'bg-danger/10 text-danger',
    Delivered: 'bg-success/10 text-success',
}

const Orders = () => {
    const { token, currency } = useContext(ShopContext)
    const [orders, setOrders] = useState(null)
    const [confirming, setConfirming] = useState('')
    const [busy, setBusy] = useState('')

    const loadOrderData = useCallback(async () => {
        if (!token) return setOrders([])
        try {
            const response = await axios.post(`${backendUrl}/api/order/userorders`, {}, { headers: { token } })
            setOrders(response.data.success ? response.data.orders : [])
        } catch (error) {
            toast.error(friendlyError(error))
            setOrders([])
        }
    }, [token])

    useEffect(() => { loadOrderData() }, [loadOrderData])

    const cancel = async (orderId) => {
        setBusy(orderId)
        try {
            await axios.post(`${backendUrl}/api/order/cancel`, { orderId }, { headers: { token } })
            toast.success('Order cancelled')
            setConfirming('')
            await loadOrderData()
        } catch (error) {
            toast.error(friendlyError(error))
            await loadOrderData()
        } finally {
            setBusy('')
        }
    }

    return (
        <div className='border-t pt-16'>
            <div className='flex items-center justify-between text-2xl'>
                <Title text1={'MY'} text2={'ORDERS'} />
                <button onClick={loadOrderData} className='btn-outline !py-1.5 text-sm'>Refresh status</button>
            </div>

            {orders === null ? (
                <div className='flex flex-col gap-4 mt-6' role='status' aria-label='Loading orders'>
                    {[0, 1].map((i) => <div key={i} className='skeleton h-28 w-full' />)}
                </div>
            ) : orders.length === 0 ? (
                <EmptyState title='No orders yet' text='When you place an order it will show up here.'>
                    <Link to='/collection' className='btn'>Start shopping</Link>
                </EmptyState>
            ) : (
                <div className='flex flex-col gap-6 mt-6'>
                    {orders.map((order) => (
                        <section key={order._id} className='border rounded-sm' aria-label={`Order of ${new Date(order.date).toDateString()}`}>
                            <header className='flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-soft text-sm'>
                                <div className='flex flex-wrap gap-x-6 gap-y-1 text-muted'>
                                    <span>{new Date(order.date).toDateString()}</span>
                                    <span>Payment: {order.paymentMethod}{order.payment ? ' (paid)' : ''}</span>
                                    <span className='text-ink font-medium'>Total {currency}{order.amount}</span>
                                </div>
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_STYLE[order.status] || 'bg-accent/10 text-accent'}`}>{order.status}</span>
                            </header>

                            <ul className='divide-y'>
                                {order.items.map((item, index) => (
                                    <li key={index} className='flex items-start gap-5 p-4 text-sm'>
                                        <img className={`w-16 sm:w-20 aspect-square object-cover ${order.status === 'Cancelled' ? 'opacity-50' : ''}`} src={item.image?.[0]} alt='' />
                                        <div>
                                            <p className='sm:text-base font-medium'>{item.name}</p>
                                            <div className='flex flex-wrap items-center gap-x-4 mt-1 text-muted'>
                                                <p>{currency}{item.price}</p><p>Quantity: {item.quantity}</p><p>Size: {item.size}</p>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>

                            {order.status === 'Order Placed' && (
                                <footer className='flex justify-end gap-3 px-4 py-3 border-t'>
                                    {confirming === order._id ? (
                                        <>
                                            <span className='self-center text-sm text-muted'>Cancel this order?</span>
                                            <button className='btn-outline' onClick={() => setConfirming('')}>Keep order</button>
                                            <button className='btn !py-2 !bg-danger' disabled={busy === order._id} onClick={() => cancel(order._id)}>{busy === order._id ? 'Cancelling…' : 'Yes, cancel'}</button>
                                        </>
                                    ) : (
                                        <button className='btn-outline' onClick={() => setConfirming(order._id)}>Cancel order</button>
                                    )}
                                </footer>
                            )}
                        </section>
                    ))}
                </div>
            )}
        </div>
    )
}

export default Orders
