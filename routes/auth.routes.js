
const express = require("express");
const authController = require("../controllers/auth.controller");
const { validate, schemas } = require("../middleware/validation");
// const { restrictTo } = require("../middleware/permission");

const router = express.Router();

router.post("/signup", validate(schemas.createUser), authController.signup);
router.post("/login", validate(schemas.login), authController.login);
router.get("/logout", authController.logout);
router.get("/me", authController.protect, authController.getMe);

module.exports = router;


