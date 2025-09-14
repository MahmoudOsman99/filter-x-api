const express = require("express");
const supplierController = require("../controllers/supplier.controller");
// const { protect, restrictTo } = require("../middleware/auth");
const { restrictTo, checkPermission } = require("../middleware/permission");
const authController = require("../controllers/auth.controller");

const router = express.Router();
router.use(authController.protect);

// حماية جميع المسارات
router.use(authController.protect);
const { roles } = require("../config/roles");

// Protect all routes after this middleware

// مسارات الموردين
router
  .route("/")
  .get(supplierController.getAllSuppliers)
  .post(restrictTo(roles.ADMIN, roles.MANAGER), supplierController.createSupplier);

router
  .route("/:id")
  .get(supplierController.getSupplier)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER), supplierController.updateSupplier)
  .delete(restrictTo(roles.ADMIN), supplierController.deleteSupplier);

module.exports = router;

