import React, { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { axios, apiUrl, authHeaders, firstImage } from '../lib/api'
import { currency, CATEGORIES } from '../config'
import { formatMoney } from '../lib/chart'
import Icon from '../components/Icon'
import Pagination from '../components/Pagination'
import ProductEditor from '../components/ProductEditor'
import { EmptyState, ErrorState, PageHeader, Skeleton, StockBadge } from '../components/ui'

const PAGE_SIZE = 10

const List = ({ token }) => {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [stockFilter, setStockFilter] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [params, setParams] = useSearchParams()

  const load = async () => {
    setError('')
    try {
      const { data } = await axios.get(apiUrl('/api/product/list'))
      if (data.success) setList(data.products)
      else setError(data.message)
    } catch (err) {
      setError(err.message)
    }
  }
  useEffect(() => { load() }, [])

  // /list?edit=<id> (from the low stock card) opens that product's editor
  const editId = params.get('edit')
  useEffect(() => {
    if (!editId || !list) return
    const found = list.find((p) => p._id === editId)
    if (found) setEditing(found)
    else toast.info('That product no longer exists')
    setParams({}, { replace: true })
  }, [editId, list, setParams])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (list || []).filter((p) =>
      (!q || p.name.toLowerCase().includes(q)) &&
      (!category || p.category === category) &&
      (!stockFilter || (stockFilter === 'out' ? p.stock === 0 : p.stock > 0 && p.stock <= 5)))
  }, [list, search, category, stockFilter])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const remove = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return
    try {
      const { data } = await axios.post(apiUrl('/api/product/remove'), { id: product._id }, authHeaders(token))
      if (data.success) {
        toast.success(data.message)
        setList((l) => l.filter((p) => p._id !== product._id))
      } else toast.error(data.message)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const onSaved = (product) => setList((l) => l.map((p) => (p._id === product._id ? product : p)))
  const resetPage = (setter) => (e) => { setter(e.target.value); setPage(1) }

  return (
    <>
      <PageHeader title="Products" subtitle={list ? `${list.length} products` : ' '} actions={<Link to="/add" className="btn-primary"><Icon name="add" className="h-4 w-4" />Add product</Link>} />

      <div className="card">
        <div className="flex flex-wrap gap-3 border-b border-line p-4">
          <div className="relative min-w-52 flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"><Icon name="search" className="h-4 w-4" /></span>
            <input className="input pl-9" placeholder="Search by name" aria-label="Search products" value={search} onChange={resetPage(setSearch)} />
          </div>
          <select className="input w-auto" aria-label="Category" value={category} onChange={resetPage(setCategory)}>
            <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className="input w-auto" aria-label="Stock" value={stockFilter} onChange={resetPage(setStockFilter)}>
            <option value="">Any stock</option><option value="low">Low stock</option><option value="out">Sold out</option>
          </select>
        </div>

        {error ? <div className="p-4"><ErrorState message={error} onRetry={load} /></div> : !list ? (
          <div className="space-y-3 p-4">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : rows.length === 0 ? (
          <EmptyState title="No products found" hint={list.length ? 'Try a different search or filter.' : 'Add your first product to start selling.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="border-b border-line"><tr><th className="th">Product</th><th className="th">Category</th><th className="th">Price</th><th className="th">Stock</th><th className="th text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-line">
                {rows.map((p) => (
                  <tr key={p._id} className="hover:bg-subtle/50">
                    <td className="td"><div className="flex items-center gap-3"><img src={firstImage(p)} alt="" className="h-11 w-11 rounded-md object-cover" /><span className="font-medium">{p.name}</span>{p.bestseller && <span className="badge bg-primary/10 text-primary">Bestseller</span>}</div></td>
                    <td className="td text-muted">{p.category} / {p.subCategory}</td>
                    <td className="td">{currency}{formatMoney(p.price)}</td>
                    <td className="td"><StockBadge stock={p.stock ?? 0} /></td>
                    <td className="td"><div className="flex justify-end gap-1">
                      <button type="button" className="btn-icon" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Icon name="edit" /></button>
                      <button type="button" className="btn-icon hover:text-danger" aria-label={`Delete ${p.name}`} onClick={() => remove(p)}><Icon name="trash" /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {list && filtered.length > 0 && <div className="border-t border-line p-4"><Pagination page={current} pages={pages} total={filtered.length} onChange={setPage} /></div>}
      </div>

      {editing && <ProductEditor product={editing} token={token} onSaved={onSaved} onClose={() => setEditing(null)} />}
    </>
  )
}

export default List
