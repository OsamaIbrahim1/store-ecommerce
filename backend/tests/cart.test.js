import { describe, it, expect } from "vitest";
import { api, asUser, createProduct, createUser } from "./helpers.js";
import User from "../db/models/user.model.js";

describe("cart", () => {
  it("requires login", async () => {
    expect((await api().post("/api/cart/get")).status).toBe(401);
  });

  it("adds units per product and size", async () => {
    const user = await createUser();
    const product = await createProduct();
    const add = (size) => api().post("/api/cart/add").set(asUser(user)).send({ itemId: product.id, size });

    await add("M");
    await add("M");
    await add("L");

    const { body } = await api().post("/api/cart/get").set(asUser(user));
    expect(body.cartData[product.id]).toEqual({ M: 2, L: 1 });
  });

  it("does not lose updates when requests arrive at the same time", async () => {
    const user = await createUser();
    const product = await createProduct();
    await Promise.all(
      Array.from({ length: 10 }, () =>
        api().post("/api/cart/add").set(asUser(user)).send({ itemId: product.id, size: "S" })
      )
    );
    const fresh = await User.findById(user._id);
    expect(fresh.cartData[product.id].S).toBe(10);
  });

  it("updates a quantity and validates the input", async () => {
    const user = await createUser();
    const product = await createProduct();
    const update = (body) => api().post("/api/cart/update").set(asUser(user)).send(body);

    expect((await update({ itemId: product.id, size: "M", quantity: 5 })).status).toBe(200);
    expect((await update({ itemId: product.id, size: "M", quantity: -1 })).status).toBe(400);
    expect((await update({ itemId: product.id, size: "M", quantity: 1000 })).status).toBe(400);
    expect((await update({ itemId: product.id, size: "XXL", quantity: 1 })).status).toBe(400); // not offered for this product
    expect((await update({ itemId: "b".repeat(24), size: "M", quantity: 1 })).status).toBe(404);
  });

  it("keeps each customer's cart separate", async () => {
    const [a, b] = [await createUser(), await createUser()];
    const product = await createProduct();
    await api().post("/api/cart/add").set(asUser(a)).send({ itemId: product.id, size: "M" });
    const { body } = await api().post("/api/cart/get").set(asUser(b));
    expect(body.cartData).toEqual({});
  });
});
