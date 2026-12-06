import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'
import { ShopContext } from './ShopContext'
import { backendUrl } from '../config'
import { friendlyError } from '../lib/errors'

export const WishlistContext = createContext({ ids: new Set(), count: 0, has: () => false, toggle: async () => {}, refresh: async () => {} })

// Ids of the logged-in customer's wishlisted products, so every product card can colour its heart.
const WishlistProvider = ({ children }) => {
    const { token } = useContext(ShopContext)
    const navigate = useNavigate()
    const [ids, setIds] = useState([])

    const refresh = useCallback(async () => {
        if (!token) return setIds([])
        try {
            const { data } = await axios.get(`${backendUrl}/api/wishlist/ids`, { headers: { token } })
            setIds(data.ids || [])
        } catch {
            setIds([]) // an expired token or an admin token simply has no wishlist
        }
    }, [token])

    useEffect(() => { refresh() }, [refresh])

    const toggle = useCallback(async (productId) => {
        if (!token) {
            toast.info('Log in to save products to your wishlist')
            navigate('/login')
            return
        }
        const had = ids.includes(productId)
        // optimistic: the heart changes at once, and goes back if the server refuses
        setIds((current) => (had ? current.filter((id) => id !== productId) : [...current, productId]))
        try {
            const url = `${backendUrl}/api/wishlist/${productId}`
            if (had) await axios.delete(url, { headers: { token } })
            else await axios.put(url, null, { headers: { token } })
            toast.success(had ? 'Removed from wishlist' : 'Saved to wishlist', { autoClose: 1500 })
        } catch (error) {
            setIds((current) => (had ? [...current, productId] : current.filter((id) => id !== productId)))
            toast.error(friendlyError(error, 'Could not update the wishlist'))
        }
    }, [token, ids, navigate])

    const value = useMemo(() => {
        const set = new Set(ids)
        return { ids: set, count: ids.length, has: (id) => set.has(id), toggle, refresh }
    }, [ids, toggle, refresh])

    return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export default WishlistProvider
