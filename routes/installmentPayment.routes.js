const express = require("express");
const installmentPaymentController = require("../controllers/installmentPayment.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), installmentPaymentController.getAllInstallmentPayments)
  .post(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), installmentPaymentController.createInstallmentPayment);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), installmentPaymentController.getInstallmentPayment)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), installmentPaymentController.updateInstallmentPayment)
  .delete(restrictTo(roles.ADMIN), installmentPaymentController.deleteInstallmentPayment);

module.exports = router;


