import { Router } from "express";
import { listRewards, redeemReward } from "../controllers/rewardController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.get("/", listRewards);
router.post("/redeem", requireAuth, redeemReward);

export default router;