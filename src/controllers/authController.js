import {
  registerUser,
  loginUser,
  buildUserProfile,
  updateUserProfile,
  changeUserPassword
} from "../services/authService.js";
import { sendSuccess, sendError } from "../utils/response.js";

export async function register(req, res, next) {
  try {
    const { name, email, phone, password } = req.body;
    if (!name?.trim() || !email?.trim() || !phone?.trim() || !password) {
      return sendError(res, "Vui lòng điền đầy đủ họ tên, email, số điện thoại và mật khẩu!", 400);
    }
    if (password.length < 6) {
      return sendError(res, "Mật khẩu phải có ít nhất 6 ký tự!", 400);
    }

    const result = await registerUser({ name, email, phone, password });
    return sendSuccess(res, result, "Đăng ký thành công!", 201);
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password) {
      return sendError(res, "Vui lòng nhập email và mật khẩu!", 400);
    }

    const result = await loginUser({ email, password });
    return sendSuccess(res, result, "Đăng nhập thành công!");
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = await buildUserProfile(req.user);
    return sendSuccess(res, { user }, "Lấy thông tin tài khoản thành công!");
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req, res, next) {
  try {
    const { name, phone, savedAddresses } = req.body;
    if (name !== undefined && !String(name).trim()) {
      return sendError(res, "Họ tên không được để trống!", 400);
    }
    if (phone !== undefined && !String(phone).trim()) {
      return sendError(res, "Số điện thoại không được để trống!", 400);
    }

    const user = await updateUserProfile(req.user._id, { name, phone, savedAddresses });
    return sendSuccess(res, { user }, "Cập nhật thông tin tài khoản thành công!");
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return sendError(res, "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới!", 400);
    }
    if (newPassword.length < 6) {
      return sendError(res, "Mật khẩu mới phải có ít nhất 6 ký tự!", 400);
    }

    await changeUserPassword(req.user._id, { currentPassword, newPassword });
    return sendSuccess(res, {}, "Đổi mật khẩu thành công!");
  } catch (err) {
    next(err);
  }
}