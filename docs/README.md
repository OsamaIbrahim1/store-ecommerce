Screenshots linked from the main README. Generate them from the real app (API with seeded data, storefront on :5173, admin on :5174):

```powershell
cd frontend
npx playwright install chromium     # once
$env:ADMIN_EMAIL="your-admin-email"; $env:ADMIN_PASSWORD="your-admin-password"
npm run screenshots
```

Files: home.png, home-dark.png, collection.png, product.png, wishlist.png, admin-dashboard.png, admin-products.png, admin-orders.png, swagger.png
