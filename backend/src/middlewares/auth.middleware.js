import jwt from "jsonwebtoken";

const fail = (res, message = "Not authorized, please log in again") =>
  res.status(401).json({ success: false, message });

function verify(req, role) {
  const { token } = req.headers; // header name kept for the existing frontends
  if (!token) return null;
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return payload.role === role ? payload : null;
  } catch {
    return null;
  }
}

// Customers: token payload { id, role: "user" }
export const authUser = (req, res, next) => {
  const payload = verify(req, "user");
  if (!payload?.id) return fail(res);
  req.userId = payload.id;
  next();
};

// Admin: token payload { role: "admin" }. Every failure path returns; nothing falls through to next().
export const adminAuth = (req, res, next) => {
  const payload = verify(req, "admin");
  if (!payload) return fail(res);
  next();
};

export const signUserToken = (id) =>
  jwt.sign({ id: id.toString(), role: "user" }, process.env.JWT_SECRET, { expiresIn: "7d" });

export const signAdminToken = () =>
  jwt.sign({ role: "admin" }, process.env.JWT_SECRET, { expiresIn: "12h" });
