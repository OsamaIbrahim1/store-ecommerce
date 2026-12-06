// Pure helpers behind the dashboard charts (kept free of React so they are easy to test).

// Rounds a maximum up to a "nice" axis value: 130 -> 200, 450 -> 500, 3 -> 4.
export function niceMax(value) {
  if (!(value > 0)) return 1
  const base = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 4, 5, 10].find((s) => value / base <= s + 1e-9)
  return step * base
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// "2026-11-05" -> "5 Nov". Parsed by hand: new Date("2026-11-05") would shift the day with the time zone.
export function shortDate(iso) {
  const [, month, day] = String(iso).split('-').map(Number)
  if (!month || !day) return String(iso)
  return `${day} ${MONTHS[month - 1]}`
}

export const formatMoney = (value) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(Number(value) || 0)

// Geometry for a bar chart of the zero-filled daily series.
export function chartBars(daily, metric, { width = 720, height = 240, left = 48, right = 8, top = 12, bottom = 28 } = {}) {
  const integer = metric === 'orders'
  let max = niceMax(Math.max(0, ...daily.map((d) => Number(d[metric]) || 0)))
  if (integer) max = Math.max(4, Math.ceil(max / 4) * 4) // whole-number ticks only
  const innerW = width - left - right
  const innerH = height - top - bottom
  const slot = daily.length ? innerW / daily.length : innerW
  const barW = Math.max(2, Math.min(24, slot * 0.7))

  const bars = daily.map((d, i) => {
    const value = Number(d[metric]) || 0
    const h = value > 0 ? Math.max(2, (value / max) * innerH) : 0
    return { date: d.date, value, orders: d.orders, revenue: d.revenue, slotX: left + i * slot, x: left + i * slot + (slot - barW) / 2, y: top + innerH - h, w: barW, h }
  })
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({ value: t * max, y: top + innerH - t * innerH }))
  return { max, ticks, bars, slot, innerH, width, height, left, right, top, bottom }
}
