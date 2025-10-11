const express = require("express");
const clientController = require("../controllers/client.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { validate, schemas } = require("../middleware/validation");
const { roles } = require("../config/roles");

const router = express.Router();

router
  .route("/")
  .get(authController.protect, restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), clientController.getAllClients)
  .post(
    authController.protect,
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    checkPermission("manage_clients"),
    validate(schemas.createClient),
    clientController.createClient
  );

router
  .route("/:id")
  .get(
    authController.protect,
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN, roles.CLIENT),
    clientController.getClient
  )
  .patch(
    authController.protect,
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    validate(schemas.createClient),
    clientController.updateClient
  )
  .delete(
    authController.protect,
    restrictTo(roles.ADMIN),
    clientController.deleteClient
  );

  // create a route for updating client location
router
  .route("/:id/location")
  .patch(
    authController.protect,
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN, roles.CLIENT),
    validate(schemas.updateClientLocationSchema),
    clientController.updateClientLocation
  );

module.exports = router;

