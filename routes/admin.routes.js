const express = require('express');
const adminController = require('../controllers/admin.controller');
const { protect } = require('../middleware/auth');
const { restrictToSecureAdmin, requireEmergencyPermission } = require('../middleware/permission');

const router = express.Router();

// Apply protection and enhanced admin security to all admin routes
router.use(protect);
router.use(restrictToSecureAdmin());

// Apply request tracking middleware
router.use(adminController.trackRequest);

// Apply emergency stop check to all routes except system actions
router.use((req, res, next) => {
  if (req.path === '/system/action') {
    return next(); // Skip emergency stop check for system actions
  }
  return adminController.checkEmergencyStop(req, res, next);
});

// Dashboard endpoints with rate limiting
router.get('/dashboard/overview', adminController.getDashboardOverview);
router.get('/activities', adminController.getRecentActivities);

// System monitoring endpoints
router.get('/system/status', adminController.getSystemStatus);
router.get('/performance/metrics', adminController.getPerformanceMetrics);
router.get('/security/dashboard', adminController.getSecurityDashboard);

// Security event management endpoints
router.get('/security/stats', adminController.getSecurityStats);
router.get('/security/events/critical', adminController.getCriticalEvents);
router.patch('/security/events/:eventId/resolve', adminController.resolveSecurityEvent);

// Reports endpoints
router.get('/reports', adminController.getAvailableReports);
router.post('/reports/generate', adminController.generateReport);

// Notification management endpoints
router.get('/notifications/overview', adminController.getNotificationOverview);
router.post('/notifications/broadcast', adminController.broadcastSystemNotification);
router.delete('/notifications/cleanup', adminController.cleanupExpiredNotifications);
router.post('/notifications/daily-summary', adminController.sendDailySummaryNotification);

// Emergency system actions (highest security level)
router.post('/system/action', 
  requireEmergencyPermission(),
  adminController.performSystemAction
);

module.exports = router;