import axios from 'axios'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import ShopContextProvider from './context/ShopContext.jsx'
import WishlistProvider from './context/WishlistContext.jsx'
import ThemeProvider from './context/ThemeContext.jsx'
import { installInterceptors } from './lib/http'

installInterceptors(axios)

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
      <ThemeProvider>
        <ShopContextProvider>
          <WishlistProvider>
            <App />
          </WishlistProvider>
        </ShopContextProvider>
      </ThemeProvider>
    </BrowserRouter>
,
)
