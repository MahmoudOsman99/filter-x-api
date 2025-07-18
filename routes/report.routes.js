const express = require("express");
const reportController = require("../controllers/report.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);
router.use(restrictTo(roles.ADMIN, roles.MANAGER)); // Only Admins and Managers can access reports

router.get("/customer-report", reportController.generateCustomerReport);
router.get("/technician-performance-report", reportController.generateTechnicianPerformanceReport);
router.get("/installment-report", reportController.generateInstallmentReport);
router.get("/stock-report", reportController.generateStockReport);

module.exports = router;


