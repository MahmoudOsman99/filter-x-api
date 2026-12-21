const express = require("express");
const dueInstallmentVisitsController = require("../controllers/dueInstallmentVisits.controller");
const dueCandleVisits = require("../controllers/dueTechnicalVisits.controller");
const authController = require("../controllers/auth.controller");
const technicalVisitController = require("../controllers/technicalVisit.controller");
const { restrictTo } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// حماية جميع المسارات - يجب تسجيل الدخول
router.use(authController.protect);

// مسارات الزيارات المستحقة للشمعات
router
  .route("/due-candle-visits")
  .get(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    dueCandleVisits.getDueCandleVisits
  );
router
  .route("/create-candle-visits")
  .post(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    technicalVisitController.createTechnicalVisit
  );

router
  .route("/done-candle-visits")
  .get(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    dueCandleVisits.getDoneCandleVisits
  );

// مسارات الأقساط المستحقة
router
  .route("/due-installments")
  .get(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    dueInstallmentVisitsController.getDueInstallments
  );
router
  .route("/collected-installments")
  .get(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    dueInstallmentVisitsController.getCollectedInstallments
  );

// مسار الملخص الشامل
router
  .route("/due-summary")
  .get(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    dueInstallmentVisitsController.getDueSummary
  );

// // إنشاء زيارة فنية تلقائية للشمعات المستحقة
// router.post("/automatic-candle-visit",
//   restrictTo("admin", "technician"),
//   dueVisitsController.createAutomaticCandleVisit
// );

// // إنشاء تذكير للقسط المستحق
// router.post("/installment-reminder",
//   restrictTo("admin", "collector"),
//   dueVisitsController.createInstallmentReminder
// );

module.exports = router;
