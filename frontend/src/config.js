// Backend base URL. Set VITE_BACKEND_URL (see .env.example).
export const backendUrl = (import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000').replace(/\/+$/, '')
