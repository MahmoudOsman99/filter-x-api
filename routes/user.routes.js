const express = require("express");
const userController = require("../controllers/user.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

// User profile route - accessible by all authenticated users
router.get("/user-profile", userController.getMe);

// Only admin can access these routes
router.use(restrictTo(roles.ADMIN));

router
  .route("/")
  .get(restrictTo(roles.ADMIN),userController.getAllUsers)
  .post(restrictTo(roles.ADMIN), userController.createUser);

router
  .route("/:id")
  .get( userController.getUser)
  .patch(restrictTo(roles.ADMIN), userController.updateUser)
  .delete(restrictTo(roles.ADMIN), userController.deleteUser);

module.exports = router;


