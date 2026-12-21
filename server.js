require("dotenv").config();
const morgan = require("morgan");
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { syncDatabase } = require("./models");
const logger = require("./utils/logger");
const { requestLogger, detailedRequestLogger } = require("./middleware/requestLogger");
const errorHandler = require("./middleware/errorHandler");

// Routes
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const governorateRoutes = require("./routes/governorate.routes");
const clientRoutes = require("./routes/client.routes");
const clientPortalRoutes = require("./routes/clientPortal.routes");
const technicianRoutes = require("./routes/technician.routes");
const filterRoutes = require("./routes/filter.routes");
const candleTypeRoutes = require("./routes/candleType.routes");
const sparePartRoutes = require("./routes/sparePart.routes");
const productRoutes = require("./routes/product.routes");
const purchaseReceiptRoutes = require("./routes/purchaseReceipt.routes");
const installmentRoutes = require("./routes/installment.routes");
const installmentPaymentRoutes = require("./routes/installmentPayment.routes");
const salaryPaymentRoutes = require("./routes/salaryPayment.routes");
const technicalVisitRoutes = require("./routes/technicalVisit.routes");
const visitDetailRoutes = require("./routes/visitDetail.routes");
const invoiceRoutes = require("./routes/invoice.routes");
const invoiceItemRoutes = require("./routes/invoiceItem.routes");
const commissionSettingRoutes = require("./routes/commissionSetting.routes");
const technicianCommissionRoutes = require("./routes/technicianCommission.routes");
const dailyAssignmentRoutes = require("./routes/dailyAssignment.routes");
const visitRatingRoutes = require("./routes/visitRating.routes");
const clientRequestRoutes = require("./routes/clientRequest.routes");
const technicianDailySummaryRoutes = require("./routes/technicianDailySummary.routes");
const reportRoutes = require("./routes/report.routes");
const dueVisitsRoutes = require("./routes/dueVisits.routes");
const clientFilterScheduleRoutes = require("./routes/clientFilterSchedule.routes");
const supplierRoutes = require("./routes/supplier.routes");
const adminRoutes = require("./routes/admin.routes");
const homeScreenRoutes = require("./routes/homeScreen.routes");
const notificationRoutes = require("./routes/notification.routes");
const expenseRoutes = require("./routes/expense.routes");

const app = express();
const PORT = process.env.PORT || 3000;

const adminController = require("./controllers/admin.controller");
const securityService = require("./services/securityService");

// 1. Security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  })
);

// 2. Body parsers BEFORE security validation & maintenance checks
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// 3. Maintenance mode & security validation
app.use(adminController.checkMaintenanceMode);
app.use(securityService.validateRequest.bind(securityService));

// 4. Logging middleware
app.use(morgan("dev"));
app.use(requestLogger);
if (process.env.NODE_ENV === "development") {
  app.use(detailedRequestLogger);
}

// 5. Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    status: "error",
    message: "Too many requests from this IP, please try again later.",
    retryAfter: "15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: {
    status: "error",
    message: "Admin rate limit exceeded. Please slow down.",
    retryAfter: "15 minutes",
  },
});

app.use("/api/", limiter);
app.use("/api/v1/admin/", adminLimiter);

// 6. Health / root route
app.get("/", (req, res) => {
  res.send("Filter-X API is running!");
});

// 7. API v1 routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/governorates", governorateRoutes);
app.use("/api/v1/clients", clientRoutes);
app.use("/api/v1/client-portal", clientPortalRoutes);
app.use("/api/v1/technicians", technicianRoutes);
app.use("/api/v1/filters", filterRoutes);
app.use("/api/v1/candles", candleTypeRoutes);
app.use("/api/v1/spare-parts", sparePartRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/purchase-receipts", purchaseReceiptRoutes);
app.use("/api/v1/installments", installmentRoutes);
app.use("/api/v1/installment-payments", installmentPaymentRoutes);
app.use("/api/v1/salary-payments", salaryPaymentRoutes);
app.use("/api/v1/technical-visits", technicalVisitRoutes);
app.use("/api/v1/visit-details", visitDetailRoutes);
app.use("/api/v1/invoices", invoiceRoutes);
app.use("/api/v1/invoice-items", invoiceItemRoutes);
app.use("/api/v1/commission-settings", commissionSettingRoutes);
app.use("/api/v1/technician-commissions", technicianCommissionRoutes);
app.use("/api/v1/daily-assignments", dailyAssignmentRoutes);
app.use("/api/v1/visit-ratings", visitRatingRoutes);
app.use("/api/v1/client-requests", clientRequestRoutes);
app.use("/api/v1/technician-daily-summaries", technicianDailySummaryRoutes);
app.use("/api/v1/reports", reportRoutes);
app.use("/api/v1/due-visits", dueVisitsRoutes);
app.use("/api/v1/client-filter-schedule", clientFilterScheduleRoutes);
app.use("/api/v1/suppliers", supplierRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/home", homeScreenRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/expenses", expenseRoutes);

// 8. 404 handler
app.use((req, res) => {
  res.status(404).json({
    status: "error",
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// 9. Error handling middleware
app.use(errorHandler);

const startServer = async () => {
  try {
    await syncDatabase();
    app.listen(PORT, () => {
      logger.info(`Server running on http://localhost:${PORT}/api/v1`);
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();