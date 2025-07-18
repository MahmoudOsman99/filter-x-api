const express = require("express");
const filterController = require("../controllers/filter.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), filterController.getAllFilters)
  .post(restrictTo(roles.ADMIN, roles.MANAGER), filterController.createFilter);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), filterController.getFilter)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER), filterController.updateFilter)
  .delete(restrictTo(roles.ADMIN), filterController.deleteFilter);

module.exports = router;


