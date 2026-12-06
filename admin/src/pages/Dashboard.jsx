import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { axios, apiUrl, authHeaders, firstImage } from '../lib/api'
import { formatMoney } from '../lib/chart'
import { currency, ORDER_STATUSES } from '../config'
import DailyChart from '../components/DailyChart'
import { EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge, StockBadge } from '../components/ui'

const DAY_OPTIONS = [7, 14, 30]

const Kpi = ({ label, value, hint }) => (
  <div className="card p-5">
    <p className="text-sm text-muted">{label}</p>
    <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
    {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
  </div>
)

const Dashboard = ({ token }) => {
  const [days, setDays] = useState(14)
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let off = false
    setStats(null)
    setError('')
    axios
      .get(apiUrl('/api/order/admin/stats'), { params: { days }, ...authHeaders(token) })
      .then(({ data }) => {
        if (off) return
        if (data.success) setStats(data)
        else setError(data.message)
      })
      .catch((err) => !off && setError(err.message))
    return () => { off = true }
  }, [days, token, attempt])

  const header = (
    <PageHeader
      title="Dashboard"
      subtitle={`Last ${days} days`}
      actions={
        <div className="inline-flex rounded-lg border border-line bg-surface p-1" role="group" aria-label="Period">
          {DAY_OPTIONS.map((d) => (
            <button key={d} type="button" aria-pressed={d === days} onClick={() => setDays(d)}
              className={`rounded-md px-3 py-1 text-sm ${d === days ? 'bg-primary text-primary-fg' : 'text-muted hover:text-fg'}`}>
              {d} days
            </button>
          ))}
        </div>
      }
    />
  )

  if (error) return <>{header}<ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} /></>

  if (!stats) {
    return (
      <>
        {header}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="card p-5"><Skeleton className="h-4 w-24" /><Skeleton className="mt-3 h-8 w-32" /></div>)}</div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">{[0, 1].map((i) => <div key={i} className="card p-5"><Skeleton className="h-52 w-full" /></div>)}</div>
      </>
    )
  }

  const best = Math.max(1, ...stats.topProducts.map((p) => p.units))
  const statusTotal = Object.values(stats.byStatus || {}).reduce((a, b) => a + b, 0)

  return (
    <>
      {header}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Revenue" value={`${currency}${formatMoney(stats.periodRevenue)}`} hint={`last ${stats.days} days`} />
        <Kpi label="Orders" value={stats.periodOrders} hint={`last ${stats.days} days`} />
        <Kpi label="Products" value={stats.products} />
        <Kpi label="Customers" value={stats.customers} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">Daily revenue</h2>
          <DailyChart daily={stats.daily} metric="revenue" title={`Daily revenue for the last ${stats.days} days`} />
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">Daily orders</h2>
          <DailyChart daily={stats.daily} metric="orders" title={`Daily orders for the last ${stats.days} days`} />
        </section>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Top products</h2>
          {stats.topProducts.length === 0 ? <EmptyState title="Nothing sold yet" hint="Sales in this period will show up here." /> : stats.topProducts.map((p) => (
            <div key={p.productId} className="mb-4 last:mb-0">
              <div className="flex justify-between gap-2 text-sm">
                <span className="truncate">{p.name}</span>
                <span className="shrink-0 text-muted">{p.units} sold</span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-subtle" role="progressbar" aria-valuenow={p.units} aria-valuemin={0} aria-valuemax={best}>
                <div className="h-full rounded-full bg-primary" style={{ width: `${(p.units / best) * 100}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted">{currency}{formatMoney(p.revenue)}</p>
            </div>
          ))}
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Orders by status</h2>
          {statusTotal === 0 ? <EmptyState title="No orders" hint="Nothing was ordered in this period." /> : ORDER_STATUSES.filter((s) => stats.byStatus?.[s]).map((s) => (
            <div key={s} className="mb-3 last:mb-0">
              <div className="flex items-center justify-between text-sm"><StatusBadge status={s} /><span className="font-medium">{stats.byStatus[s]}</span></div>
              <div className="mt-1.5 h-1.5 rounded-full bg-subtle"><div className="h-full rounded-full bg-primary/70" style={{ width: `${(stats.byStatus[s] / statusTotal) * 100}%` }} /></div>
            </div>
          ))}
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Needs restocking</h2>
            <Link to="/list" className="text-sm text-primary hover:underline">All products</Link>
          </div>
          {stats.lowStock.length === 0 ? <EmptyState title="All stocked up" hint={`Every product has more than ${stats.lowStockThreshold} units.`} /> : stats.lowStock.map((p) => (
            <Link key={p._id} to={`/list?edit=${p._id}`} className="-mx-2 mb-1 flex items-center gap-3 rounded-lg p-2 hover:bg-subtle">
              {firstImage(p) && <img src={firstImage(p)} alt="" className="h-10 w-10 rounded-md object-cover" />}
              <span className="flex-1 truncate text-sm">{p.name}</span>
              <StockBadge stock={p.stock} threshold={stats.lowStockThreshold} />
            </Link>
          ))}
        </section>
      </div>
    </>
  )
}

export default Dashboard
