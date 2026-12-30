import Product from "../models/Product.js";
import Topping from "../models/Topping.js";
import { sendSuccess, sendError } from "../utils/response.js";

export async function getProducts(req, res, next) {
  try {
    const { category, search } = req.query;
    const filter = {};

    if (category && category !== "Tất cả") {
      filter.category = category;
    }
    if (search?.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ name: regex }, { enName: regex }];
    }

    const rawProducts = await Product.find(filter).sort({ id: 1 }).lean();
    // Đẩy món tạm hết (isAvailable === false) xuống cuối danh sách
    const products = rawProducts.sort(
      (a, b) => Number(b.isAvailable !== false) - Number(a.isAvailable !== false)
    );

    return sendSuccess(res, { products }, "Lấy danh sách sản phẩm thành công!");
  } catch (err) {
    next(err);
  }
}

export async function getProductById(req, res, next) {
  try {
    const product = await Product.findOne({ id: req.params.id }).lean();
    if (!product) {
      return sendError(res, "Không tìm thấy sản phẩm!", 404);
    }
    return sendSuccess(res, { product }, "Lấy chi tiết sản phẩm thành công!");
  } catch (err) {
    next(err);
  }
}

export async function getToppings(req, res, next) {
  try {
    const toppings = await Topping.find({ isAvailable: { $ne: false } })
      .sort({ id: 1 })
      .lean();
    return sendSuccess(res, { toppings }, "Lấy danh sách topping thành công!");
  } catch (err) {
    next(err);
  }
}