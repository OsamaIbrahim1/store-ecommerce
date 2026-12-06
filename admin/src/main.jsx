import axios from 'axios'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom';

// Show the server's own message (e.g. "Invalid email or password") instead of axios' generic one.
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    error.message = error.response?.data?.message || error.message
    if (status === 401 && localStorage.getItem('token')) {
      // the admin token expired: back to the login screen
      localStorage.removeItem('token')
      window.location.reload()
    }
    return Promise.reject(error)
  }
)


createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
)
