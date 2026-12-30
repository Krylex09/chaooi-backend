import { REWARDS_CATALOG, redeemUserReward } from "../services/rewardService.js";
import { sendSuccess, sendError } from "../utils/response.js";

export function listRewards(req, res) {
  return sendSuccess(res, { rewards: REWARDS_CATALOG }, "Lấy danh sách quà thành công!");
}

export async function redeemReward(req, res, next) {
  try {
    const { rewardId } = req.body;
    if (!rewardId) {
      return sendError(res, "Thiếu mã gói quà (rewardId)!", 400);
    }

    const result = await redeemUserReward(req.user._id, rewardId);
    return sendSuccess(
      res,
      result,
      `Đổi thành công! Mã của bạn là ${result.voucher.code}`,
      201
    );
  } catch (err) {
    next(err);
  }
}