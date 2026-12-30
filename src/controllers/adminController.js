import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { sendSuccess, sendError } from "../utils/response.js";

const VALID_STATUSES = ["pending", "preparing", "delivering", "completed", "cancelled"];
const VALID_PAYMENTS = ["unpaid", "paid"];

function buildMatchaVariants(priceM, priceL) {
  const effectiveL = typeof priceL === "number" ? priceL : priceM;
  return [
    { id: "japanese", name: "Matcha Nhật", priceM, priceL: effectiveL },
    { id: "oolong", name: "Matcha Ô Long", priceM, priceL: effectiveL },
    {
      id: "taiwanese",
      name: "Matcha Đài",
      priceM: Math.max(0, priceM - 5000),
      priceL: Math.max(0, effectiveL - 5000)
    }
  ];
}

// 1. Lấy danh sách toàn bộ đơn hàng (mới nhất lên đầu)
export async function getAllOrders(req, res, next) {
  try {
    const { status } = req.query;
    const filter = status && VALID_STATUSES.includes(status) ? { status } : {};

    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
    const formatted = orders.map((o) => ({
      ...o,
      date: new Date(o.createdAt).toLocaleString("vi-VN")
    }));

    return sendSuccess(res, { orders: formatted }, "Lấy danh sách đơn hàng thành công!");
  } catch (err) {
    next(err);
  }
}

// 2. Cập nhật trạng thái đơn hàng & trạng thái thanh toán
export async function updateOrder(req, res, next) {
  try {
    const { orderId } = req.params;
    const { status, paymentStatus } = req.body;
    const updates = {};

    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return sendError(res, "Trạng thái đơn hàng không hợp lệ!", 400);
      }
      updates.status = status;
    }

    if (paymentStatus !== undefined) {
      if (!VALID_PAYMENTS.includes(paymentStatus)) {
        return sendError(res, "Trạng thái thanh toán không hợp lệ!", 400);
      }
      updates.paymentStatus = paymentStatus;
    }

    const order = await Order.findOneAndUpdate(
      { orderId },
      { $set: updates },
      { new: true }
    ).lean();

    if (!order) {
      return sendError(res, "Không tìm thấy đơn hàng!", 404);
    }

    return sendSuccess(
      res,
      { order: { ...order, date: new Date(order.createdAt).toLocaleString("vi-VN") } },
      "Cập nhật đơn hàng thành công!"
    );
  } catch (err) {
    next(err);
  }
}

// 3. Lấy toàn bộ thực đơn cho Admin (kể cả món đang tạm hết)
export async function getAdminProducts(req, res, next) {
  try {
    const products = await Product.find({}).sort({ id: 1 }).lean();
    return sendSuccess(res, { products }, "Lấy thực đơn quản trị thành công!");
  } catch (err) {
    next(err);
  }
}

// 4. Bật/tắt còn hàng, cập nhật giá hoặc thông tin món
export async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const {
      isAvailable,
      priceM,
      priceL,
      isBestSeller,
      name,
      enName,
      category,
      description,
      image,
      milkOptions,
      hasMatchaVariants
    } = req.body;

    const existing = await Product.findOne({ id }).lean();
    if (!existing) {
      return sendError(res, "Không tìm thấy sản phẩm!", 404);
    }

    const updates = {};
    const unsets = {};

    if (typeof isAvailable === "boolean") updates.isAvailable = isAvailable;
    if (typeof isBestSeller === "boolean") updates.isBestSeller = isBestSeller;
    if (typeof milkOptions === "boolean") updates.milkOptions = milkOptions;
    if (typeof priceM === "number" && priceM >= 0) updates.priceM = priceM;
    if (priceL === null || (typeof priceL === "number" && priceL >= 0)) updates.priceL = priceL;
    if (typeof name === "string" && name.trim()) updates.name = name.trim();
    if (typeof enName === "string" && enName.trim()) updates.enName = enName.trim();
    if (typeof category === "string" && category.trim()) updates.category = category.trim();
    if (typeof description === "string") updates.description = description.trim();
    if (typeof image === "string" && image.trim()) updates.image = image.trim();

    const nextPriceM = updates.priceM ?? existing.priceM;
    const nextPriceL = updates.priceL !== undefined ? updates.priceL : existing.priceL;

    if (hasMatchaVariants === true) {
      updates.matchaVariants = buildMatchaVariants(nextPriceM, nextPriceL);
    } else if (hasMatchaVariants === false) {
      unsets.matchaVariants = "";
    } else if (existing.matchaVariants?.length && (updates.priceM !== undefined || updates.priceL !== undefined)) {
      updates.matchaVariants = buildMatchaVariants(nextPriceM, nextPriceL);
    }

    const updateQuery = { $set: updates };
    if (Object.keys(unsets).length > 0) {
      updateQuery.$unset = unsets;
    }

    const product = await Product.findOneAndUpdate({ id }, updateQuery, { new: true }).lean();
    return sendSuccess(res, { product }, "Cập nhật sản phẩm thành công!");
  } catch (err) {
    next(err);
  }
}

// 5. Xóa vĩnh viễn 1 món khỏi thực đơn
export async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await Product.findOneAndDelete({ id }).lean();

    if (!deleted) {
      return sendError(res, "Không tìm thấy sản phẩm để xóa!", 404);
    }

    return sendSuccess(res, { id }, "Đã xóa sản phẩm khỏi thực đơn!");
  } catch (err) {
    next(err);
  }
}

// 6. Thống kê doanh thu & Top 5 món bán chạy
export async function getStats(req, res, next) {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [summaryAgg, pendingCount, topProducts] = await Promise.all([
      Order.aggregate([
        { $match: { status: {$ne: "cancelled" } } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$finalTotal" },
            totalOrders: { $sum: 1 },
            todayRevenue: {
              $sum: {
                $cond: [{$gte: ["$createdAt", startOfToday] }, "$finalTotal", 0]
              }
            }
          }
        }
      ]),
      Order.countDocuments({ status: "pending" }),
      Order.aggregate([
        { $match: { status: {$ne: "cancelled" } } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.productId",
            name: { $first: "$items.name" },
            totalQty: { $sum: "$items.quantity" },
            revenue: { $sum: {$multiply: ["$items.unitPrice", "$items.quantity"] } }
          }
        },
        { $sort: { totalQty: -1, revenue: -1 } }, {$limit: 5 }
      ])
    ]);

    const summary = summaryAgg?.[0] || {
      totalRevenue: 0,
      totalOrders: 0,
      todayRevenue: 0
    };

    return sendSuccess(
      res,
      {
        stats: {
          totalRevenue: summary.totalRevenue,
          todayRevenue: summary.todayRevenue,
          totalOrders: summary.totalOrders,
          pendingOrders: pendingCount,
          topProducts
        }
      },
      "Lấy thống kê quản trị thành công!"
    );
  } catch (err) {
    next(err);
  }
}

// 7. Thêm món mới vào thực đơn
export async function createProduct(req, res, next) {
  try {
    const {
      id,
      name,
      enName,
      category,
      priceM,
      priceL = null,
      isDrink = true,
      milkOptions = false,
      hasMatchaVariants = false,
      image,
      description = "",
      isBestSeller = false,
      isAvailable = true
    } = req.body;

    if (!id?.trim() || !name?.trim() || !enName?.trim() || !category?.trim() || !image?.trim()) {
      return sendError(res, "Vui lòng điền đầy đủ mã món, tên tiếng Việt, tên tiếng Anh, danh mục và đường dẫn ảnh!", 400);
    }
    if (typeof priceM !== "number" || priceM < 0) {
      return sendError(res, "Giá size M không hợp lệ!", 400);
    }

    const normalizedId = id.trim().toLowerCase();
    const existing = await Product.findOne({ id: normalizedId }).lean();
    if (existing) {
      return sendError(res, `Mã món "${normalizedId}" đã tồn tại!`, 409);
    }

    const finalPriceL = isDrink && typeof priceL === "number" && priceL >= 0 ? priceL : null;
    const shouldAddMatcha = Boolean(isDrink && hasMatchaVariants);

    const product = await Product.create({
      id: normalizedId,
      name: name.trim(),
      enName: enName.trim(),
      category: category.trim(),
      priceM,
      priceL: finalPriceL,
      isDrink: Boolean(isDrink),
      milkOptions: isDrink ? Boolean(milkOptions) : false,
      ...(shouldAddMatcha ? { matchaVariants: buildMatchaVariants(priceM, finalPriceL) } : {}),
      image: image.trim(),
      description: description.trim(),
      isBestSeller: Boolean(isBestSeller),
      isAvailable: Boolean(isAvailable)
    });

    return sendSuccess(res, { product }, "Thêm món mới thành công!", 201);
  } catch (err) {
    next(err);
  }
}