import React from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../assets/assets'

const Hero = () => {
    return (
        <section className='mt-6 grid sm:grid-cols-2 overflow-hidden rounded-lg border bg-soft'>
            <div className='flex items-center justify-center px-6 py-12 sm:py-0'>
                <div>
                    <div className='flex items-center gap-2 text-muted'>
                        <span className='w-8 md:w-11 h-[2px] bg-accent'></span>
                        <p className='font-medium text-sm md:text-base tracking-wide'>OUR BESTSELLERS</p>
                    </div>
                    <h1 className='prata-regular text-4xl sm:py-3 lg:text-6xl leading-tight'>Latest Arrivals</h1>
                    <p className='text-muted text-sm md:text-base max-w-sm mb-6'>Everyday pieces for men, women and kids, made to last and easy to love.</p>
                    <div className='flex flex-wrap gap-3'>
                        <Link to='/collection' className='btn'>SHOP NOW</Link>
                        <Link to='/collection?bestseller=true' className='btn-outline'>BESTSELLERS</Link>
                    </div>
                </div>
            </div>
            <img className='w-full h-full object-cover' src={assets.hero_img} alt='Models wearing the new collection' />
        </section>
    )
}

export default Hero
