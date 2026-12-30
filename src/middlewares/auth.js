import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { sendError } from "../utils/response.js";

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) return null;
  return authHeader.slice(7).trim();
}

// Bắt buộc đăng nhập (dùng cho /me, /rewards/redeem, /orders/my)
export async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return sendError(res, "Vui lòng đăng nhập để tiếp tục!", 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select("-passwordHash");
    if (!user) {
      return sendError(res, "Tài khoản không tồn tại hoặc đã bị xóa!", 401);
    }

    req.user = user;
    next();
  } catch {
    return sendError(res, "Phiên đăng nhập hết hạn hoặc không hợp lệ!", 401);
  }
}

// Tùy chọn đăng nhập (dùng cho POST /api/orders: khách vãng lai vẫn đặt được)
export async function optionalAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select("-passwordHash");
    if (user) req.user = user;
  } catch {
    // Token lỗi thì xem như khách vãng lai, không chặn đơn hàng
  }
  next();
}

// Chỉ cho phép Admin 
export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return sendError(res, "Bạn không có quyền truy cập chức năng quản trị!", 403);
  }
  next();
}