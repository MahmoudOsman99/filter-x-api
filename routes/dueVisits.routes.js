const express = require("express");
// const dueVisitsController = require("../controllers/dueVisits.controller");
const dueVisitsController = require("../controllers/dueVisits.sequelize.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo } = require("../middleware/permission");

const router = express.Router();

// حماية جميع المسارات - يجب تسجيل الدخول
router.use(authController.protect);

// مسارات الزيارات المستحقة للشمعات
router.get("/due-candle-visits", dueVisitsController.getDueCandleVisits);

// مسارات الأقساط المستحقة
router.get("/due-installments", dueVisitsController.getDueInstallments);

// مسار الملخص الشامل
router.get("/due-summary", dueVisitsController.getDueSummary);

// إنشاء زيارة فنية تلقائية للشمعات المستحقة
router.post("/automatic-candle-visit", 
  restrictTo("admin", "technician"),
  dueVisitsController.createAutomaticCandleVisit
);

// إنشاء تذكير للقسط المستحق
router.post("/installment-reminder",
  restrictTo("admin", "collector"),
  dueVisitsController.createInstallmentReminder
);

module.exports = router;

