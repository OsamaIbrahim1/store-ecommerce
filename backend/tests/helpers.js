import bcryptjs from "bcryptjs";
import request from "supertest";
import { createApp } from "../src/app.js";
import User from "../db/models/user.model.js";
import Product from "../db/models/product.model.js";
import { signAdminToken, signUserToken } from "../src/middlewares/auth.middleware.js";

export const app = createApp();
export const api = () => request(app);

let counter = 0;

export async function createUser(overrides = {}) {
  counter += 1;
  return User.create({
    name: `User ${counter}`,
    email: `user${counter}@example.com`,
    password: bcryptjs.hashSync("Passw0rd!", 4),
    ...overrides,
  });
}

export const asUser = (user) => ({ token: signUserToken(user._id) });
export const asAdmin = () => ({ token: signAdminToken() });

export const createProduct = (overrides = {}) =>
  Product.create({
    name: "Linen Shirt",
    description: "Soft linen shirt",
    price: 50,
    image: ["https://example.com/shirt.jpg"],
    category: "Men",
    subCategory: "Topwear",
    sizes: ["S", "M", "L"],
    bestseller: false,
    stock: 100,
    date: Date.now(),
    ...overrides,
  });

export const address = {
  firstName: "Osama",
  lastName: "Ibrahim",
  email: "osama@example.com",
  street: "1 Tahrir St",
  city: "Cairo",
  state: "Cairo",
  zipcode: "11511",
  country: "Egypt",
  phone: "01000000000",
};

export const orderPayload = (product, extra = {}) => ({
  items: [{ _id: product.id, size: "M", quantity: 2, ...extra }],
  address,
});
