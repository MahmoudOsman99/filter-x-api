const express = require("express");
const invoiceController = require("../controllers/invoice.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), invoiceController.getAllInvoices)
  .post(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), invoiceController.createInvoice);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), invoiceController.getInvoice)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), invoiceController.updateInvoice)
  .delete(restrictTo(roles.ADMIN), invoiceController.deleteInvoice);

module.exports = router;


