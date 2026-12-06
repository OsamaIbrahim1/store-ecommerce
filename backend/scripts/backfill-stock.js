// Products created before stock tracking have no `stock` field and would be unsellable.
//   node scripts/backfill-stock.js [units]     (default 20)
import "../src/config/env.js";
import mongoose from "mongoose";
import Product from "../db/models/product.model.js";

const units = Number(process.argv[2]) || 20;
await mongoose.connect(process.env.CONNECTION_URL_HOST);
// Only documents where the field does not exist at all: real zero stock is left alone.
const result = await Product.collection.updateMany({ stock: { $exists: false } }, { $set: { stock: units, rating: 0, reviewCount: 0 } });
console.log(`stock set to ${units} on ${result.modifiedCount} product(s)`);
await mongoose.disconnect();
