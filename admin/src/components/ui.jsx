import React, { useEffect } from 'react'
import Icon from './Icon'

const TONES = {
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-danger/15 text-danger',
  info: 'bg-info/15 text-info',
  neutral: 'bg-subtle text-muted',
}

export const Badge = ({ tone = 'neutral', children }) => <span className={`badge ${TONES[tone]}`}>{children}</span>

export const STATUS_TONE = {
  'Order Placed': 'info',
  Packing: 'warning',
  Shipping: 'warning',
  'Out for delivery': 'info',
  Delivered: 'success',
  Cancelled: 'danger',
}
export const StatusBadge = ({ status }) => <Badge tone={STATUS_TONE[status] || 'neutral'}>{status}</Badge>

export const StockBadge = ({ stock, threshold = 5 }) =>
  stock === 0 ? <Badge tone="danger">Sold out</Badge>
    : stock <= threshold ? <Badge tone="warning">{stock} left</Badge>
    : <Badge tone="success">{stock} in stock</Badge>

export const Skeleton = ({ className = 'h-4 w-full' }) => <div className={`skeleton ${className}`} aria-hidden="true" />

export const EmptyState = ({ title, hint, children }) => (
  <div className="flex flex-col items-center justify-center gap-1 px-6 py-14 text-center">
    <p className="text-base font-semibold text-fg">{title}</p>
    {hint && <p className="max-w-sm text-sm text-muted">{hint}</p>}
    {children && <div className="mt-3">{children}</div>}
  </div>
)

export const ErrorState = ({ message, onRetry }) => (
  <div role="alert" className="card flex flex-col items-center gap-3 p-8 text-center">
    <span className="text-danger"><Icon name="warning" className="h-8 w-8" /></span>
    <p className="text-sm text-muted">{message || 'Something went wrong'}</p>
    {onRetry && <button type="button" className="btn-outline" onClick={onRetry}>Try again</button>}
  </div>
)

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
    </div>
    {actions}
  </div>
)

export const Modal = ({ title, onClose, children, wide = false }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:p-8" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`card w-full ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
