import mongoose from "mongoose";

const voucherSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    discountAmount: { type: Number, required: true, min: 0 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    isUsed: { type: Boolean, default: false },
    usedAt: { type: Date, default: null },
    redeemedAt: { type: String, default: () => new Date().toLocaleDateString("vi-VN") }
  },
  { timestamps: true }
);

export default mongoose.model("Voucher", voucherSchema);