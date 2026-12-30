export function sendSuccess(res, data = {}, message = "Thành công", status = 200) {
  return res.status(status).json({
    code: "success",
    message,
    ...data
  });
}

export function sendError(res, message = "Có lỗi xảy ra", status = 400) {
  return res.status(status).json({
    code: "error",
    message
  });
}