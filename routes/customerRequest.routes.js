const express = require("express");
const customerRequestController = require("../controllers/customerRequest.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.CUSTOMER), customerRequestController.getAllCustomerRequests)
  .post(restrictTo(roles.CUSTOMER), customerRequestController.createCustomerRequest);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN, roles.CUSTOMER), customerRequestController.getCustomerRequest)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), customerRequestController.updateCustomerRequest)
  .delete(restrictTo(roles.ADMIN), customerRequestController.deleteCustomerRequest);

module.exports = router;


