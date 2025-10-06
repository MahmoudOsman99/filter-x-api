const express = require('express');
const router = express.Router();
const homeScreenController = require('../controllers/homeScreen.controller');
const authMiddleware = require('../middleware/auth');

// Apply authentication to all home screen routes
router.use(authMiddleware.protect);

// Home screen data endpoint
router.get('/data', homeScreenController.getHomeScreenData);

// Notifications endpoint
router.get('/notifications', homeScreenController.getNotifications);

module.exports = router;