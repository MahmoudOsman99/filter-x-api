
const express = require("express");
const invoiceItemController = require("../controllers/invoiceItem.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), invoiceItemController.getAllInvoiceItems)
  .post(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), invoiceItemController.createInvoiceItem);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), invoiceItemController.getInvoiceItem)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), invoiceItemController.updateInvoiceItem)
  .delete(restrictTo(roles.ADMIN), invoiceItemController.deleteInvoiceItem);

module.exports = router;


