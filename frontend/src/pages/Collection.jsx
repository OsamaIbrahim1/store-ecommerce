import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { backendUrl } from '../config'
import Title from '../components/Title'
import ProductItems from '../components/ProductItems'
import Pagination from '../components/Pagination'
import { EmptyState, ProductGridSkeleton } from '../components/Skeletons'
import { SearchIcon } from '../components/Icons'
import {
  CATEGORIES, SIZES, SORTS, SUB_CATEGORIES, activeFilterCount, emptyFilters, parseFilters, toApiQuery, toSearchParams,
} from '../lib/filters'

const toggle = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

const CheckGroup = ({ legend, options, selected, onToggle }) => (
  <fieldset className='border pl-5 py-4 mt-5'>
    <legend className='px-2 -ml-2 text-sm font-medium'>{legend}</legend>
    <div className='flex flex-col gap-2 text-sm font-light'>
      {options.map((option) => (
        <label key={option} className='flex gap-2 items-center cursor-pointer'>
          <input type='checkbox' className='accent-[rgb(var(--accent))]' checked={selected.includes(option)} onChange={() => onToggle(option)} />
          {option}
        </label>
      ))}
    </div>
  </fieldset>
)

const Collection = () => {
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(params), [params])
  const [showFilter, setShowFilter] = useState(false)
  const [state, setState] = useState({ status: 'loading', products: [], total: 0, pages: 1 })
  const [reloadKey, setReloadKey] = useState(0)

  // text inputs keep a local copy and write to the URL after a short pause
  const [q, setQ] = useState(filters.q)
  const [prices, setPrices] = useState({ min: filters.minPrice, max: filters.maxPrice })
  const timers = useRef({})
  const filtersRef = useRef(filters)
  filtersRef.current = filters

  const update = useCallback((patch, { resetPage = true } = {}) => {
    const next = { ...filtersRef.current, ...patch, ...(resetPage && !('page' in patch) ? { page: 1 } : {}) }
    setParams(toSearchParams(next), { replace: 'q' in patch || 'minPrice' in patch || 'maxPrice' in patch })
  }, [setParams])

  // URL changed from outside (navbar search, back button): sync the inputs
  useEffect(() => { setQ(filters.q) }, [filters.q])
  useEffect(() => { setPrices({ min: filters.minPrice, max: filters.maxPrice }) }, [filters.minPrice, filters.maxPrice])

  const debounced = (patch) => {
    const key = Object.keys(patch)[0]
    clearTimeout(timers.current[key])
    timers.current[key] = setTimeout(() => update(patch), 400)
  }
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), [])

  const queryString = toApiQuery(filters)
  useEffect(() => {
    let cancelled = false
    setState((s) => ({ ...s, status: 'loading' }))
    axios.get(`${backendUrl}/api/product/search?${queryString}`)
      .then(({ data }) => {
        if (cancelled) return
        if (data.page > data.pages) return update({ page: data.pages }, { resetPage: false })
        setState({ status: 'ready', products: data.products, total: data.total, pages: data.pages })
      })
      .catch(() => !cancelled && setState({ status: 'error', products: [], total: 0, pages: 1 }))
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString, reloadKey])

  const goToPage = (page) => { update({ page }, { resetPage: false }); window.scrollTo?.({ top: 0, behavior: 'smooth' }) }
  const count = activeFilterCount(filters)

  return (
    <div className='flex flex-col sm:flex-row gap-1 sm:gap-10 pt-10 border-t'>
      {/* filters */}
      <aside className='sm:min-w-60 sm:max-w-60' aria-label='Filters'>
        <button type='button' onClick={() => setShowFilter(!showFilter)} aria-expanded={showFilter} aria-controls='filter-panel'
          className='my-2 text-xl flex items-center cursor-pointer gap-2 sm:cursor-default'>
          FILTERS{count > 0 && <span className='text-xs bg-accent text-white rounded-full px-2 py-0.5'>{count}</span>}
        </button>

        <div id='filter-panel' className={`${showFilter ? '' : 'hidden'} sm:block`}>
          {count > 0 && <button type='button' className='text-sm underline text-muted hover:text-ink' onClick={() => update({ ...emptyFilters, q: filters.q, sort: filters.sort })}>Clear all filters</button>}

          <CheckGroup legend='CATEGORIES' options={CATEGORIES} selected={filters.category} onToggle={(v) => update({ category: toggle(filters.category, v) })} />
          <CheckGroup legend='TYPE' options={SUB_CATEGORIES} selected={filters.subCategory} onToggle={(v) => update({ subCategory: toggle(filters.subCategory, v) })} />

          <fieldset className='border px-5 py-4 mt-5'>
            <legend className='px-2 -ml-2 text-sm font-medium'>SIZE</legend>
            <div className='flex flex-wrap gap-2'>
              {SIZES.map((s) => (
                <button key={s} type='button' aria-pressed={filters.sizes.includes(s)} onClick={() => update({ sizes: toggle(filters.sizes, s) })}
                  className={`h-9 min-w-9 px-2 border text-sm ${filters.sizes.includes(s) ? 'bg-brand text-brand-fg border-brand' : 'hover:bg-soft'}`}>{s}</button>
              ))}
            </div>
          </fieldset>

          <fieldset className='border px-5 py-4 mt-5'>
            <legend className='px-2 -ml-2 text-sm font-medium'>PRICE</legend>
            <div className='flex items-center gap-2'>
              <label className='sr-only' htmlFor='min-price'>Minimum price</label>
              <input id='min-price' inputMode='numeric' type='number' min='0' placeholder='Min' className='field !py-1.5 w-full' value={prices.min}
                onChange={(e) => { setPrices((p) => ({ ...p, min: e.target.value })); debounced({ minPrice: e.target.value }) }} />
              <span className='text-muted'>–</span>
              <label className='sr-only' htmlFor='max-price'>Maximum price</label>
              <input id='max-price' inputMode='numeric' type='number' min='0' placeholder='Max' className='field !py-1.5 w-full' value={prices.max}
                onChange={(e) => { setPrices((p) => ({ ...p, max: e.target.value })); debounced({ maxPrice: e.target.value }) }} />
            </div>
          </fieldset>

          <div className='border px-5 py-4 mt-5 flex flex-col gap-2 text-sm'>
            <label className='flex gap-2 items-center cursor-pointer'>
              <input type='checkbox' className='accent-[rgb(var(--accent))]' checked={filters.inStock} onChange={(e) => update({ inStock: e.target.checked })} />In stock only
            </label>
            <label className='flex gap-2 items-center cursor-pointer'>
              <input type='checkbox' className='accent-[rgb(var(--accent))]' checked={filters.bestseller} onChange={(e) => update({ bestseller: e.target.checked })} />Bestsellers only
            </label>
          </div>
        </div>
      </aside>

      {/* results */}
      <div className='flex-1'>
        <div className='flex flex-wrap gap-3 justify-between items-center text-base sm:text-2xl mb-4'>
          <Title text1={'ALL'} text2={'COLLECTIONS'} />
          <div className='flex items-center gap-3 text-sm'>
            <div className='flex items-center gap-2 border rounded-full px-3 py-1.5'>
              <SearchIcon width={14} height={14} />
              <label htmlFor='collection-search' className='sr-only'>Search products</label>
              <input id='collection-search' value={q} onChange={(e) => { setQ(e.target.value); debounced({ q: e.target.value.trim() }) }}
                placeholder='Search' className='outline-none w-28 sm:w-40' />
            </div>
            <label htmlFor='sort' className='sr-only'>Sort products</label>
            <select id='sort' value={filters.sort} onChange={(e) => update({ sort: e.target.value })} className='border px-2 py-1.5 rounded-sm'>
              {SORTS.map((s) => <option key={s.value} value={s.value}>Sort by: {s.label}</option>)}
            </select>
          </div>
        </div>

        <p className='text-sm text-muted mb-4' aria-live='polite'>{state.status === 'ready' ? `${state.total} product${state.total === 1 ? '' : 's'}` : ' '}</p>

        {state.status === 'loading' ? (
          <ProductGridSkeleton count={PAGE_PLACEHOLDER} />
        ) : state.status === 'error' ? (
          <EmptyState title='Could not load products' text='Check your connection and try again.'>
            <button className='btn' onClick={() => setReloadKey((k) => k + 1)}>Try again</button>
          </EmptyState>
        ) : state.products.length === 0 ? (
          <EmptyState title='No products match your filters' text='Try removing a filter or searching for something else.'>
            <button className='btn' onClick={() => setParams(new URLSearchParams())}>Clear filters</button>
          </EmptyState>
        ) : (
          <>
            <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 gap-y-8'>
              {state.products.map((item) => <ProductItems key={item._id} product={item} />)}
            </div>
            <Pagination page={filters.page} pages={state.pages} onChange={goToPage} />
          </>
        )}
      </div>
    </div>
  )
}

const PAGE_PLACEHOLDER = 8

export default Collection
