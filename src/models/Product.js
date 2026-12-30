import mongoose from "mongoose";

const matchaVariantSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    priceM: { type: Number, required: true },
    priceL: { type: Number, required: true }
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    enName: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    priceM: { type: Number, required: true, min: 0 },
    priceL: { type: Number, default: null },
    isDrink: { type: Boolean, default: true },
    milkOptions: { type: Boolean, default: false },
    matchaVariants: { type: [matchaVariantSchema], default: undefined },
    image: { type: String, required: true },
    description: { type: String, default: "" },
    isBestSeller: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model("Product", productSchema);