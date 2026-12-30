import { Router } from "express";
import {
  register,
  login,
  getMe,
  updateMe,
  changePassword
} from "../controllers/authController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", requireAuth, getMe);
router.patch("/me", requireAuth, updateMe);
router.patch("/password", requireAuth, changePassword);

export default router;