import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Product from "../models/Product.js";
import Topping from "../models/Topping.js";
import { products, toppingsList } from "../../../chaooi-coffee-shop/src/data/products.js";

async function seed() {
  try {
    await connectDB();

    // 1. Seed sản phẩm (upsert theo id để chạy lại không bị trùng)
    const productOps = products.map((item) => ({
      updateOne: {
        filter: { id: item.id },
        update: { $set: item },
        upsert: true
      }
    }));
    await Product.bulkWrite(productOps);

    // 2. Seed topping
    const toppingOps = toppingsList.map((tp) => ({
      updateOne: {
        filter: { id: tp.id },
        update: { $set: tp },
        upsert: true
      }
    }));
    await Topping.bulkWrite(toppingOps);

    console.log(`Đã seed thành công ${products.length} sản phẩm và ${toppingsList.length} topping!`);
  } catch (err) {
    console.error("Lỗi khi seed dữ liệu:", err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();