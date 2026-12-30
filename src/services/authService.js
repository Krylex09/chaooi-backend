import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Voucher from "../models/Voucher.js";
import Order from "../models/Order.js";

function signToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export async function buildUserProfile(userDoc) {
  const [vouchers, orders] = await Promise.all([
    Voucher.find({ userId: userDoc._id }).sort({ createdAt: -1 }).lean(),
    Order.find({ userId: userDoc._id }).sort({ createdAt: -1 }).lean()
  ]);

  return {
    id: userDoc._id.toString(),
    name: userDoc.name,
    email: userDoc.email,
    phone: userDoc.phone,
    role: userDoc.role,
    points: userDoc.points,
    savedAddresses: userDoc.savedAddresses || [],
    vouchers,
    orders: orders.map((o) => ({
      ...o,
      date: new Date(o.createdAt).toLocaleString("vi-VN")
    }))
  };
}

export async function registerUser({ name, email, phone, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    const err = new Error("Email này đã được sử dụng!");
    err.status = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    passwordHash,
    points: 10
  });

  const token = signToken(user);
  const profile = await buildUserProfile(user);
  return { token, user: profile };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    const err = new Error("Sai email hoặc mật khẩu!");
    err.status = 401;
    throw err;
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    const err = new Error("Sai email hoặc mật khẩu!");
    err.status = 401;
    throw err;
  }

  const token = signToken(user);
  const profile = await buildUserProfile(user);
  return { token, user: profile };
}

export async function updateUserProfile(userId, { name, phone, savedAddresses }) {
  const updates = {};
  if (typeof name === "string" && name.trim()) updates.name = name.trim();
  if (typeof phone === "string" && phone.trim()) updates.phone = phone.trim();
  if (Array.isArray(savedAddresses)) {
    updates.savedAddresses = savedAddresses
      .map((a) => String(a).trim())
      .filter(Boolean)
      .slice(0, 5);
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    { new: true }
  ).select("-passwordHash");

  if (!updated) {
    const err = new Error("Tài khoản không tồn tại!");
    err.status = 404;
    throw err;
  }

  return buildUserProfile(updated);
}

export async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("Tài khoản không tồn tại!");
    err.status = 404;
    throw err;
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    const err = new Error("Mật khẩu hiện tại không chính xác!");
    err.status = 400;
    throw err;
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
}