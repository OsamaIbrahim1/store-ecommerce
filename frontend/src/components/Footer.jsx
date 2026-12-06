import React from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../assets/assets'

const Footer = () => {
    return (
        <footer>
            <div className='flex flex-col sm:grid grid-cols-[3fr_1fr_1fr] gap-14 my-10 mt-32 text-sm'>
                <div>
                    <img src={assets.logo} className='mb-5 w-32 icon-img' alt='Forever' />
                    <p className='w-full md:w-2/3 text-muted'>
                        Forever is a clothing store for the whole family: simple designs, honest prices and fast delivery across Egypt.
                    </p>
                </div>
                <div>
                    <p className='text-xl font-medium mb-5'>COMPANY</p>
                    <ul className='flex flex-col gap-1 text-muted'>
                        <li><Link className='hover:text-ink' to='/'>Home</Link></li>
                        <li><Link className='hover:text-ink' to='/collection'>Collection</Link></li>
                        <li><Link className='hover:text-ink' to='/about'>About us</Link></li>
                        <li><Link className='hover:text-ink' to='/contact'>Contact</Link></li>
                    </ul>
                </div>
                <div>
                    <p className='text-xl font-medium mb-5'>GET IN TOUCH</p>
                    <ul className='flex flex-col gap-1 text-muted'>
                        <li>+0201008999258</li>
                        <li>osamaibrah10@gmail.com</li>
                    </ul>
                </div>
            </div>
            <div>
                <hr />
                <p className='py-5 text-sm text-center text-muted'>Copyright {new Date().getFullYear()} © forever.com - All Rights Reserved.</p>
            </div>
        </footer>
    )
}

export default Footer
