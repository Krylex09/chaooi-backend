export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Chao oi. Coffee & Tea API",
    version: "1.0.0",
    description: "Tài liệu API cho hệ thống đặt món, tích điểm đổi thưởng và quản trị quán Chao oi."
  },
  servers: [
    { url: "/api", description: "API Server hiện tại" }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT"
      }
    }
  },
  paths: {
    "/health": {
      get: {
        tags: ["System"],
        summary: "Kiểm tra trạng thái server",
        responses: { 200: { description: "Server đang hoạt động" } }
      }
    },
    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Đăng ký tài khoản mới (tặng 10 điểm)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "phone", "password"],
                properties: {
                  name: { type: "string", example: "Nguyễn Văn A" },
                  email: { type: "string", example: "khach@chaooi.vn" },
                  phone: { type: "string", example: "0901234567" },
                  password: { type: "string", example: "123456" }
                }
              }
            }
          }
        },
        responses: { 201: { description: "Đăng ký thành công" } }
      }
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Đăng nhập lấy JWT",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", example: "khach@chaooi.vn" },
                  password: { type: "string", example: "123456" }
                }
              }
            }
          }
        },
        responses: { 200: { description: "Đăng nhập thành công" } }
      }
    },
    "/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Lấy thông tin tài khoản hiện tại",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: "Thông tin user kèm voucher & đơn hàng" } }
      },
      patch: {
        tags: ["Auth"],
        summary: "Cập nhật tên, SĐT hoặc danh sách địa chỉ đã lưu",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: "Cập nhật hồ sơ thành công" } }
      }
    },
    "/auth/password": {
      patch: {
        tags: ["Auth"],
        summary: "Đổi mật khẩu tài khoản",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: "Đổi mật khẩu thành công" } }
      }
    },
    "/products": {
      get: {
        tags: ["Menu"],
        summary: "Lấy danh sách sản phẩm",
        parameters: [
          { name: "category", in: "query", schema: { type: "string" } },
          { name: "search", in: "query", schema: { type: "string" } }
        ],
        responses: { 200: { description: "Danh sách món đang mở bán" } }
      }
    },
    "/products/{id}": {
      get: {
        tags: ["Menu"],
        summary: "Lấy chi tiết 1 sản phẩm",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { 200: { description: "Chi tiết sản phẩm" } }
      }
    },
    "/toppings": {
      get: {
        tags: ["Menu"],
        summary: "Lấy danh sách topping",
        responses: { 200: { description: "Danh sách topping" } }
      }
    },
    "/rewards": {
      get: {
        tags: ["Rewards"],
        summary: "Lấy danh sách gói đổi thưởng",
        responses: { 200: { description: "Danh sách quà" } }
      }
    },
    "/rewards/redeem": {
      post: {
        tags: ["Rewards"],
        summary: "Đổi điểm lấy voucher",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["rewardId"],
                properties: { rewardId: { type: "string", example: "rw-1" } }
              }
            }
          }
        },
        responses: { 201: { description: "Đổi voucher thành công" } }
      }
    },
    "/orders": {
      post: {
        tags: ["Orders"],
        summary: "Tạo đơn hàng (server tự tính giá & cộng điểm nếu có JWT)",
        security: [{ bearerAuth: [] }, {}],
        responses: { 201: { description: "Đặt hàng thành công" } }
      }
    },
    "/orders/track": {
      get: {
        tags: ["Orders"],
        summary: "Tra cứu đơn hàng cho khách vãng lai (theo mã đơn + SĐT)",
        parameters: [
          { name: "orderId", in: "query", required: true, schema: { type: "string", example: "ORD-12345678" } },
          { name: "phone", in: "query", required: true, schema: { type: "string", example: "0901234567" } }
        ],
        responses: { 200: { description: "Thông tin & tiến trình đơn hàng" } }
      }
    },
    "/orders/my": {
      get: {
        tags: ["Orders"],
        summary: "Lấy lịch sử đơn hàng của tôi",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: "Danh sách đơn hàng" } }
      }
    },
    "/admin/stats": {
      get: {
        tags: ["Admin"],
        summary: "[Admin] Thống kê doanh thu, đơn chờ xử lý và top 5 món bán chạy",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: "Số liệu thống kê" } }
      }
    },
    "/admin/orders": {
      get: {
        tags: ["Admin"],
        summary: "[Admin] Lấy toàn bộ đơn hàng",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "status", in: "query", schema: { type: "string" } }],
        responses: { 200: { description: "Danh sách đơn hàng" } }
      }
    },
    "/admin/orders/{orderId}": {
      patch: {
        tags: ["Admin"],
        summary: "[Admin] Cập nhật trạng thái đơn hoặc thanh toán",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "orderId", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  status: { type: "string", enum: ["pending", "preparing", "delivering", "completed", "cancelled"] },
                  paymentStatus: { type: "string", enum: ["unpaid", "paid"] }
                }
              }
            }
          }
        },
        responses: { 200: { description: "Cập nhật thành công" } }
      }
    },
    "/admin/products": {
      get: {
        tags: ["Admin"],
        summary: "[Admin] Lấy toàn bộ thực đơn (kể cả món tạm hết)",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: "Danh sách sản phẩm" } }
      },
      post: {
        tags: ["Admin"],
        summary: "[Admin] Thêm món mới vào thực đơn",
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: "Thêm món thành công" } }
      }
    },
    "/admin/products/{id}": {
      patch: {
        tags: ["Admin"],
        summary: "[Admin] Bật/tắt còn hàng hoặc sửa giá/thông tin món",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  isAvailable: { type: "boolean" },
                  isBestSeller: { type: "boolean" },
                  priceM: { type: "number" },
                  priceL: { type: "number", nullable: true },
                  name: { type: "string" },
                  enName: { type: "string" },
                  category: { type: "string" },
                  description: { type: "string" },
                  image: { type: "string" }
                }
              }
            }
          }
        },
        responses: { 200: { description: "Cập nhật thành công" } }
      }
    }
  }
};