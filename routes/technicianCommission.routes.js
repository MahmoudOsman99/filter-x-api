const express = require("express");
const technicianCommissionController = require("../controllers/technicianCommission.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianCommissionController.getAllTechnicianCommissions)
  .post(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianCommissionController.createTechnicianCommission);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianCommissionController.getTechnicianCommission)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianCommissionController.updateTechnicianCommission)
  .delete(restrictTo(roles.ADMIN), technicianCommissionController.deleteTechnicianCommission);

module.exports = router;


