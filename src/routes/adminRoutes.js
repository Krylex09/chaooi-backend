import { Router } from "express";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
import {
  getStats,
  getAllOrders,
  updateOrder,
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct
} from "../controllers/adminController.js";

const router = Router();

router.use(requireAuth, requireAdmin);

router.get("/stats", getStats);
router.get("/orders", getAllOrders);
router.patch("/orders/:orderId", updateOrder);
router.get("/products", getAdminProducts);
router.post("/products", createProduct);
router.patch("/products/:id", updateProduct);
router.delete("/products/:id", deleteProduct);

export default router;