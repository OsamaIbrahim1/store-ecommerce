import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    // { [productId]: { [size]: quantity } }
    cartData: { type: Object, default: {} },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    // brute-force protection: never sent to clients, read explicitly by the login controller
    failedLoginAttempts: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, select: false },
    // password reset: only the SHA-256 of the e-mailed token is stored, so a database leak cannot be used to reset accounts
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { minimize: false, timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", userSchema);
