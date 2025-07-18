const express = require("express");
const technicianController = require("../controllers/technician.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianController.getAllTechnicians)
  .post(restrictTo(roles.ADMIN, roles.MANAGER), technicianController.createTechnician);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), technicianController.getTechnician)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER), technicianController.updateTechnician)
  .delete(restrictTo(roles.ADMIN), technicianController.deleteTechnician);

module.exports = router;


