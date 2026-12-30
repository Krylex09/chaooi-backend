import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./docs/swagger.js";
import authRoutes from "./routes/authRoutes.js";
import menuRoutes from "./routes/menuRoutes.js";
import rewardRoutes from "./routes/rewardRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { sendSuccess, sendError } from "./utils/response.js";

const app = express();

app.set("trust proxy", 1);
app.use(helmet());

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173,http://localhost:4173")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ""))) {
        return callback(null, true);
      }
      const err = new Error("CORS không cho phép truy cập từ nguồn này!");
      err.status = 403;
      return callback(err);
    },
    credentials: true
  })
);
app.use(express.json({ limit: "1mb" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: 20, // Tối đa 20 lần thử / 15 phút mỗi IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Bạn thao tác quá nhanh, vui lòng thử lại sau 15 phút!"
  }
});

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30, // Tối đa 30 request tạo/tra đơn trong 15 phút
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Hệ thống ghi nhận quá nhiều yêu cầu đặt hàng, vui lòng chờ ít phút!"
  }
});

app.get("/api/health", (req, res) => {
  return sendSuccess(res, { timestamp: new Date().toISOString() }, "Chao oi API đang hoạt động");
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth", authRoutes);
app.use("/api", menuRoutes);
app.use("/api/rewards", rewardRoutes);
app.use("/api/orders", orderLimiter, orderRoutes);
app.use("/api/admin", adminRoutes);

app.use((req, res) => {
  return sendError(res, "Không tìm thấy đường dẫn API", 404);
});

app.use((err, req, res, next) => {
  console.error(err);
  return sendError(res, err.message || "Lỗi máy chủ", err.status || 500);
});

export default app;