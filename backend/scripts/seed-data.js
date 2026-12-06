// Demo data for development and for README screenshots.
//   npm run seed:data          adds what is missing (safe to run twice)
//   npm run seed:reset         wipes products, orders, reviews and the demo customer first
// Refuses to run in production.
import "../src/config/env.js";
import mongoose from "mongoose";
import bcryptjs from "bcryptjs";
import Product from "../db/models/product.model.js";
import Order from "../db/models/order.model.js";
import Review from "../db/models/review.model.js";
import User from "../db/models/user.model.js";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed in production.");
  process.exit(1);
}

const DEMO = { name: "Demo Customer", email: "demo@forever.test", password: "Demo@1234" };
const reset = process.argv.includes("--reset");

// deterministic "random" so every run produces the same shop
let seed = 20240615;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (list) => list[Math.floor(rand() * list.length)];
const between = (min, max) => min + Math.floor(rand() * (max - min + 1));

const escapeXml = (text) => text.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]);

function wrapLabel(text, max = 18) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    if ((line + " " + word).trim().length > max) {
      lines.push(line);
      line = word;
    } else line = (line + " " + word).trim();
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

// Plain SVG as a data URI: no files, no network, looks fine in screenshots.
function svgImage({ label, icon, hue, size = 600 }) {
  const lines = wrapLabel(label)
    .map((l, i) => `<text x="50%" y="${size * 0.74 + i * 34}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="700" fill="#fff">${escapeXml(l)}</text>`)
    .join("");
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="hsl(${hue},55%,60%)"/><stop offset="1" stop-color="hsl(${(hue + 30) % 360},55%,34%)"/></linearGradient></defs>` +
    `<rect width="100%" height="100%" fill="url(#g)"/>` +
    `<circle cx="${size * 0.85}" cy="${size * 0.12}" r="${size * 0.22}" fill="#fff" fill-opacity="0.1"/>` +
    `<circle cx="${size * 0.1}" cy="${size * 0.95}" r="${size * 0.3}" fill="#fff" fill-opacity="0.1"/>` +
    `<text x="50%" y="${size * 0.5}" text-anchor="middle" font-size="${size * 0.27}">${icon}</text>${lines}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const CATALOG = {
  Men: {
    Topwear: [["Classic Cotton T-Shirt", "👕"], ["Oxford Button-Down Shirt", "👔"], ["Slim Fit Polo", "👕"], ["Linen Summer Shirt", "👔"], ["Graphic Crew Tee", "👕"]],
    Bottomwear: [["Slim Chino Pants", "👖"], ["Relaxed Fit Jeans", "👖"], ["Cargo Joggers", "👖"], ["Tailored Trousers", "👖"], ["Everyday Shorts", "🩳"]],
    Winterwear: [["Quilted Puffer Jacket", "🧥"], ["Wool Blend Overcoat", "🧥"], ["Zip Fleece Hoodie", "🧥"], ["Knit Crew Sweater", "🧶"], ["Padded Bomber Jacket", "🧥"]],
  },
  Women: {
    Topwear: [["Ribbed Fitted Top", "👚"], ["Satin Wrap Blouse", "👚"], ["Oversized Linen Shirt", "👚"], ["Cropped Cotton Tee", "👚"], ["Floral Peasant Top", "👚"]],
    Bottomwear: [["High Waist Mom Jeans", "👖"], ["Pleated Midi Skirt", "👗"], ["Wide Leg Trousers", "👖"], ["Soft Lounge Leggings", "👖"], ["Denim A-Line Skirt", "👗"]],
    Winterwear: [["Longline Wool Coat", "🧥"], ["Chunky Knit Cardigan", "🧶"], ["Faux Fur Collar Jacket", "🧥"], ["Fleece Pullover", "🧥"], ["Hooded Parka", "🧥"]],
  },
  Kids: {
    Topwear: [["Dino Print T-Shirt", "👕"], ["Striped Long Sleeve Tee", "👕"], ["Soft Cotton Polo", "👕"], ["Rainbow Sweatshirt", "👕"], ["Basic Pack Tee", "👕"]],
    Bottomwear: [["Stretch Denim Jeans", "👖"], ["Elastic Waist Joggers", "👖"], ["Play Shorts", "🩳"], ["Corduroy Trousers", "👖"], ["Tutu Skirt", "👗"]],
    Winterwear: [["Cozy Zip Hoodie", "🧥"], ["Mini Puffer Vest", "🧥"], ["Knit Beanie Set", "🧶"], ["Rain-Proof Jacket", "🧥"], ["Teddy Fleece Jacket", "🧥"]],
  },
};
const CATEGORY_HUE = { Men: 215, Women: 335, Kids: 45 };
const SUB_HUE = { Topwear: 0, Bottomwear: 60, Winterwear: 120 };
const SIZE_SETS = [["S", "M", "L"], ["S", "M", "L", "XL"], ["M", "L", "XL", "XXL"], ["S", "M", "L", "XL", "XXL"]];
const COMMENTS = [
  "Great quality for the price.", "Fits exactly as expected.", "The fabric is soft and does not shrink.",
  "Delivery was quick and the packaging was neat.", "Nice colour, looks like the photos.", "Bought a second one.",
  "A bit loose, order one size down.", "Perfect for everyday wear.",
];
const STREETS = ["Tahrir St", "El Haram St", "Nile Corniche", "Makram Ebeid St", "El Nozha St"];
const CITIES = ["Cairo", "Giza", "Alexandria", "Mansoura", "Tanta"];

async function main() {
  await mongoose.connect(process.env.CONNECTION_URL_HOST);

  if (reset) {
    await Promise.all([Product.deleteMany({}), Order.deleteMany({}), Review.deleteMany({}), User.deleteOne({ email: DEMO.email })]);
    console.log("cleared products, orders, reviews and the demo customer");
  }

  // ---- customer
  let customer = await User.findOne({ email: DEMO.email });
  if (!customer) {
    customer = await User.create({ name: DEMO.name, email: DEMO.email, password: bcryptjs.hashSync(DEMO.password, 10) });
  }

  // ---- products
  let created = 0;
  let index = 0;
  const now = Date.now();
  for (const [category, subs] of Object.entries(CATALOG)) {
    for (const [subCategory, items] of Object.entries(subs)) {
      for (const [name, icon] of items) {
        index++;
        if (await Product.exists({ name })) continue;
        const hue = (CATEGORY_HUE[category] + SUB_HUE[subCategory] + between(-10, 10) + 360) % 360;
        const price = category === "Kids" ? between(9, 30) * 5 : subCategory === "Winterwear" ? between(30, 90) * 5 : between(12, 40) * 5;
        await Product.create({
          name,
          description: `${name}: made from soft, durable fabric with a clean cut that works every day. Machine washable. Designed for the ${category.toLowerCase()} ${subCategory.toLowerCase()} range.`,
          price,
          image: [
            svgImage({ label: name, icon, hue }),
            svgImage({ label: `${category} ${subCategory}`, icon, hue: (hue + 35) % 360 }),
          ],
          category,
          subCategory,
          sizes: pick(SIZE_SETS),
          bestseller: index % 6 === 0,
          // a few products are nearly sold out so the dashboard has something to warn about
          stock: index % 17 === 0 ? 0 : index % 7 === 0 ? between(1, 4) : between(12, 60),
          date: now - index * 6 * 60 * 60 * 1000,
        });
        created++;
      }
    }
  }
  console.log(`products: ${created} created`);

  // ---- orders over the last 30 days (only when there are none yet)
  if ((await Order.countDocuments({ userId: String(customer._id) })) === 0) {
    const products = await Product.find().lean();
    const orders = [];
    for (let i = 0; i < 46; i++) {
      const daysAgo = Math.floor(rand() * rand() * 30); // more recent orders than old ones
      const date = now - daysAgo * 86400000 - between(0, 20) * 3600000;
      const lines = Array.from({ length: between(1, 3) }, () => {
        const product = pick(products);
        return { product, size: pick(product.sizes), quantity: between(1, 2) };
      });
      const stripe = rand() < 0.45;
      const status = daysAgo > 12 ? "Delivered" : daysAgo > 6 ? pick(["Shipping", "Out for delivery", "Delivered"]) : pick(["Order Placed", "Packing", "Shipping"]);
      const cancelled = rand() < 0.06;
      orders.push({
        userId: String(customer._id),
        items: lines.map(({ product, size, quantity }) => ({
          _id: String(product._id), name: product.name, price: product.price, image: product.image, category: product.category, size, quantity,
        })),
        amount: lines.reduce((sum, l) => sum + l.product.price * l.quantity, 10),
        address: {
          firstName: "Demo", lastName: "Customer", email: DEMO.email, street: `${between(1, 99)} ${pick(STREETS)}`,
          city: pick(CITIES), state: "Egypt", zipcode: "11511", country: "Egypt", phone: "01000000000",
        },
        status: cancelled ? "Cancelled" : status,
        paymentMethod: stripe ? "Stripe" : "COD",
        payment: stripe && !cancelled,
        date,
      });
    }
    await Order.insertMany(orders);
    console.log(`orders: ${orders.length} created`);

    // ---- reviews from delivered orders (so ratings on the storefront are real averages)
    const delivered = orders.filter((o) => o.status === "Delivered");
    const reviewed = new Set();
    for (const order of delivered) {
      const line = order.items[0];
      if (reviewed.has(line._id) || rand() < 0.35) continue;
      reviewed.add(line._id);
      await Review.create({ productId: line._id, userId: String(customer._id), userName: customer.name, rating: between(3, 5), comment: pick(COMMENTS) });
    }
    for (const productId of reviewed) {
      const [stats] = await Review.aggregate([
        { $match: { productId: new mongoose.Types.ObjectId(productId) } },
        { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
      ]);
      await Product.updateOne({ _id: productId }, { rating: Math.round(stats.avg * 10) / 10, reviewCount: stats.count });
    }
    console.log(`reviews: ${reviewed.size} created`);
  } else {
    console.log("orders: already present, skipped");
  }

  console.log(`\nDemo customer: ${DEMO.email} / ${DEMO.password}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
