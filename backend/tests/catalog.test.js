import { describe, it, expect, vi } from "vitest";
import { api, asAdmin, createProduct } from "./helpers.js";
import Product from "../db/models/product.model.js";
import { cache } from "../src/utils/cache.js";

vi.mock("../src/utils/cloudinary.js", () => ({
  uploadImage: vi.fn(async (file) => `https://res.example.com/${String(file.path).split("/").pop()}.jpg`),
  deleteImage: vi.fn(async () => {}),
  discardFiles: vi.fn(async () => {}),
}));

const png = Buffer.from("89504e470d0a1a0a", "hex");
const search = (query) => api().get("/api/product/search").query(query);

async function seedCatalog() {
  await createProduct({ name: "Blue Tee", category: "Men", subCategory: "Topwear", price: 20, sizes: ["S", "M"], date: 5, rating: 4.5, stock: 3 });
  await createProduct({ name: "Red Tee", category: "Women", subCategory: "Topwear", price: 30, sizes: ["M", "L"], date: 4, rating: 3, stock: 0 });
  await createProduct({ name: "Warm Coat", category: "Men", subCategory: "Winterwear", price: 120, sizes: ["L", "XL"], date: 3, bestseller: true, stock: 7 });
  await createProduct({ name: "Kids Hoodie", category: "Kids", subCategory: "Winterwear", price: 45, sizes: ["S"], date: 2, stock: 5 });
}

describe("product search", () => {
  it("filters by category (comma list), sub category and size", async () => {
    await seedCatalog();
    expect((await search({ category: "Men,Kids" })).body.total).toBe(3);
    expect((await search({ category: "Men", subCategory: "Winterwear" })).body.products.map((p) => p.name)).toEqual(["Warm Coat"]);
    expect((await search({ sizes: "XL" })).body.products.map((p) => p.name)).toEqual(["Warm Coat"]);
  });

  it("filters by price range, bestseller, stock and text (regex characters are escaped)", async () => {
    await seedCatalog();
    expect((await search({ minPrice: 25, maxPrice: 50 })).body.total).toBe(2);
    expect((await search({ bestseller: true })).body.total).toBe(1);
    expect((await search({ inStock: true })).body.total).toBe(3);
    expect((await search({ q: "tee" })).body.total).toBe(2);
    const odd = await search({ q: ".*" });
    expect(odd.status).toBe(200);
    expect(odd.body.total).toBe(0);
  });

  it("sorts and paginates", async () => {
    await seedCatalog();
    expect((await search({ sort: "price_asc" })).body.products.map((p) => p.price)).toEqual([20, 30, 45, 120]);
    expect((await search({ sort: "price_desc" })).body.products[0].name).toBe("Warm Coat");
    expect((await search({ sort: "rating" })).body.products[0].name).toBe("Blue Tee");
    const page2 = await search({ size: 3, page: 2 });
    expect(page2.body).toMatchObject({ total: 4, pages: 2, page: 2 });
    expect(page2.body.products).toHaveLength(1);
  });

  it("rejects invalid parameters", async () => {
    expect((await search({ size: 500 })).status).toBe(400);
    expect((await search({ sort: "random" })).status).toBe(400);
  });
});

describe("related products", () => {
  it("returns the same category, same sub category first, never the product itself", async () => {
    const base = await createProduct({ name: "Base", category: "Men", subCategory: "Topwear" });
    await createProduct({ name: "Same sub", category: "Men", subCategory: "Topwear", rating: 1 });
    await createProduct({ name: "Other sub", category: "Men", subCategory: "Winterwear", rating: 5 });
    await createProduct({ name: "Other cat", category: "Women", subCategory: "Topwear" });
    const res = await api().get("/api/product/related").query({ productId: base.id, limit: 4 });
    expect(res.body.products.map((p) => p.name)).toEqual(["Same sub", "Other sub"]);
    expect((await api().get("/api/product/related").query({ productId: "a".repeat(24) })).status).toBe(404);
  });
});

describe("editing products", () => {
  it("updates only the fields sent and requires admin", async () => {
    const product = await createProduct({ price: 50, stock: 4 });
    expect((await api().put("/api/product/update").send({ id: product.id, price: 10 })).status).toBe(401);
    const res = await api().put("/api/product/update").set(asAdmin()).send({ id: product.id, price: 59.5, stock: 12, sizes: ["S", "XL"] });
    expect(res.status).toBe(200);
    const saved = await Product.findById(product.id);
    expect(saved).toMatchObject({ price: 59.5, stock: 12, name: "Linen Shirt" });
    expect(saved.sizes).toEqual(["S", "XL"]);
    expect((await api().put("/api/product/update").set(asAdmin()).send({ id: product.id })).status).toBe(400); // nothing to change
    expect((await api().put("/api/product/update").set(asAdmin()).send({ id: product.id, stock: -1 })).status).toBe(400);
    expect((await api().put("/api/product/update").set(asAdmin()).send({ id: "b".repeat(24), price: 5 })).status).toBe(404);
  });

  it("adds images (max 6) and removes by position but keeps at least one", async () => {
    const product = await createProduct({ image: ["https://x/1.jpg"] });
    const add = (n) => {
      let req = api().post("/api/product/add-images").set(asAdmin()).field("id", product.id);
      for (let i = 0; i < n; i++) req = req.attach("images", png, { filename: `a${i}.png`, contentType: "image/png" });
      return req;
    };
    expect((await add(3)).status).toBe(200);
    expect((await Product.findById(product.id)).image).toHaveLength(4);
    expect((await add(3)).status).toBe(400); // 4 + 3 > 6
    expect((await api().post("/api/product/add-images").set(asAdmin()).field("id", product.id)).status).toBe(400); // no file

    for (let i = 0; i < 3; i++) {
      expect((await api().post("/api/product/remove-image").set(asAdmin()).send({ id: product.id, index: 0 })).status).toBe(200);
    }
    const last = await api().post("/api/product/remove-image").set(asAdmin()).send({ id: product.id, index: 0 });
    expect(last.status).toBe(400);
    expect((await Product.findById(product.id)).image).toHaveLength(1);
  });
});

describe("cache", () => {
  it("serves the list from cache and clears it after an admin write", async () => {
    process.env.CACHE_DISABLED = "false";
    try {
      await cache.invalidate("catalog:");
      const product = await createProduct({ name: "Before" });
      expect((await api().get("/api/product/list")).body.products[0].name).toBe("Before");
      await Product.updateOne({ _id: product.id }, { name: "Changed directly" }); // behind the API's back
      expect((await api().get("/api/product/list")).body.products[0].name).toBe("Before"); // cached
      await api().put("/api/product/update").set(asAdmin()).send({ id: product.id, price: 51 });
      expect((await api().get("/api/product/list")).body.products[0].name).toBe("Changed directly"); // invalidated
    } finally {
      process.env.CACHE_DISABLED = "true";
      await cache.invalidate("catalog:");
    }
  });
});
