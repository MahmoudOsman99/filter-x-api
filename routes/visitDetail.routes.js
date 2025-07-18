const express = require("express");
const visitDetailController = require("../controllers/visitDetail.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), visitDetailController.getAllVisitDetails)
  .post(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), visitDetailController.createVisitDetail);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), visitDetailController.getVisitDetail)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), visitDetailController.updateVisitDetail)
  .delete(restrictTo(roles.ADMIN), visitDetailController.deleteVisitDetail);

module.exports = router;


