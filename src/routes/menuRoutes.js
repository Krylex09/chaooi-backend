import { Router } from "express";
import { getProducts, getProductById, getToppings } from "../controllers/menuController.js";

const router = Router();

router.get("/products", getProducts);
router.get("/products/:id", getProductById);
router.get("/toppings", getToppings);

export default router;