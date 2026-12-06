// Backend base URL. Set VITE_BACKEND_URL (see .env.example).
export const backendUrl = (import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000').replace(/\/+$/, '')
export const currency = '$'

// Must match the backend (db/models/product.model.js and order.model.js).
export const CATEGORIES = ['Men', 'Women', 'Kids']
export const SUB_CATEGORIES = ['Topwear', 'Bottomwear', 'Winterwear']
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL']
export const ORDER_STATUSES = ['Order Placed', 'Packing', 'Shipping', 'Out for delivery', 'Delivered', 'Cancelled']
export const MAX_IMAGES = 6
