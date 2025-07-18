const express = require("express");
const commissionSettingController = require("../controllers/commissionSetting.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER), commissionSettingController.getAllCommissionSettings)
  .post(restrictTo(roles.ADMIN, roles.MANAGER), commissionSettingController.createCommissionSetting);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER), commissionSettingController.getCommissionSetting)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER), commissionSettingController.updateCommissionSetting)
  .delete(restrictTo(roles.ADMIN), commissionSettingController.deleteCommissionSetting);

module.exports = router;


