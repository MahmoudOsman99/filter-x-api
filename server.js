require("dotenv").config();
const morgan = require('morgan');
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { sequelize, syncDatabase } = require("./models");
const logger = require("./utils/logger");
const { requestLogger, detailedRequestLogger } = require("./middleware/requestLogger");
const errorHandler = require("./middleware/errorHandler");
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
// const dueVisitsRoutes = require("./routes/dueVisits.routes");
const dueVisitsRoutes = require("./routes/dueVisits.routes");
const supplierRoutes = require("./routes/supplier.routes");
const adminRoutes = require("./routes/admin.routes");
const homeScreenRoutes = require("./routes/homeScreen.routes");
const notificationRoutes = require("./routes/notification.routes");
const expenseRoutes = require("./routes/expense.routes");
const app = express();
const PORT = process.env.PORT || 3000;

// Import admin controller for system-wide middleware
const adminController = require("./controllers/admin.controller");
const securityService = require("./services/securityService");

// Security middleware
app.use(helmet({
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
    preload: true
  }
}));

// Apply maintenance mode check to all routes
app.use(adminController.checkMaintenanceMode);

// Apply comprehensive security validation
app.use(securityService.validateRequest.bind(securityService));

// Using morgan to log the requestes
app.use(morgan('dev'));

// Rate limiting with enhanced security
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    status: 'error',
    message: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for admin emergency actions
    return req.path.includes('/admin/system/action') && req.user?.role === 'admin';
  }
});

// Stricter rate limiting for admin routes
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit admin routes to 50 requests per windowMs
  message: {
    status: 'error', 
    message: 'Admin rate limit exceeded. Please slow down.',
    retryAfter: '15 minutes'
  }
});

app.use('/api/', limiter);
app.use('/api/v1/admin/', adminLimiter);

// Logging middleware
app.use(requestLogger);
if (process.env.NODE_ENV === 'development') {
  app.use(detailedRequestLogger);
}

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.get("/", (req, res) => {
  res.send("Filter-X API is running!");
});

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
app.use("/api/v1/suppliers", supplierRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/home", homeScreenRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/expenses", expenseRoutes);

// Error handling middleware
app.use(errorHandler);

// Start the server and sync database
const startServer = async () => {
  try {
    // logger.info('🚀 Starting Filter-X API Server...');
    
    await syncDatabase();
    // logger.info('✅ Database synchronized successfully');
    
    app.listen(PORT, () => {
      // logger.info(`🌟 Server running on port ${PORT}`);
      // logger.info(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
      // logger.info(`🔗 API Base URL: http://localhost:${PORT}/api/v1`);
      console.log(`server is running on http://localhost:${PORT}/api/v1`);
    });
  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};


// const crypto = require('crypto');
// const userId = 1; // your admin user id
// const action = 'emergency_stop'; // or 'emergency_stop', etc.
// const timeWindow = Math.floor(Date.now() / 300000);
// const confirmationToken = crypto.createHash('sha256')
//   .update(`${userId}:${action}:${timeWindow}`)
//   .digest('hex');
// console.log(confirmationToken);

startServer();