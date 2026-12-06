// Captures the README screenshots from the REAL running app (API + MongoDB + seeded data).
//   backend/:  npm run seed:data && npm run dev          (http://localhost:4000)
//   frontend/: npm run dev                               (http://localhost:5173)
//   admin/:    npm run dev                               (http://localhost:5174)
//   frontend/: npx playwright install chromium  (once)
// Then (PowerShell):
//   $env:ADMIN_EMAIL="your-admin-email"; $env:ADMIN_PASSWORD="your-admin-password"; npm run screenshots
// Optional: DEMO_EMAIL / DEMO_PASSWORD (default = seed data), SHOP_URL, ADMIN_URL, API_URL
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SHOP = process.env.SHOP_URL ?? 'http://localhost:5173';
const ADMIN_URL = process.env.ADMIN_URL ?? 'http://localhost:5174';
const API = process.env.API_URL ?? 'http://localhost:4000';
const DEMO = { email: process.env.DEMO_EMAIL ?? 'demo@example.com', password: process.env.DEMO_PASSWORD ?? 'Demo@1234' };
const ADMIN = { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD };
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../docs/screenshots');

if (!ADMIN.email || !ADMIN.password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (the admin account of the API).');
  process.exit(1);
}
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();

const shot = async (page, name, opts = {}) => {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, `${name}.png`), ...opts });
  console.log('saved docs/screenshots/' + name + '.png');
};
const newPage = async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  return { context, page: await context.newPage() };
};

// Storefront
{
  const { context, page } = await newPage();
  await page.goto(`${SHOP}/login`);
  await page.getByPlaceholder('Email').fill(DEMO.email);
  await page.getByLabel('Password', { exact: true }).fill(DEMO.password);
  await page.getByRole('button', { name: /sign in|login/i }).last().click();
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20_000 });

  await page.goto(`${SHOP}/`);
  const toLight = page.getByRole('button', { name: 'Switch to light mode' });
  if (await toLight.count()) await toLight.click();
  await shot(page, 'home');

  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await shot(page, 'home-dark');
  await page.getByRole('button', { name: 'Switch to light mode' }).click();

  await page.goto(`${SHOP}/collection`);
  await shot(page, 'collection');

  await page.locator('a[href^="/product/"]').first().click();
  await page.getByRole('button', { name: /add to cart/i }).waitFor();
  await shot(page, 'product', { fullPage: true });

  await page.goto(`${SHOP}/wishlist`);
  await shot(page, 'wishlist');
  await context.close();
}

// Admin
{
  const { context, page } = await newPage();
  await page.goto(`${ADMIN_URL}/`);
  await page.locator('#admin-email').fill(ADMIN.email);
  await page.locator('#admin-password').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Login' }).click();
  await page.getByRole('heading', { name: 'Daily revenue' }).waitFor({ timeout: 20_000 });
  await shot(page, 'admin-dashboard');
  await page.goto(`${ADMIN_URL}/list`);
  await shot(page, 'admin-products');
  await page.goto(`${ADMIN_URL}/orders`);
  await shot(page, 'admin-orders');
  await context.close();
}

// Swagger UI
{
  const { context, page } = await newPage();
  await page.goto(`${API}/docs`);
  await page.locator('.swagger-ui').waitFor({ timeout: 20_000 });
  await shot(page, 'swagger');
  await context.close();
}

await browser.close();
console.log('\nDone. Open each image and check that nothing private is visible.');
