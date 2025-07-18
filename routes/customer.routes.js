const express = require("express");
const customerController = require("../controllers/customer.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { validate, schemas } = require("../middleware/validation");
const { roles } = require("../config/roles");

const router = express.Router();

router
  .route("/")
  .get(authController.protect, customerController.getAllCustomers)
  .post(
    authController.protect,
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    checkPermission("manage_customers"),
    validate(schemas.createCustomer),
    customerController.createCustomer
  );

router
  .route("/:id")
  .get(
    authController.protect,
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN, roles.CUSTOMER),
    customerController.getCustomer
  )
  .patch(
    authController.protect,
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    validate(schemas.createCustomer),
    customerController.updateCustomer
  )
  .delete(
    authController.protect,
    restrictTo(roles.ADMIN),
    customerController.deleteCustomer
  );

module.exports = router;

