const express = require("express");
const governorateController = require("../controllers/governorate.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Test route without authentication
router.get("/test", governorateController.getAllGovernoratesSimple);

router
  .route("/")
  .get(authController.protect, governorateController.getAllGovernorates)
  .post(
    authController.protect,
    restrictTo(roles.ADMIN),
    checkPermission("manage_all_data"),
    governorateController.createGovernorate
  );

router
  .route("/:id")
  .get(authController.protect, governorateController.getGovernorate)
  .patch(
    authController.protect,
    restrictTo(roles.ADMIN),
    checkPermission("manage_all_data"),
    governorateController.updateGovernorate
  )
  .delete(
    authController.protect,
    restrictTo(roles.ADMIN),
    checkPermission("manage_all_data"),
    governorateController.deleteGovernorate
  );

module.exports = router;


