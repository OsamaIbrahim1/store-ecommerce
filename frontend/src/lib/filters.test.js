import { describe, it, expect } from 'vitest'
import { activeFilterCount, emptyFilters, pageWindow, parseFilters, toApiQuery, toSearchParams } from './filters'

const parse = (qs) => parseFilters(new URLSearchParams(qs))

describe('parseFilters', () => {
  it('returns defaults for an empty query', () => {
    expect(parse('')).toEqual(emptyFilters)
  })

  it('reads lists, prices, flags, sort and page', () => {
    const f = parse('category=Men,Women&subCategory=Topwear&sizes=M,L&minPrice=10&maxPrice=99&inStock=true&bestseller=true&sort=price_asc&page=3&q=tee')
    expect(f).toMatchObject({
      category: ['Men', 'Women'], subCategory: ['Topwear'], sizes: ['M', 'L'], minPrice: '10', maxPrice: '99',
      inStock: true, bestseller: true, sort: 'price_asc', page: 3, q: 'tee',
    })
  })

  it('ignores values the API would reject', () => {
    const f = parse('category=Robots,Kids&sizes=XS&minPrice=-5&maxPrice=abc&sort=hax&page=0')
    expect(f.category).toEqual(['Kids'])
    expect(f.sizes).toEqual([])
    expect(f.minPrice).toBe('')
    expect(f.maxPrice).toBe('')
    expect(f.sort).toBe('newest')
    expect(f.page).toBe(1)
  })
})

describe('toSearchParams / toApiQuery', () => {
  it('leaves defaults out of the URL', () => {
    expect(toSearchParams(emptyFilters).toString()).toBe('')
  })

  it('round trips through the URL', () => {
    const filters = { ...emptyFilters, category: ['Men'], sizes: ['M', 'XL'], sort: 'rating', page: 2, inStock: true }
    expect(parseFilters(toSearchParams(filters))).toEqual(filters)
  })

  it('adds the page size for the API', () => {
    const query = new URLSearchParams(toApiQuery({ ...emptyFilters, category: ['Kids'] }))
    expect(query.get('category')).toBe('Kids')
    expect(query.get('size')).toBe('12')
  })
})

describe('activeFilterCount', () => {
  it('counts groups, with the price range as one', () => {
    expect(activeFilterCount(emptyFilters)).toBe(0)
    expect(activeFilterCount({ ...emptyFilters, category: ['Men', 'Kids'], minPrice: '5', maxPrice: '9', inStock: true })).toBe(4)
  })
})

describe('pageWindow', () => {
  it('shows every page when there are few', () => {
    expect(pageWindow(2, 3)).toEqual([1, 2, 3])
  })
  it('collapses the middle', () => {
    expect(pageWindow(10, 20)).toEqual([1, '…', 9, 10, 11, '…', 20])
  })
})
