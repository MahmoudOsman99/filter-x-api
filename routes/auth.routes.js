
const express = require("express");
const authController = require("../controllers/auth.controller");
const { validate, schemas } = require("../middleware/validation");
// const { restrictTo } = require("../middleware/permission");

const router = express.Router();

// Authentication routes
router.post("/signup", validate(schemas.createUser), authController.signup);
router.post("/login", validate(schemas.login), authController.login);
router.get("/logout", authController.logout);
router.get("/me", authController.protect, authController.getMe);

// Refresh token routes
router.post("/refresh-token", authController.refreshToken);
// Token revocation routes
router.post("/revoke-token", authController.revokeToken);
router.post("/revoke-all-tokens", authController.protect, authController.revokeAllTokens);
// Secure logout that revokes the refresh token
router.post("/logout-secure", authController.protect, authController.logoutWithTokenRevocation);

// Admin/maintenance routes
router.post("/cleanup-tokens", authController.protect, authController.cleanupExpiredTokens);

module.exports = router;


