import React, { useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import Layout from './components/Layout'
import Login from './components/Login'
import Dashboard from './pages/Dashboard'
import Add from './pages/Add'
import List from './pages/List'
import Orders from './pages/Orders'
import Users from './pages/Users'
import { applyTheme, getInitialTheme } from './lib/theme'

export { backendUrl, currency } from './config'

const readToken = () => {
  try { return localStorage.getItem('token') || '' } catch { return '' }
}

const App = () => {
  const [token, setToken] = useState(readToken)
  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(() => {
    try { localStorage.setItem('token', token) } catch { /* ignore */ }
  }, [token])
  useEffect(() => applyTheme(theme), [theme])

  return (
    <div className="min-h-screen bg-bg text-fg">
      <ToastContainer theme={theme} position="top-right" />
      {token === '' ? <Login setToken={setToken} /> : (
        <Layout theme={theme} onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))} onLogout={() => setToken('')}>
          <Routes>
            <Route path="/" element={<Dashboard token={token} />} />
            <Route path="/list" element={<List token={token} />} />
            <Route path="/add" element={<Add token={token} />} />
            <Route path="/orders" element={<Orders token={token} />} />
            <Route path="/users" element={<Users token={token} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      )}
    </div>
  )
}

export default App
