import React, { useState } from 'react'
import { chartBars, shortDate, formatMoney } from '../lib/chart'
import { currency } from '../config'

// Plain SVG bar chart, no chart library. Hover (or focus) a bar for its numbers.
const DailyChart = ({ daily, metric, title }) => {
  const [hover, setHover] = useState(null)
  const chart = chartBars(daily, metric)
  const fmt = (v) => (metric === 'revenue' ? `${currency}${formatMoney(v)}` : String(Math.round(v)))
  const labelEvery = Math.ceil(daily.length / 8)
  const active = hover != null ? chart.bars[hover] : null

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${chart.width} ${chart.height}`} className="h-auto w-full" role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
        {chart.ticks.map((t) => (
          <g key={t.y}>
            <line x1={chart.left} x2={chart.width - chart.right} y1={t.y} y2={t.y} style={{ stroke: 'rgb(var(--c-line))' }} strokeWidth="1" />
            <text x={chart.left - 6} y={t.y + 4} textAnchor="end" fontSize="11" style={{ fill: 'rgb(var(--c-muted))' }}>
              {metric === 'revenue' ? formatMoney(t.value) : Math.round(t.value)}
            </text>
          </g>
        ))}
        {chart.bars.map((b, i) => (
          <g key={b.date} tabIndex={0} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}>
            <title>{`${shortDate(b.date)}: ${fmt(b.value)}`}</title>
            <rect x={b.slotX} y={chart.top} width={chart.slot} height={chart.innerH} fill="transparent" />
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="3" style={{ fill: 'rgb(var(--c-primary))' }} opacity={hover == null || hover === i ? 1 : 0.4} />
            {i % labelEvery === 0 && (
              <text x={b.x + b.w / 2} y={chart.height - 8} textAnchor="middle" fontSize="11" style={{ fill: 'rgb(var(--c-muted))' }}>{shortDate(b.date)}</text>
            )}
          </g>
        ))}
      </svg>
      {active && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-card"
          style={{ left: `${Math.min(88, Math.max(12, ((active.slotX + chart.slot / 2) / chart.width) * 100))}%` }}
        >
          <p className="font-semibold">{shortDate(active.date)}</p>
          <p className="text-muted">{currency}{formatMoney(active.revenue)} · {active.orders} order{active.orders === 1 ? '' : 's'}</p>
        </div>
      )}
    </div>
  )
}

export default DailyChart
