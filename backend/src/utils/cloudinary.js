import { v2 as cloudinary } from "cloudinary";
import fs from "node:fs/promises";
import { httpError } from "./async-handler.js";

let configured = false;
const MAX_LOCAL_BYTES = 1024 * 1024;

export const cloudinaryConfigured = () => Boolean(process.env.CLOUD_NAME && process.env.API_KEY && process.env.API_SECRET);

function configure() {
  if (configured) return;
  cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.API_KEY,
    api_secret: process.env.API_SECRET,
  });
  configured = true;
}

// Uploads a local file and returns its public URL. Always deletes the temp file.
// Without Cloudinary credentials (local development only) the image is kept inside the document
// as a data URI, max 1 MB, so the admin panel works offline.
export async function uploadImage(file) {
  const path = typeof file === "string" ? file : file.path;
  try {
    if (cloudinaryConfigured()) {
      configure();
      const result = await cloudinary.uploader.upload(path, { resource_type: "image", folder: "forever" });
      return result.secure_url;
    }
    if (process.env.NODE_ENV === "production") throw httpError(503, "Image storage is not configured");
    const bytes = await fs.readFile(path);
    if (bytes.length > MAX_LOCAL_BYTES) throw httpError(400, "Without Cloudinary, images must be 1 MB or smaller");
    return `data:${file.mimetype || "image/png"};base64,${bytes.toString("base64")}`;
  } finally {
    await fs.unlink(path).catch(() => {});
  }
}

// Best effort: failing to clean up an old image must never fail the request.
export async function deleteImage(url) {
  if (!url || !cloudinaryConfigured() || !/^https?:\/\//.test(url)) return;
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
  if (!match) return;
  try {
    configure();
    await cloudinary.uploader.destroy(match[1]);
  } catch (err) {
    console.warn("Cloudinary cleanup skipped:", err?.message || err);
  }
}

export const discardFiles = (files = []) =>
  Promise.all(files.map((file) => fs.unlink(file.path).catch(() => {})));
