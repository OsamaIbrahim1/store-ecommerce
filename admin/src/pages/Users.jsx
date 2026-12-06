import React, { useEffect, useState } from 'react'
import { axios, apiUrl, authHeaders } from '../lib/api'
import { currency } from '../config'
import { formatMoney } from '../lib/chart'
import Icon from '../components/Icon'
import Pagination from '../components/Pagination'
import { EmptyState, ErrorState, PageHeader, Skeleton } from '../components/ui'

const Users = ({ token }) => {
  const [input, setInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  // wait for the typing to stop before asking the server
  useEffect(() => {
    const t = setTimeout(() => { setSearch(input.trim()); setPage(1) }, 300)
    return () => clearTimeout(t)
  }, [input])

  useEffect(() => {
    let off = false
    setError('')
    axios
      .get(apiUrl('/api/user/admin/list'), { params: { page, size: 15, ...(search && { search }) }, ...authHeaders(token) })
      .then(({ data: res }) => {
        if (off) return
        if (res.success) setData(res)
        else setError(res.message)
      })
      .catch((err) => !off && setError(err.message))
    return () => { off = true }
  }, [page, search, token, attempt])

  return (
    <>
      <PageHeader title="Customers" subtitle={data ? `${data.total} customers` : ' '} />
      <div className="card">
        <div className="border-b border-line p-4">
          <div className="relative max-w-sm">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"><Icon name="search" className="h-4 w-4" /></span>
            <input className="input pl-9" placeholder="Search name or email" aria-label="Search customers" value={input} onChange={(e) => setInput(e.target.value)} />
          </div>
        </div>
        {error ? <div className="p-4"><ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} /></div> : !data ? (
          <div className="space-y-3 p-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        ) : data.users.length === 0 ? <EmptyState title="No customers found" hint={search ? 'Try another search.' : 'Customers appear after they register.'} /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead className="border-b border-line"><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Joined</th><th className="th text-right">Orders</th><th className="th text-right">Spent</th></tr></thead>
              <tbody className="divide-y divide-line">
                {data.users.map((u) => (
                  <tr key={u._id} className="hover:bg-subtle/50">
                    <td className="td font-medium">{u.name}</td><td className="td text-muted">{u.email}</td>
                    <td className="td text-muted">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ''}</td>
                    <td className="td text-right">{u.orders}</td><td className="td text-right">{currency}{formatMoney(u.spent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <div className="border-t border-line p-4"><Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} /></div>}
      </div>
    </>
  )
}

export default Users
