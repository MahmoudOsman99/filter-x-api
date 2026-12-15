const express = require("express");
const dailyAssignmentController = require("../controllers/dailyAssignment.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), dailyAssignmentController.getAllDailyAssignments)
  .post(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), dailyAssignmentController.createDailyAssignment);

router
  .route("/review/technical-visits")
  .get(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    dailyAssignmentController.getTechnicalVisitAssignmentsForReview
  );

router
  .route("/review/technical-visits/:id/approve")
  .post(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    dailyAssignmentController.approveTechnicalVisitAssignment
  );

router
  .route("/review/technical-visits/:id/reject")
  .post(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    dailyAssignmentController.rejectTechnicalVisitAssignment
  );

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), dailyAssignmentController.getDailyAssignment)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), dailyAssignmentController.updateDailyAssignment)
  .delete(restrictTo(roles.ADMIN), dailyAssignmentController.deleteDailyAssignment);

// create route for technician to get his assignments only
router
  .route("/technician/assignments")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), dailyAssignmentController.getTechnicianAssignments);

// create route for technician to update assignment status only
router
  .route("/technician/assignment/:id/status")
  .patch(
    restrictTo(roles.TECHNICIAN),
    dailyAssignmentController.updateAssignmentStatus
  );

module.exports = router;


