import React, { useState } from 'react'
import { toast } from 'react-toastify'
import { axios, apiUrl, authHeaders } from '../lib/api'
import { CATEGORIES, MAX_IMAGES, SIZES, SUB_CATEGORIES } from '../config'
import { Modal } from './ui'
import Icon from './Icon'

// Edit a product: text fields saved with PUT /update, images managed one action at a time.
const ProductEditor = ({ product, token, onSaved, onClose }) => {
  const [form, setForm] = useState({
    name: product.name, description: product.description, price: String(product.price),
    category: product.category, subCategory: product.subCategory, sizes: product.sizes,
    bestseller: Boolean(product.bestseller), stock: String(product.stock ?? 0),
  })
  const [images, setImages] = useState(product.image || [])
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const toggleSize = (size) => setForm((f) => ({ ...f, sizes: f.sizes.includes(size) ? f.sizes.filter((s) => s !== size) : [...f.sizes, size] }))

  const save = async (e) => {
    e.preventDefault()
    if (form.sizes.length === 0) return toast.error('Pick at least one size')
    setBusy(true)
    try {
      const { data } = await axios.put(apiUrl('/api/product/update'), {
        id: product._id, name: form.name, description: form.description, price: Number(form.price),
        category: form.category, subCategory: form.subCategory, sizes: form.sizes,
        bestseller: form.bestseller, stock: Number(form.stock),
      }, authHeaders(token))
      if (!data.success) return toast.error(data.message)
      toast.success('Product updated')
      onSaved(data.product)
      onClose()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const removeImage = async (index) => {
    setBusy(true)
    try {
      const { data } = await axios.post(apiUrl('/api/product/remove-image'), { id: product._id, index }, authHeaders(token))
      if (!data.success) return toast.error(data.message)
      setImages(data.product.image)
      onSaved(data.product)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const pickFiles = (e) => {
    const picked = [...e.target.files]
    e.target.value = ''
    if (picked.length > 4) return toast.error('You can add up to 4 images at once')
    if (images.length + picked.length > MAX_IMAGES) return toast.error(`A product can have at most ${MAX_IMAGES} images`)
    setFiles(picked)
  }

  const upload = async () => {
    const body = new FormData()
    body.append('id', product._id)
    files.forEach((f) => body.append('images', f))
    setBusy(true)
    try {
      const { data } = await axios.post(apiUrl('/api/product/add-images'), body, authHeaders(token))
      if (!data.success) return toast.error(data.message)
      setImages(data.product.image)
      setFiles([])
      onSaved(data.product)
      toast.success('Images added')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={`Edit: ${product.name}`} onClose={onClose} wide>
      <section className="mb-6">
        <h3 className="label">Images ({images.length}/{MAX_IMAGES})</h3>
        <div className="flex flex-wrap gap-3">
          {images.map((src, i) => (
            <div key={`${i}-${src.slice(-24)}`} className="relative h-24 w-24 overflow-hidden rounded-lg border border-line">
              <img src={src} alt={`Product image ${i + 1}`} className="h-full w-full object-cover" />
              <button type="button" disabled={busy || images.length <= 1} onClick={() => removeImage(i)} aria-label={`Remove image ${i + 1}`}
                title={images.length <= 1 ? 'A product needs at least one image' : 'Remove'}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white disabled:opacity-40"><Icon name="close" className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input type="file" accept="image/*" multiple onChange={pickFiles} disabled={busy || images.length >= MAX_IMAGES} className="text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-subtle file:px-3 file:py-2 file:text-sm file:text-fg" aria-label="Choose images to add" />
          {files.length > 0 && <button type="button" className="btn-primary" disabled={busy} onClick={upload}>Upload {files.length} image{files.length > 1 ? 's' : ''}</button>}
        </div>
      </section>

      <form onSubmit={save} className="space-y-4">
        <div><label className="label" htmlFor="pe-name">Name</label><input id="pe-name" className="input" value={form.name} onChange={set('name')} required minLength={2} maxLength={120} /></div>
        <div><label className="label" htmlFor="pe-desc">Description</label><textarea id="pe-desc" className="input min-h-24" value={form.description} onChange={set('description')} required maxLength={2000} /></div>
        <div className="grid gap-4 sm:grid-cols-4">
          <div><label className="label" htmlFor="pe-cat">Category</label><select id="pe-cat" className="input" value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="label" htmlFor="pe-sub">Sub category</label><select id="pe-sub" className="input" value={form.subCategory} onChange={set('subCategory')}>{SUB_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="label" htmlFor="pe-price">Price</label><input id="pe-price" className="input" type="number" min="0.01" step="0.01" value={form.price} onChange={set('price')} required /></div>
          <div><label className="label" htmlFor="pe-stock">Stock</label><input id="pe-stock" className="input" type="number" min="0" step="1" value={form.stock} onChange={set('stock')} required /></div>
        </div>
        <div>
          <span className="label">Sizes</span>
          <div className="flex flex-wrap gap-2">
            {SIZES.map((s) => (
              <button type="button" key={s} aria-pressed={form.sizes.includes(s)} onClick={() => toggleSize(s)}
                className={`h-9 min-w-11 rounded-lg border px-3 text-sm ${form.sizes.includes(s) ? 'border-primary bg-primary/10 text-primary' : 'border-line text-muted hover:bg-subtle'}`}>{s}</button>
            ))}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.bestseller} onChange={(e) => setForm((f) => ({ ...f, bestseller: e.target.checked }))} className="h-4 w-4 accent-[rgb(var(--c-primary))]" />Bestseller</label>
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>Save changes</button>
        </div>
      </form>
    </Modal>
  )
}

export default ProductEditor
