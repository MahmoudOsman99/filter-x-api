const express = require("express");
const installmentPaymentService = require("../controllers/installmentPayment.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), installmentPaymentService.getAllInstallmentPayments)
  .post(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), installmentPaymentService.createInstallmentPayment);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), installmentPaymentService.getInstallmentPayment)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), installmentPaymentService.updateInstallmentPayment)
  .delete(restrictTo(roles.ADMIN), installmentPaymentService.deleteInstallmentPayment);

module.exports = router;


