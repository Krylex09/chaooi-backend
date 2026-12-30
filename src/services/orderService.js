import Product from "../models/Product.js";
import Topping from "../models/Topping.js";
import Voucher from "../models/Voucher.js";
import User from "../models/User.js";
import Order from "../models/Order.js";

const MILK_SURCHARGE = {
  "Sữa Oatside": 0,
  "Sữa Tươi": 0,
  "Sữa Meiji": 5000,
  "Sữa Gấu": 5000
};

export async function createOrder({ user, payload }) {
  const {
    customerName,
    phone,
    deliveryMethod,
    address = "",
    pickupStore = "",
    note = "",
    paymentMethod = "cod",
    items = [],
    usedVoucherCode = null
  } = payload;

  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error("Giỏ hàng đang trống!");
    err.status = 400;
    throw err;
  }

  // 1. Tra giá gốc món & topping từ MongoDB
  const productIds = [...new Set(items.map((i) => i.id || i.productId))];
  const toppingIds = [
    ...new Set(items.flatMap((i) => (i.toppings || []).map((t) => t.id)))
  ];

  const [dbProducts, dbToppings] = await Promise.all([
    Product.find({ id: { $in: productIds } }).lean(),
    Topping.find({ id: { $in: toppingIds } }).lean()
  ]);

  const productMap = new Map(dbProducts.map((p) => [p.id, p]));
  const toppingMap = new Map(dbToppings.map((t) => [t.id, t]));

  let subtotal = 0;
  const verifiedItems = [];

  for (const item of items) {
    const pid = item.id || item.productId;
    const product = productMap.get(pid);
    if (!product || product.isAvailable === false) {
      const err = new Error(`Món "${item.name || pid}" hiện không khả dụng!`);
      err.status = 400;
      throw err;
    }

    const isDrink = product.isDrink !== false;
    const size = isDrink && item.size === "L" && product.priceL !== null ? "L" : "M";
    const quantity = Math.max(1, parseInt(item.quantity, 10) || 1);

    let basePrice = size === "L" && product.priceL !== null ? product.priceL : product.priceM;
    let verifiedMatchaType = null;

    if (isDrink && product.matchaVariants?.length) {
      const variant =
        product.matchaVariants.find((v) => v.name === item.matchaType) ||
        product.matchaVariants[0];
      basePrice = size === "L" ? variant.priceL : variant.priceM;
      verifiedMatchaType = variant.name;
    }

    const verifiedMilkType = isDrink && product.milkOptions ? item.milkType || "Sữa Oatside" : null;
    const milkSurcharge = verifiedMilkType ? MILK_SURCHARGE[verifiedMilkType] || 0 : 0;

    const verifiedToppings = [];
    let toppingTotal = 0;
    if (isDrink && Array.isArray(item.toppings)) {
      for (const tp of item.toppings) {
        const dbTp = toppingMap.get(tp.id);
        if (dbTp) {
          verifiedToppings.push({ id: dbTp.id, name: dbTp.name, price: dbTp.price });
          toppingTotal += dbTp.price;
        }
      }
    }

    const unitPrice = basePrice + milkSurcharge + toppingTotal;
    subtotal += unitPrice * quantity;

    verifiedItems.push({
      productId: product.id,
      name: product.name,
      image: product.image,
      isDrink,
      matchaType: verifiedMatchaType,
      milkType: verifiedMilkType,
      size: isDrink ? size : null,
      sugar: isDrink ? item.sugar : null,
      ice: isDrink ? item.ice : null,
      toppings: verifiedToppings,
      unitPrice,
      quantity
    });
  }

  // 2. Phí ship & kiểm tra voucher chưa dùng của chính user
  const shippingFee = deliveryMethod === "ship" ? 15000 : 0;
  let discount = 0;
  let appliedCode = null;

  if (usedVoucherCode && user) {
    const voucher = await Voucher.findOne({
      code: usedVoucherCode.trim().toUpperCase(),
      userId: user._id,
      isUsed: false
    });

    if (!voucher) {
      const err = new Error("Mã giảm giá không hợp lệ hoặc đã được sử dụng!");
      err.status = 400;
      throw err;
    }
    if (subtotal < voucher.minOrderAmount) {
      const err = new Error(
        `Mã ${voucher.code} chỉ áp dụng cho đơn từ ${voucher.minOrderAmount.toLocaleString("vi-VN")}đ!`
      );
      err.status = 400;
      throw err;
    }

    discount = voucher.discountAmount;
    appliedCode = voucher.code;
    voucher.isUsed = true;
    voucher.usedAt = new Date();
    await voucher.save();
  }

  const finalTotal = Math.max(0, subtotal + shippingFee - discount);
  const earnedPoints = user ? Math.floor(finalTotal / 5000) : 0;

  // 3. Lưu đơn hàng với snapshot giá đã xác thực
  const order = await Order.create({
    orderId: `ORD-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 90)}`,
    userId: user?._id || null,
    customerName: customerName.trim(),
    phone: phone.trim(),
    deliveryMethod,
    address: deliveryMethod === "ship" ? address.trim() : pickupStore,
    pickupStore,
    note: note.trim(),
    paymentMethod,
    items: verifiedItems,
    subtotal,
    shippingFee,
    discount,
    finalTotal,
    usedVoucherCode: appliedCode,
    earnedPoints
  });

  // 4. Cộng điểm (1 điểm / 5.000đ) & cập nhật tối đa 5 địa chỉ gần nhất
  if (user) {
    const cleanAddr = address.trim();
    const nextAddresses =
      deliveryMethod === "ship" && cleanAddr
        ? [
            cleanAddr,
            ...(user.savedAddresses || []).filter(
              (a) => a.toLowerCase() !== cleanAddr.toLowerCase()
            )
          ].slice(0, 5)
        : user.savedAddresses || [];

    await User.findByIdAndUpdate(user._id, {
      $inc: { points: earnedPoints },
      $set: { savedAddresses: nextAddresses }
    });
  }

  return {
    ...order.toObject(),
    date: new Date(order.createdAt).toLocaleString("vi-VN")
  };
}