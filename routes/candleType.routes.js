const express = require("express");
const candleTypeController = require("../controllers/candleType.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), candleTypeController.getAllCandleTypes)
  .post(restrictTo(roles.ADMIN, roles.MANAGER), candleTypeController.createCandleType);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), candleTypeController.getCandleType)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER), candleTypeController.updateCandleType)
  .delete(restrictTo(roles.ADMIN), candleTypeController.deleteCandleType);

module.exports = router;


