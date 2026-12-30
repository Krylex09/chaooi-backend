import mongoose from "mongoose";

const orderItemToppingSchema = new mongoose.Schema(
  {
    id: String,
    name: String,
    price: Number
  },
  { _id: false }
);

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true },
    image: String,
    isDrink: { type: Boolean, default: true },
    matchaType: { type: String, default: null },
    milkType: { type: String, default: null },
    size: { type: String, default: "M" },
    sugar: { type: String, default: null },
    ice: { type: String, default: null },
    toppings: { type: [orderItemToppingSchema], default: [] },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    deliveryMethod: { type: String, enum: ["ship", "pickup"], required: true },
    address: { type: String, default: "" },
    pickupStore: { type: String, default: "" },
    note: { type: String, default: "" },
    paymentMethod: { type: String, enum: ["cod", "banking"], required: true },
    paymentStatus: { type: String, enum: ["unpaid", "paid"], default: "unpaid" },
    status: {
      type: String,
      enum: ["pending", "preparing", "delivering", "completed", "cancelled"],
      default: "pending"
    },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true },
    shippingFee: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    finalTotal: { type: Number, required: true },
    usedVoucherCode: { type: String, default: null },
    earnedPoints: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);