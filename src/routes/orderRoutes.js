import { Router } from "express";
import { placeOrder, getMyOrders, trackOrder } from "../controllers/orderController.js";
import { requireAuth, optionalAuth } from "../middlewares/auth.js";

const router = Router();

router.post("/", optionalAuth, placeOrder);
router.get("/track", trackOrder);
router.get("/my", requireAuth, getMyOrders);

export default router;