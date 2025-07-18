const express = require("express");
const technicianDailySummaryController = require("../controllers/technicianDailySummary.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianDailySummaryController.getAllTechnicianDailySummaries)
  .post(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianDailySummaryController.createTechnicianDailySummary);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianDailySummaryController.getTechnicianDailySummary)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicianDailySummaryController.updateTechnicianDailySummary)
  .delete(restrictTo(roles.ADMIN), technicianDailySummaryController.deleteTechnicianDailySummary);

module.exports = router;


