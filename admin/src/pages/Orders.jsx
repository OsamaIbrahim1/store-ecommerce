import React, { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { assets } from '../assets/assets'
import { axios, apiUrl, authHeaders } from '../lib/api'
import { currency, ORDER_STATUSES } from '../config'
import { formatMoney } from '../lib/chart'
import Pagination from '../components/Pagination'
import { Badge, EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge } from '../components/ui'

const SIZE = 10

const Orders = ({ token }) => {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let off = false
    setError('')
    axios
      .post(apiUrl('/api/order/list'), { page, size: SIZE, ...(status && { status }) }, authHeaders(token))
      .then(({ data: res }) => {
        if (off) return
        if (res.success) setData(res)
        else setError(res.message)
      })
      .catch((err) => !off && setError(err.message))
    return () => { off = true }
  }, [page, status, token, attempt])

  const changeStatus = async (order, next) => {
    if (next === 'Cancelled' && !window.confirm('Cancel this order? The stock goes back to the shop and this cannot be undone.')) return
    try {
      const { data: res } = await axios.post(apiUrl('/api/order/status'), { orderId: order._id, status: next }, authHeaders(token))
      if (res.success) {
        toast.success(res.message)
        setAttempt((n) => n + 1)
      } else toast.error(res.message)
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <>
      <PageHeader title="Orders" subtitle={data ? `${data.total} orders` : ' '}
        actions={<select className="input w-auto" aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All statuses</option>{ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>} />

      {error ? <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} /> : !data ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="card p-5"><Skeleton className="h-24 w-full" /></div>)}</div>
      ) : data.orders.length === 0 ? (
        <div className="card"><EmptyState title="No orders" hint={status ? 'No order has this status.' : 'Orders will show up here as customers buy.'} /></div>
      ) : (
        <div className="space-y-3">
          {data.orders.map((order) => (
            <article key={order._id} className="card grid gap-4 p-5 md:grid-cols-[auto_2fr_1.2fr_auto] md:items-start">
              <img className="h-10 w-10" src={assets.parcel_icon} alt="" />
              <div className="text-sm">
                {order.items.map((item, i) => <p key={i} className="py-0.5">{item.name} × {item.quantity} <span className="text-muted">({item.size})</span></p>)}
                <p className="mt-3 font-medium">{order.address.firstName} {order.address.lastName}</p>
                <p className="text-muted">{order.address.street}, {order.address.city}, {order.address.state}, {order.address.country}, {order.address.zipcode}</p>
                <p className="text-muted">{order.address.phone}</p>
              </div>
              <div className="space-y-1 text-sm">
                <p className="text-muted">{new Date(order.date).toLocaleString()}</p>
                <p>{order.paymentMethod} · <Badge tone={order.payment ? 'success' : 'warning'}>{order.payment ? 'Paid' : 'Pending'}</Badge></p>
                <p>{order.items.length} item{order.items.length === 1 ? '' : 's'}</p>
                <p className="text-lg font-semibold">{currency}{formatMoney(order.amount)}</p>
              </div>
              <div className="flex flex-col items-start gap-2 md:items-end">
                <StatusBadge status={order.status} />
                <select className="input w-auto" aria-label={`Status of order ${order._id}`} value={order.status} disabled={order.status === 'Cancelled'} onChange={(e) => changeStatus(order, e.target.value)}>
                  {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </article>
          ))}
          <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
        </div>
      )}
    </>
  )
}

export default Orders
