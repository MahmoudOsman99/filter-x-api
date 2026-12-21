const express = require("express");
const router = express.Router();
const purchaseReceiptController = require("../controllers/purchaseReceipt.controller");
// const { authenticate, authorize } = require("../middleware/auth");

const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

// router.use(authenticate);
router.use(authController.protect);
router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), purchaseReceiptController.list)
  .post(restrictTo(roles.ADMIN, roles.MANAGER), purchaseReceiptController.create);

router
.route("/:id")
.get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), purchaseReceiptController.getById)

module.exports = router;