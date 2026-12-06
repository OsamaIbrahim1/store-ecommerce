import axios from 'axios'
import { backendUrl } from '../config'

export const apiUrl = (path) => `${backendUrl}${path}`
export const authHeaders = (token) => ({ headers: { token } })

// Product images may be Cloudinary URLs or (in local dev) data URIs: both work in <img src>.
export const firstImage = (product) => (Array.isArray(product?.image) ? product.image[0] : product?.image)

export { axios }
