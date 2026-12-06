import { describe, it, expect } from 'vitest'
import { chartBars, formatMoney, niceMax, shortDate } from './chart'

describe('niceMax', () => {
  it('rounds up to a readable axis maximum', () => {
    expect(niceMax(0)).toBe(1)
    expect(niceMax(3)).toBe(4)
    expect(niceMax(130)).toBe(200)
    expect(niceMax(450)).toBe(500)
    expect(niceMax(1000)).toBe(1000)
  })
})

describe('shortDate', () => {
  it('formats without time zone shifts', () => {
    expect(shortDate('2026-11-05')).toBe('5 Nov')
    expect(shortDate('2026-01-31')).toBe('31 Jan')
    expect(shortDate('weird')).toBe('weird')
  })
})

describe('formatMoney', () => {
  it('groups thousands and trims decimals', () => {
    expect(formatMoney(1234.5)).toBe('1,234.5')
    expect(formatMoney(undefined)).toBe('0')
  })
})

describe('chartBars', () => {
  const daily = [
    { date: '2026-11-01', orders: 0, revenue: 0 },
    { date: '2026-11-02', orders: 2, revenue: 100 },
    { date: '2026-11-03', orders: 4, revenue: 400 },
  ]

  it('keeps zero days as empty bars and scales the biggest to the full height', () => {
    const chart = chartBars(daily, 'revenue')
    expect(chart.bars).toHaveLength(3)
    expect(chart.bars[0].h).toBe(0)
    expect(chart.max).toBe(400)
    expect(chart.bars[2].h).toBeCloseTo(chart.innerH)
    expect(chart.bars[1].h).toBeCloseTo(chart.innerH / 4)
  })

  it('uses whole-number ticks for orders and never draws an empty chart', () => {
    const chart = chartBars(daily.map((d) => ({ ...d, orders: 0 })), 'orders')
    expect(chart.max).toBe(4)
    expect(chart.ticks.map((t) => t.value)).toEqual([0, 1, 2, 3, 4])
    expect(chartBars([], 'revenue').bars).toEqual([])
  })
})
