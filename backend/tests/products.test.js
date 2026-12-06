import { describe, it, expect, vi } from "vitest";
import { api, asAdmin, createProduct } from "./helpers.js";
import Product from "../db/models/product.model.js";

// No real Cloudinary calls in tests.
vi.mock("../src/utils/cloudinary.js", () => ({
  uploadImage: vi.fn(async (file) => `https://res.example.com/${String(file.path).split("/").pop()}.jpg`),
  deleteImage: vi.fn(async () => {}),
  discardFiles: vi.fn(async () => {}),
}));

const png = Buffer.from("89504e470d0a1a0a", "hex");

const add = (fields = {}, files = ["image1"]) => {
  let req = api().post("/api/product/add-product").set(asAdmin());
  const body = {
    name: "Linen Shirt", description: "Soft", price: "49.99", category: "Men",
    subCategory: "Topwear", sizes: '["S","M"]', bestseller: "true", ...fields,
  };
  for (const [key, value] of Object.entries(body)) if (value !== undefined) req = req.field(key, value);
  for (const name of files) req = req.attach(name, png, { filename: "a.png", contentType: "image/png" });
  return req;
};

describe("products", () => {
  it("lists products publicly, newest first", async () => {
    await createProduct({ name: "Old", date: 1 });
    await createProduct({ name: "New", date: 2 });
    const res = await api().get("/api/product/list");
    expect(res.status).toBe(200);
    expect(res.body.products.map((p) => p.name)).toEqual(["New", "Old"]);
  });

  it("creates a product from multipart data, converting types", async () => {
    const res = await add();
    expect(res.status).toBe(201);
    const product = await Product.findOne({ name: "Linen Shirt" });
    expect(product.price).toBe(49.99);
    expect(product.bestseller).toBe(true);
    expect(product.sizes).toEqual(["S", "M"]);
    expect(product.image).toHaveLength(1);
  });

  it("validates the input", async () => {
    expect((await add({ price: "-5" })).status).toBe(400);
    expect((await add({ sizes: '["HUGE"]' })).status).toBe(400);
    expect((await add({ sizes: "not json" })).status).toBe(400);
    expect((await add({}, [])).status).toBe(400); // no image
    expect(await Product.countDocuments()).toBe(0);
  });

  it("refuses files that are not images", async () => {
    const res = await api().post("/api/product/add-product").set(asAdmin())
      .field("name", "x").attach("image1", Buffer.from("MZ"), { filename: "a.exe", contentType: "application/x-msdownload" });
    expect(res.status).toBe(400);
  });

  it("returns one product, 404 for an unknown id and 400 for a malformed id", async () => {
    const product = await createProduct();
    expect((await api().get("/api/product/single").query({ productId: product.id })).body.product.name).toBe("Linen Shirt");
    expect((await api().get("/api/product/single").query({ productId: "a".repeat(24) })).status).toBe(404);
    expect((await api().get("/api/product/single").query({ productId: "xyz" })).status).toBe(400);
  });

  it("removes a product (admin) and 404s afterwards", async () => {
    const product = await createProduct();
    expect((await api().post("/api/product/remove").set(asAdmin()).send({ id: product.id })).status).toBe(200);
    expect((await api().post("/api/product/remove").set(asAdmin()).send({ id: product.id })).status).toBe(404);
  });
});
