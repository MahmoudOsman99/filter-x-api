const express = require("express");
const salaryPaymentController = require("../controllers/salaryPayment.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

router.use(authController.protect);
router.use(restrictTo(roles.ADMIN, roles.MANAGER));

router
  .route("/")
  .get(salaryPaymentController.getSalaryPayments)
  .post(salaryPaymentController.createSalaryPayment);

module.exports = router;
