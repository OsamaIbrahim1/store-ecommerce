import bcryptjs from "bcryptjs";
import crypto from "node:crypto";
import Order from "../../../db/models/order.model.js";
import User from "../../../db/models/user.model.js";
import { saltRounds, safeEqual, maxLoginAttempts, loginLockMinutes, frontendUrl } from "../../config/env.js";
import { signAdminToken, signUserToken } from "../../middlewares/auth.middleware.js";
import { httpError } from "../../utils/async-handler.js";
import { sendMail } from "../../utils/mailer.js";

export const registerUser = async (req, res) => {
  const { name, email, password } = req.body;

  if (await User.exists({ email })) throw httpError(409, "User already exists");

  const user = await User.create({
    name,
    email,
    password: await bcryptjs.hash(password, saltRounds()),
  });

  res.status(201).json({
    success: true,
    message: "User created successfully",
    token: signUserToken(user._id),
  });
};

export const loginUser = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password +failedLoginAttempts +lockUntil");

  // Too many wrong passwords: the account is locked for a while, even for the right password.
  if (user?.lockUntil && user.lockUntil > new Date()) {
    const retryAfter = Math.ceil((user.lockUntil - Date.now()) / 1000);
    throw Object.assign(
      httpError(429, `Too many failed attempts. Try again in ${Math.ceil(retryAfter / 60)} minute(s)`),
      { code: "ACCOUNT_LOCKED", retryAfter }
    );
  }

  // Same answer for "no such user" and "wrong password": do not reveal which e-mails exist.
  const ok = user && (await bcryptjs.compare(password, user.password));
  if (!ok) {
    if (user) {
      const attempts = (user.failedLoginAttempts || 0) + 1;
      const lock = attempts >= maxLoginAttempts();
      await User.updateOne(
        { _id: user._id },
        { failedLoginAttempts: lock ? 0 : attempts, ...(lock && { lockUntil: new Date(Date.now() + loginLockMinutes() * 60 * 1000) }) }
      );
    }
    throw httpError(401, "Invalid email or password");
  }

  if (user.failedLoginAttempts || user.lockUntil) {
    await User.updateOne({ _id: user._id }, { failedLoginAttempts: 0, $unset: { lockUntil: 1 } });
  }

  res.json({ success: true, message: "Logged in successfully", token: signUserToken(user._id) });
};

export const loginAdmin = async (req, res) => {
  const { email, password } = req.body;

  // Run both comparisons so the response time does not tell which one failed.
  const emailOk = safeEqual(email, process.env.ADMIN_EMAIL);
  const passwordOk = safeEqual(password, process.env.ADMIN_PASSWORD);
  if (!(emailOk && passwordOk)) throw httpError(401, "Invalid email or password");

  res.json({ success: true, message: "Admin logged in successfully", token: signAdminToken() });
};

// Admin: customers with their order count. { search, page, size }
export const listUsers = async (req, res) => {
  const { search, page, size } = req.query;
  const filter = search
    ? { $or: [{ name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }, { email: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }] }
    : {};
  const [users, total] = await Promise.all([
    User.find(filter, "name email createdAt").sort({ createdAt: -1 }).skip((page - 1) * size).limit(size).lean(),
    User.countDocuments(filter),
  ]);
  const counts = await Order.aggregate([
    { $match: { userId: { $in: users.map((u) => String(u._id)) } } },
    { $group: { _id: "$userId", orders: { $sum: 1 }, spent: { $sum: "$amount" } } },
  ]);
  const byUser = new Map(counts.map((c) => [c._id, c]));
  res.json({
    success: true,
    users: users.map((u) => ({ ...u, orders: byUser.get(String(u._id))?.orders || 0, spent: byUser.get(String(u._id))?.spent || 0 })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / size)),
  });
};

//====================== password reset ======================//
const RESET_MINUTES = 30;
const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

// Always answers the same way, whether or not the e-mail has an account.
export const forgotPassword = async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select("+resetTokenExpires");

  // at most one e-mail per minute per account (the router also rate limits per IP)
  const issuedRecently =
    user?.resetTokenExpires && user.resetTokenExpires.getTime() - RESET_MINUTES * 60 * 1000 > Date.now() - 60 * 1000;

  if (user && !issuedRecently) {
    const token = crypto.randomBytes(32).toString("hex");
    await User.updateOne(
      { _id: user._id },
      { resetTokenHash: sha256(token), resetTokenExpires: new Date(Date.now() + RESET_MINUTES * 60 * 1000) }
    );
    await sendMail({
      to: user.email,
      subject: "Reset your Forever password",
      text:
        `Hi ${user.name},\n\nUse this link to choose a new password (valid for ${RESET_MINUTES} minutes):\n` +
        `${frontendUrl()}/reset-password?token=${token}\n\nIf you did not ask for this, ignore this e-mail: your password stays the same.`,
    });
  }
  res.json({ success: true, message: "If that e-mail has an account, a reset link is on its way" });
};

// The token works once: the update only matches while the hash is still stored and not expired.
export const resetPassword = async (req, res) => {
  const { token, password } = req.body;
  const user = await User.findOneAndUpdate(
    { resetTokenHash: sha256(token), resetTokenExpires: { $gt: new Date() } },
    {
      password: bcryptjs.hashSync(password, saltRounds()),
      failedLoginAttempts: 0,
      $unset: { resetTokenHash: 1, resetTokenExpires: 1, lockUntil: 1 },
    }
  );
  if (!user) throw httpError(400, "This reset link is invalid or has expired");
  res.json({ success: true, message: "Password updated, you can log in now" });
};
