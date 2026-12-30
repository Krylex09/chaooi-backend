import Order from "../models/Order.js";
import { createOrder } from "../services/orderService.js";
import { sendSuccess, sendError } from "../utils/response.js";

export async function placeOrder(req, res, next) {
  try {
    const { customerName, phone, deliveryMethod, address } = req.body;
    if (!customerName?.trim() || !phone?.trim()) {
      return sendError(res, "Vui lòng điền đầy đủ họ tên và số điện thoại!", 400);
    }
    if (deliveryMethod === "ship" && !address?.trim()) {
      return sendError(res, "Vui lòng nhập địa chỉ giao hàng!", 400);
    }

    const order = await createOrder({ user: req.user, payload: req.body });
    return sendSuccess(res, { order }, "Đặt hàng thành công!", 201);
  } catch (err) {
    next(err);
  }
}

export async function trackOrder(req, res, next) {
  try {
    const orderId = (req.query.orderId || "").trim().toUpperCase();
    const phone = (req.query.phone || "").trim();

    if (!phone) {
      return sendError(res, "Vui lòng nhập số điện thoại đặt hàng!", 400);
    }

    // Trường hợp 1: Có cả mã đơn + SĐT -> trả chi tiết 1 đơn
    if (orderId) {
      const order = await Order.findOne({ orderId, phone }).lean();
      if (!order) {
        return sendError(res, "Không tìm thấy đơn hàng khớp với mã đơn và số điện thoại này!", 404);
      }

      return sendSuccess(
        res,
        {
          order: {
            orderId: order.orderId,
            date: new Date(order.createdAt).toLocaleString("vi-VN"),
            customerName: order.customerName,
            deliveryMethod: order.deliveryMethod,
            address: order.address,
            pickupStore: order.pickupStore,
            paymentMethod: order.paymentMethod,
            paymentStatus: order.paymentStatus,
            status: order.status,
            items: order.items,
            subtotal: order.subtotal,
            shippingFee: order.shippingFee,
            discount: order.discount,
            finalTotal: order.finalTotal
          }
        },
        "Tra cứu đơn hàng thành công!"
      );
    }

    // Trường hợp 2: Quên mã đơn -> tìm tối đa 5 đơn gần nhất theo SĐT (ẩn địa chỉ chi tiết)
    const recentOrders = await Order.find({ phone })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    if (recentOrders.length === 0) {
      return sendError(res, "Không tìm thấy đơn hàng nào với số điện thoại này!", 404);
    }

    const orders = recentOrders.map((o) => ({
      orderId: o.orderId,
      date: new Date(o.createdAt).toLocaleString("vi-VN"),
      customerName: o.customerName,
      deliveryMethod: o.deliveryMethod,
      pickupStore: o.pickupStore,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      status: o.status,
      items: o.items,
      finalTotal: o.finalTotal
    }));

    return sendSuccess(res, { orders }, "Tìm thấy danh sách đơn hàng gần đây!");
  } catch (err) {
    next(err);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    const formatted = orders.map((o) => ({
      ...o,
      date: new Date(o.createdAt).toLocaleString("vi-VN")
    }));
    return sendSuccess(res, { orders: formatted }, "Lấy lịch sử đơn hàng thành công!");
  } catch (err) {
    next(err);
  }
}