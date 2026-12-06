// @ts-check
import { test, expect } from '@playwright/test'

// Needs the demo data: `npm run seed:data` in backend/ (customer demo@forever.test / Demo@1234).
const DEMO = { email: 'demo@forever.test', password: 'Demo@1234' }

async function login(page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(DEMO.email)
  await page.getByLabel('Password', { exact: true }).fill(DEMO.password)
  await page.getByRole('button', { name: 'Sign In' }).click()
  await expect(page).toHaveURL('/')
}

test('browse the collection, filter by category and paginate', async ({ page }) => {
  await page.goto('/collection')
  await expect(page.getByText(/^\d+ products$/)).toBeVisible()
  const products = page.getByRole('link', { name: /\$\d+/ })
  await expect(products.first()).toBeVisible()

  await page.getByLabel('Kids', { exact: true }).check()
  await expect(page).toHaveURL(/category=Kids/)
  await expect(page.getByText('15 products')).toBeVisible()

  // 15 products, 12 per page -> 2 pages
  await page.getByRole('button', { name: '2', exact: true }).click()
  await expect(page).toHaveURL(/page=2/)
  await expect(products).toHaveCount(3)
})

test('search from the URL and sort by price', async ({ page }) => {
  await page.goto('/collection?q=jacket&sort=price_asc')
  await expect(page.getByLabel('Sort products')).toHaveValue('price_asc')
  await expect(page.getByLabel('Search products').last()).toHaveValue('jacket')
  const prices = await page.getByRole('link', { name: /\$\d+/ }).evaluateAll((links) =>
    links.map((a) => Number(/\$(\d+(?:\.\d+)?)/.exec(a.getAttribute('aria-label') || '')?.[1]))
  )
  expect(prices.length).toBeGreaterThan(0)
  expect([...prices].sort((a, b) => a - b)).toEqual(prices)
})

test('wishlist: a guest is sent to login, a customer can save and remove a product', async ({ page }) => {
  await page.goto('/collection?inStock=true')
  await page.getByRole('button', { name: /to wishlist/ }).first().click()
  await expect(page).toHaveURL(/\/login/)

  await login(page)
  await page.goto('/collection?inStock=true')
  const heart = page.getByRole('button', { name: /^Save .* to wishlist$/ }).first()
  const label = (await heart.getAttribute('aria-label')) || ''
  const name = label.replace(/^Save /, '').replace(/ to wishlist$/, '')
  await heart.click()
  await expect(page.getByRole('link', { name: /Wishlist, 1 item/ })).toBeVisible()

  await page.goto('/wishlist')
  await expect(page.getByRole('link', { name: new RegExp(name) })).toBeVisible()
  await page.getByRole('button', { name: `Remove ${name} from wishlist` }).click()
  await expect(page.getByText('Your wishlist is empty')).toBeVisible()
})

test('add a product to the cart as the demo customer', async ({ page }) => {
  await login(page)
  await page.goto('/collection?inStock=true')
  await page.getByRole('link', { name: /\$\d+/ }).first().click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page.getByRole('radio').first().click()
  await page.getByRole('button', { name: 'ADD TO CART' }).click()
  await expect(page.getByText('Added to cart')).toBeVisible()
  await expect(page.getByRole('link', { name: /Cart, 1 item/ })).toBeVisible()

  await page.getByRole('link', { name: /^Cart/ }).click()
  await expect(page).toHaveURL(/\/cart/)
  await expect(page.getByText('Subtotal')).toBeVisible()
})

test('the review form is only for customers with a delivered order', async ({ page }) => {
  await page.goto('/collection?inStock=true')
  await page.getByRole('link', { name: /\$\d+/ }).first().click()
  await page.getByRole('tab', { name: /Reviews/ }).click()
  await expect(page.getByText(/Log in/)).toBeVisible()
})

test('dark mode toggle is remembered', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
})
