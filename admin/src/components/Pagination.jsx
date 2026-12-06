import React from 'react'

// [1, '…', 4, 5, 6, '…', 10]: always the first and last page, and the neighbours of the current one.
export function pageWindow(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const wanted = new Set([1, pages, page - 1, page, page + 1])
  if (page <= 3) [2, 3, 4].forEach((n) => wanted.add(n))
  if (page >= pages - 2) [pages - 3, pages - 2, pages - 1].forEach((n) => wanted.add(n))
  const sorted = [...wanted].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b)
  const out = []
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push('…')
    out.push(n)
  })
  return out
}

const Pagination = ({ page, pages, onChange, total }) => {
  if (!pages || pages <= 1) return total != null ? <p className="text-sm text-muted">{total} total</p> : null
  const go = (n) => n >= 1 && n <= pages && n !== page && onChange(n)

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted">{total != null ? `${total} total · ` : ''}Page {page} of {pages}</p>
      <div className="flex items-center gap-1">
        <button type="button" className="btn-outline px-3 py-1.5" onClick={() => go(page - 1)} disabled={page <= 1}>Previous</button>
        {pageWindow(page, pages).map((item, i) =>
          item === '…' ? (
            <span key={`gap-${i}`} className="px-1 text-muted" aria-hidden="true">…</span>
          ) : (
            <button
              key={item}
              type="button"
              aria-label={`Page ${item}`}
              aria-current={item === page ? 'page' : undefined}
              onClick={() => go(item)}
              className={`hidden h-9 min-w-9 rounded-lg px-2 text-sm sm:inline-flex sm:items-center sm:justify-center ${item === page ? 'bg-primary text-primary-fg' : 'text-fg hover:bg-subtle'}`}
            >
              {item}
            </button>
          )
        )}
        <button type="button" className="btn-outline px-3 py-1.5" onClick={() => go(page + 1)} disabled={page >= pages}>Next</button>
      </div>
    </nav>
  )
}

export default Pagination
