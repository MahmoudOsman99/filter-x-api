const express = require("express");
const clientRequestController = require("../controllers/clientRequest.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.CLIENT), clientRequestController.getAllClientRequests)
  .post(restrictTo(roles.CLIENT), clientRequestController.createClientRequest);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN, roles.CLIENT), clientRequestController.getClientRequest)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), clientRequestController.updateClientRequest)
  .delete(restrictTo(roles.ADMIN), clientRequestController.deleteClientRequest);

module.exports = router;


