const express = require("express");
const visitRatingController = require("../controllers/visitRating.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), visitRatingController.getAllVisitRatings)
  .post(restrictTo(roles.CUSTOMER), visitRatingController.createVisitRating);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN, roles.CUSTOMER), visitRatingController.getVisitRating)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.CUSTOMER), visitRatingController.updateVisitRating)
  .delete(restrictTo(roles.ADMIN), visitRatingController.deleteVisitRating);

module.exports = router;


