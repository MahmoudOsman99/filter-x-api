const express = require("express");
const installmentController = require("../controllers/installment.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), installmentController.getAllInstallments)
  .post(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), installmentController.createInstallment);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.CLIENT), installmentController.getOneInstallment)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), installmentController.updateInstallment)
  .delete(restrictTo(roles.ADMIN), installmentController.deleteInstallment);

module.exports = router;


