import multer from "multer";
import os from "node:os";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// Files land in the OS temp dir with a random name (never the client's file name),
// the controller uploads them to Cloudinary and then deletes them.
const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    cb(Object.assign(new Error("Only JPG, PNG, WEBP or GIF images are allowed"), { status: 400 }));
  },
});

export const productImages = upload.fields([
  { name: "image1", maxCount: 1 },
  { name: "image2", maxCount: 1 },
  { name: "image3", maxCount: 1 },
  { name: "image4", maxCount: 1 },
]);

// Extra images for an existing product (field "images", up to 4 at a time).
export const extraImages = upload.array("images", 4);
