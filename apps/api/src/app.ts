import cors from "cors";
import express, { type Express, type Request, type Response } from "express";
import { getDatabaseStatus } from "./config/db";
import env from "./config/env";
import { HTTP_STATUS } from "./constants/httpStatus";
import { errorHandler } from "./middlewares/errorHandler";
import { notFound } from "./middlewares/notFound";
import { AdminRoutes } from "./modules/admin/admin.route";
import { AiRoutes } from "./modules/ai/ai.route";
import { AnalyticsRoutes } from "./modules/analytics/analytics.route";
import { CategoryRoutes } from "./modules/category/category.route";
import { ListingRoutes } from "./modules/listing/listing.route";
import { NotificationRoutes } from "./modules/notification/notification.route";
import { OrderRoutes } from "./modules/order/order.route";
import { PaymentRoutes } from "./modules/payment/payment.route";
import { ReviewRoutes } from "./modules/review/review.route";
import { SellerApplicationRoutes } from "./modules/sellerApplication/sellerApplication.route";
import { UserRoutes } from "./modules/user/user.route";
import { sendResponse } from "./utils/sendResponse";

const app: Express = express();

const allowedOrigins = Array.from(
  new Set([...env.ALLOWED_ORIGINS, env.WEB_URL])
);
app.use(cors({ origin: allowedOrigins, credentials: true }));

// Stripe webhook needs the RAW request body for signature verification,
// so this parser must be mounted BEFORE express.json().
app.use("/api/payments/webhook", express.raw({ type: "application/json" }));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req: Request, res: Response) => {
  sendResponse(res, {
    statusCode: HTTP_STATUS.OK,
    message: "Bechedaw.com API is running",
  });
});

app.get("/health", (_req: Request, res: Response) => {
  const database = getDatabaseStatus();
  sendResponse(res, {
    statusCode: HTTP_STATUS.OK,
    message: "Health check passed",
    data: {
      status: database === "connected" ? "ok" : "degraded",
      service: "bechedaw-api",
      database,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    },
  });
});

app.use("/api/users", UserRoutes);
app.use("/api/categories", CategoryRoutes);
app.use("/api/listings", ListingRoutes);
app.use("/api/orders", OrderRoutes);
app.use("/api/reviews", ReviewRoutes);
app.use("/api/analytics", AnalyticsRoutes);
app.use("/api/admin", AdminRoutes);
app.use("/api/seller-applications", SellerApplicationRoutes);
app.use("/api/payments", PaymentRoutes);
app.use("/api/notifications", NotificationRoutes);
app.use("/api/ai", AiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
