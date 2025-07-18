const express = require("express");
const dailyAssignmentController = require("../controllers/dailyAssignment.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), dailyAssignmentController.getAllDailyAssignments)
  .post(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), dailyAssignmentController.createDailyAssignment);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), dailyAssignmentController.getDailyAssignment)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), dailyAssignmentController.updateDailyAssignment)
  .delete(restrictTo(roles.ADMIN), dailyAssignmentController.deleteDailyAssignment);

module.exports = router;


