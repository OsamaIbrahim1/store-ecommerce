// OpenAPI 3 spec built from a compact route table. Served at /docs and /docs.json.

const str = { type: "string" };
const num = { type: "number" };
const int = { type: "integer" };
const id = { type: "string", example: "665f1c2e8f1b2a0012345678" };
const size = { type: "string", enum: ["S", "M", "L", "XL", "XXL"] };
const obj = (properties, required = []) => ({ type: "object", properties, required });

const orderBody = obj(
  {
    items: { type: "array", items: obj({ _id: id, size, quantity: { type: "integer", minimum: 1 } }, ["_id", "size", "quantity"]) },
    address: obj(
      { firstName: str, lastName: str, email: str, street: str, city: str, state: str, zipcode: str, country: str, phone: str },
      ["firstName", "lastName", "email", "street", "city", "state", "zipcode", "country", "phone"]
    ),
  },
  ["items", "address"]
);

// [METHOD, path, tag, summary, access, options]  access: public | user | admin
const routes = [
  ["POST", "/api/user/register", "Users", "Create an account; returns a JWT (7 days)", "public", {
    body: obj({ name: str, email: str, password: { type: "string", minLength: 8 } }, ["name", "email", "password"]) }],
  ["POST", "/api/user/login", "Users", "Log in; returns a JWT. 5 wrong passwords lock the account for 15 minutes (429, code ACCOUNT_LOCKED, Retry-After)", "public", { body: obj({ email: str, password: str }, ["email", "password"]) }],
  ["POST", "/api/user/forgot-password", "Users", "Sends a reset link (valid 30 min). Same answer whether or not the e-mail exists", "public", { body: obj({ email: str }, ["email"]) }],
  ["POST", "/api/user/reset-password", "Users", "Sets a new password with the e-mailed token (single use). Also clears a login lockout", "public", {
    body: obj({ token: { type: "string", minLength: 64, maxLength: 64 }, password: { type: "string", minLength: 8 } }, ["token", "password"]) }],
  ["POST", "/api/user/admin", "Users", "Admin login (credentials from the server environment)", "public", { body: obj({ email: str, password: str }, ["email", "password"]) }],
  ["GET", "/api/user/admin/list", "Users", "Customers with order count and total spent: ?search&page&size", "admin", {
    query: { search: str, page: int, size: int }, optional: true }],

  ["GET", "/api/product/list", "Products", "All products, newest first (cached)", "public"],
  ["GET", "/api/product/search", "Products", "Filter, sort and paginate in the database. category/subCategory/sizes accept comma lists", "public", {
    query: { q: str, category: { type: "string", example: "Men,Women" }, subCategory: str, sizes: { type: "string", example: "M,L" },
      minPrice: num, maxPrice: num, bestseller: { type: "boolean" }, inStock: { type: "boolean" },
      sort: { type: "string", enum: ["newest", "price_asc", "price_desc", "rating"] }, page: int, size: { type: "integer", maximum: 48 } },
    optional: true }],
  ["GET", "/api/product/related", "Products", "Same category, same sub category first, best rated first", "public", { query: { productId: id } }],
  ["GET", "/api/product/single", "Products", "One product", "public", { query: { productId: id } }],
  ["POST", "/api/product/add-product", "Products", "Create a product with 1 to 4 images and a stock count", "admin", {
    file: { name: str, description: str, price: num, category: str, subCategory: str,
      sizes: { type: "string", example: '["S","M","L"]' }, bestseller: { type: "boolean" }, stock: int } }],
  ["PUT", "/api/product/update", "Products", "Edit any field (send only what changed). `sizes` is an array", "admin", {
    body: obj({ id, name: str, description: str, price: num, category: str, subCategory: str, sizes: { type: "array", items: size }, bestseller: { type: "boolean" }, stock: int }, ["id"]) }],
  ["POST", "/api/product/add-images", "Products", "Add up to 4 images at once (max 6 per product)", "admin", {
    file: { id }, onlyImages: true }],
  ["POST", "/api/product/remove-image", "Products", "Remove one image by position (a product keeps at least one)", "admin", { body: obj({ id, index: int }, ["id", "index"]) }],
  ["POST", "/api/product/remove", "Products", "Delete a product (and its images)", "admin", { body: obj({ id }, ["id"]) }],

  ["GET", "/api/review", "Reviews", "Reviews of a product, newest first", "public", { query: { productId: id, page: int, size: int }, optional: true }],
  ["GET", "/api/review/eligibility", "Reviews", "Can I review this product (delivered order) and my current review", "user", { query: { productId: id } }],
  ["POST", "/api/review", "Reviews", "Create or edit my review (1 per product). Only after a delivered order", "user", {
    body: obj({ productId: id, rating: { type: "integer", minimum: 1, maximum: 5 }, comment: str }, ["productId", "rating"]) }],
  ["DELETE", "/api/review/{productId}", "Reviews", "Delete my review", "user", { path: { productId: id } }],

  ["GET", "/api/wishlist", "Wishlist", "My wishlist (full products)", "user"],
  ["GET", "/api/wishlist/ids", "Wishlist", "Only the ids (to colour the hearts)", "user"],
  ["PUT", "/api/wishlist/{productId}", "Wishlist", "Add (idempotent)", "user", { path: { productId: id } }],
  ["DELETE", "/api/wishlist/{productId}", "Wishlist", "Remove", "user", { path: { productId: id } }],

  ["POST", "/api/cart/get", "Cart", "Get my cart ({ productId: { size: quantity } })", "user"],
  ["POST", "/api/cart/add", "Cart", "Add one unit (atomic)", "user", { body: obj({ itemId: id, size }, ["itemId", "size"]) }],
  ["POST", "/api/cart/update", "Cart", "Set a quantity (0 to 99)", "user", { body: obj({ itemId: id, size, quantity: int }, ["itemId", "size", "quantity"]) }],

  ["POST", "/api/order/place", "Orders", "Cash on delivery. Prices are read from the database", "user", { body: orderBody }],
  ["POST", "/api/order/stripe", "Orders", "Pay by card: creates the order and returns the Stripe Checkout URL", "user", { body: orderBody }],
  ["POST", "/api/order/verifyStripe", "Orders", "Confirm a payment after the redirect (asks Stripe, never trusts the browser)", "user", {
    body: obj({ orderId: id, success: { type: "string", enum: ["true", "false"] }, sessionId: str }, ["orderId", "success"]) }],
  ["POST", "/api/order/webhook", "Orders", "Stripe webhook (signature verified, idempotent)", "public"],
  ["POST", "/api/order/userorders", "Orders", "My orders, newest first (unpaid Stripe checkouts are hidden)", "user"],
  ["POST", "/api/order/cancel", "Orders", "Cancel my order while it is still `Order Placed`; stock is returned", "user", { body: obj({ orderId: id }, ["orderId"]) }],
  ["POST", "/api/order/list", "Orders", "Paginated orders: { page, size, status }", "admin", {
    body: obj({ page: int, size: { type: "integer", maximum: 100 }, status: str }) }],
  ["GET", "/api/order/admin/stats", "Orders", "Dashboard: daily series (zero filled), top products, low stock, status counts", "admin", {
    query: { days: { type: "integer", minimum: 7, maximum: 90 } }, optional: true }],
  ["POST", "/api/order/status", "Orders", "Change an order's status", "admin", {
    body: obj({ orderId: id, status: { type: "string", enum: ["Order Placed", "Packing", "Shipping", "Out for delivery", "Delivered", "Cancelled"] } }, ["orderId", "status"]) }],

  ["GET", "/health", "System", "Liveness probe", "public"],
  ["GET", "/health/ready", "System", "Readiness probe: 503 while MongoDB is unreachable", "public"],
  ["GET", "/metrics", "System", "Prometheus metrics (Bearer METRICS_TOKEN; hidden in production without a token)", "public"],
];

function operation([method, path, tag, summary, access, opts = {}]) {
  const op = {
    tags: [tag],
    summary,
    description: `**Access:** ${{ public: "Public", user: "Logged-in customer", admin: "Admin only" }[access]}`,
    parameters: [
      ...Object.entries(opts.query ?? {}).map(([name, schema]) => ({ name, in: "query", schema, required: !opts.optional })),
      ...Object.entries(opts.path ?? {}).map(([name, schema]) => ({ name, in: "path", schema, required: true })),
    ],
    responses: { 200: { description: "Success" }, 400: { description: "Validation error" } },
  };
  if (opts.body) op.requestBody = { required: true, content: { "application/json": { schema: opts.body } } };
  if (opts.file) {
    op.requestBody = {
      content: {
        "multipart/form-data": {
          schema: obj(
            opts.onlyImages
              ? { ...opts.file, images: { type: "array", items: { type: "string", format: "binary" } } }
              : {
                  ...opts.file,
                  image1: { type: "string", format: "binary" },
                  image2: { type: "string", format: "binary" },
                  image3: { type: "string", format: "binary" },
                  image4: { type: "string", format: "binary" },
                }
          ),
        },
      },
    };
  }
  if (access !== "public") {
    op.security = [{ token: [] }];
    op.responses[401] = { description: "Missing, invalid or expired token, or wrong role" };
  }
  return op;
}

const paths = {};
for (const route of routes) (paths[route[1]] ??= {})[route[0].toLowerCase()] = operation(route);

// Extra documented responses
paths["/api/user/login"].post.responses[401] = { description: "Invalid email or password" };
paths["/api/user/login"].post.responses[429] = { description: "Account locked (ACCOUNT_LOCKED) or rate limited. See Retry-After" };
paths["/api/order/place"].post.responses[409] = { description: "Not enough stock (OUT_OF_STOCK)" };
paths["/api/order/stripe"].post.responses[409] = { description: "Not enough stock (OUT_OF_STOCK)" };
paths["/api/cart/add"].post.responses[409] = { description: "Out of stock (OUT_OF_STOCK)" };
paths["/api/review"].post.responses[403] = { description: "No delivered order with this product (NOT_PURCHASED)" };

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Forever API",
    version: "2.0.0",
    description:
      "Clothing store REST API (Express, MongoDB, Stripe, Cloudinary).\n\n" +
      "**Auth:** log in, then click *Authorize* and paste the JWT. It is sent in the `token` header. " +
      "Errors are `{ success: false, message }` with a proper HTTP status.",
  },
  servers: [{ url: "/" }],
  components: { securitySchemes: { token: { type: "apiKey", in: "header", name: "token" } } },
  paths,
};
