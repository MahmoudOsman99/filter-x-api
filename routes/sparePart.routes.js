const express = require("express");
const sparePartController = require("../controllers/sparePart.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), sparePartController.getAllSpareParts)
  .post(restrictTo(roles.ADMIN, roles.MANAGER), sparePartController.createSparePart);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), sparePartController.getSparePart)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER), sparePartController.updateSparePart)
  .delete(restrictTo(roles.ADMIN), sparePartController.deleteSparePart);

module.exports = router;


