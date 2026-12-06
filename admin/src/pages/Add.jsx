import React, { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import { assets } from '../assets/assets'
import { axios, apiUrl, authHeaders } from '../lib/api'
import { CATEGORIES, SIZES, SUB_CATEGORIES } from '../config'
import { PageHeader } from '../components/ui'

const SLOTS = ['image1', 'image2', 'image3', 'image4']

const ImageSlot = ({ id, file, onChange }) => {
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : assets.upload_area), [file])
  useEffect(() => () => { if (file) URL.revokeObjectURL(preview) }, [file, preview])
  return (
    <label htmlFor={id} className="block cursor-pointer overflow-hidden rounded-lg border border-dashed border-line bg-subtle hover:border-primary">
      <img className="h-24 w-24 object-cover" src={preview} alt={file ? `Preview ${id}` : 'Upload area'} />
      <input id={id} type="file" accept="image/*" hidden onChange={(e) => onChange(e.target.files[0] || null)} />
    </label>
  )
}

const empty = { name: '', description: '', price: '', stock: '0', category: CATEGORIES[0], subCategory: SUB_CATEGORIES[0], bestseller: false, sizes: [] }

const Add = ({ token }) => {
  const [form, setForm] = useState(empty)
  const [images, setImages] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const toggleSize = (s) => setForm((f) => ({ ...f, sizes: f.sizes.includes(s) ? f.sizes.filter((x) => x !== s) : [...f.sizes, s] }))

  const submit = async (e) => {
    e.preventDefault()
    if (!SLOTS.some((s) => images[s])) return toast.error('Add at least one image')
    if (form.sizes.length === 0) return toast.error('Pick at least one size')
    setBusy(true)
    try {
      const body = new FormData()
      Object.entries({ ...form, sizes: JSON.stringify(form.sizes) }).forEach(([k, v]) => body.append(k, v))
      SLOTS.forEach((s) => images[s] && body.append(s, images[s]))
      const { data } = await axios.post(apiUrl('/api/product/add-product'), body, authHeaders(token))
      if (data.success) {
        toast.success(data.message)
        setForm(empty)
        setImages({})
      } else toast.error(data.message)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Add product" subtitle="New products appear in the store right away" />
      <form onSubmit={submit} className="card max-w-3xl space-y-5 p-6">
        <div>
          <span className="label">Images (1 to 4)</span>
          <div className="flex flex-wrap gap-3">{SLOTS.map((s) => <ImageSlot key={s} id={s} file={images[s]} onChange={(f) => setImages((i) => ({ ...i, [s]: f }))} />)}</div>
        </div>
        <div><label className="label" htmlFor="add-name">Product name</label><input id="add-name" className="input" value={form.name} onChange={set('name')} placeholder="Type here" required minLength={2} maxLength={120} /></div>
        <div><label className="label" htmlFor="add-desc">Description</label><textarea id="add-desc" className="input min-h-28" value={form.description} onChange={set('description')} placeholder="Write content here" required maxLength={2000} /></div>
        <div className="grid gap-4 sm:grid-cols-4">
          <div><label className="label" htmlFor="add-cat">Category</label><select id="add-cat" className="input" value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="label" htmlFor="add-sub">Sub category</label><select id="add-sub" className="input" value={form.subCategory} onChange={set('subCategory')}>{SUB_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="label" htmlFor="add-price">Price</label><input id="add-price" className="input" type="number" min="0.01" step="0.01" value={form.price} onChange={set('price')} placeholder="25" required /></div>
          <div><label className="label" htmlFor="add-stock">Stock</label><input id="add-stock" className="input" type="number" min="0" step="1" value={form.stock} onChange={set('stock')} required /></div>
        </div>
        <div>
          <span className="label">Sizes</span>
          <div className="flex flex-wrap gap-2">{SIZES.map((s) => (
            <button type="button" key={s} aria-pressed={form.sizes.includes(s)} onClick={() => toggleSize(s)}
              className={`h-9 min-w-11 rounded-lg border px-3 text-sm ${form.sizes.includes(s) ? 'border-primary bg-primary/10 text-primary' : 'border-line text-muted hover:bg-subtle'}`}>{s}</button>
          ))}</div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.bestseller} onChange={(e) => setForm((f) => ({ ...f, bestseller: e.target.checked }))} className="h-4 w-4 accent-[rgb(var(--c-primary))]" />Add to bestsellers</label>
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Adding…' : 'Add product'}</button>
      </form>
    </>
  )
}

export default Add
