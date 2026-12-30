import User from "../models/User.js";
import Voucher from "../models/Voucher.js";

export const REWARDS_CATALOG = [
  {
    id: "rw-1",
    title: "Voucher giảm 15.000đ",
    pointsCost: 30,
    discountAmount: 15000,
    minOrderAmount: 50000,
    codePrefix: "CHAOOI15K",
    description: "Áp dụng cho mọi đơn hàng đồ uống và bánh từ 50.000đ.",
    image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400&q=80"
  },
  {
    id: "rw-2",
    title: "Voucher giảm 30.000đ",
    pointsCost: 60,
    discountAmount: 30000,
    minOrderAmount: 100000,
    codePrefix: "CHAOOI30K",
    description: "Áp dụng cho hóa đơn từ 100.000đ khi đặt giao hàng hoặc tại quán.",
    image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80"
  },
  {
    id: "rw-3",
    title: "Miễn phí 1 Bánh Croissant",
    pointsCost: 80,
    discountAmount: 42000,
    minOrderAmount: 0,
    codePrefix: "FREEBANH",
    description: "Đổi lấy mã giảm tương đương 1 bánh Croissant Trứng Muối.",
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400&q=80"
  }
];

export async function redeemUserReward(userId, rewardId) {
  const reward = REWARDS_CATALOG.find((r) => r.id === rewardId);
  if (!reward) {
    const err = new Error("Gói đổi thưởng không tồn tại!");
    err.status = 404;
    throw err;
  }

  // Trừ điểm nguyên tử: chỉ thành công nếu points >= pointsCost
  const updatedUser = await User.findOneAndUpdate(
    { _id: userId, points: { $gte: reward.pointsCost } },
    { $inc: { points: -reward.pointsCost } },
    { new: true }
  );

  if (!updatedUser) {
    const err = new Error("Bạn chưa đủ điểm để đổi quà này!");
    err.status = 400;
    throw err;
  }

  const randomSuffix = Math.floor(100 + Math.random() * 900);
  const voucher = await Voucher.create({
    code: `${reward.codePrefix}-${randomSuffix}-${Date.now().toString().slice(-3)}`,
    userId,
    title: reward.title,
    discountAmount: reward.discountAmount,
    minOrderAmount: reward.minOrderAmount
  });

  return { voucher, points: updatedUser.points };
}