const express = require("express");
const technicianCommissionController = require("../controllers/technicianCommission.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianCommissionController.getAllTechnicianCommissions)
  .post(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianCommissionController.createTechnicianCommission);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianCommissionController.getTechnicianCommissionById)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianCommissionController.updateTechnicianCommission)
  .delete(restrictTo(roles.ADMIN), technicianCommissionController.deleteTechnicianCommission);

router
  .route("/:id/payments")
  .get(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    technicianCommissionController.getCommissionPayments
  )
  .post(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    technicianCommissionController.createCommissionPayment
  );

  router.route("/:id/mark-as-paid")
  .post(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    technicianCommissionController.markCommissionAsPaid
  );
  router.route("/summary/total")
  .get(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    technicianCommissionController.getSummaryTechnicianCommissions
  );

module.exports = router;


