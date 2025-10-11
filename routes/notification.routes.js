/**
 * NOTIFICATION ROUTES
 * 
 * This file defines all the URL endpoints (routes) for notification-related operations.
 * Routes are like the "menu" of your API - they tell the server what URLs to respond to
 * and what to do when someone visits those URLs.
 * 
 * Think of it like a restaurant menu:
 * - Each route is like a menu item (e.g., "GET /notifications" = "Get me my notifications")
 * - The controller is like the waiter (handles the request)
 * - The service is like the kitchen (does the actual work)
 * 
 * Route Structure:
 * - GET /notifications - Get user's notifications
 * - PATCH /notifications/:id/read - Mark specific notification as read
 * - PATCH /notifications/read-all - Mark all notifications as read
 * - DELETE /notifications/:id - Delete a notification
 * - GET /notifications/unread-count - Get count of unread notifications
 * - POST /notifications - Create new notification (admin only)
 * 
 * Security:
 * - All routes require authentication (user must be logged in)
 * - POST route requires admin role
 * - Users can only access their own notifications
 * 
 * Author: Filter-X Development Team
 * Last Updated: October 2025
 */

// Import required modules
const express = require('express');                              // Express.js framework for routing
const router = express.Router();                                // Create a new router instance
const notificationController = require('../controllers/notification.controller'); // Our notification controller
const authMiddleware = require('../middleware/auth');           // Authentication middleware
const { restrictTo } = require('../middleware/permission');     // Role-based access control

/**
 * APPLY AUTHENTICATION TO ALL ROUTES
 * 
 * This middleware runs before any notification route.
 * It checks that the user is logged in and has a valid token.
 * If not authenticated, the request is rejected before reaching any route handler.
 */
router.use(authMiddleware.protect);

/**
 * GET USER NOTIFICATIONS
 * 
 * Route: GET /api/notifications
 * 
 * This endpoint returns all notifications for the currently logged-in user.
 * It supports various query parameters for filtering and pagination.
 * 
 * Query Parameters:
 * - limit: Maximum number of notifications to return (default: 20)
 * - offset: Number of notifications to skip for pagination (default: 0)
 * - unreadOnly: If true, only return unread notifications (default: false)
 * - category: Filter by category (payment, security, assignment, etc.)
 * - priority: Filter by priority (high, medium, low)
 * 
 * Example URLs:
 * - GET /api/notifications - Get first 20 notifications
 * - GET /api/notifications?limit=10&unreadOnly=true - Get first 10 unread notifications
 * - GET /api/notifications?category=payment&priority=high - Get high-priority payment notifications
 * 
 * Response: JSON object with notifications array, total count, and unread count
 */
// Get all notifications for the authenticated user
router.get('/', notificationController.getUserNotifications);

/**
 * MARK NOTIFICATION AS READ
 * 
 * Route: PATCH /api/notifications/:notificationId/read
 * 
 * This endpoint marks a specific notification as read for the current user.
 * Once marked as read, the notification won't appear in unread counts.
 * 
 * URL Parameters:
 * - notificationId: The ID of the notification to mark as read
 * 
 * Example: PATCH /api/notifications/123e4567-e89b-12d3-a456-426614174000/read
 * 
 * Security: Users can only mark their own notifications as read
 * 
 * Response: Success message or error if notification not found
 */
// Mark a specific notification as read
router.patch('/:notificationId/read', notificationController.markNotificationAsRead);

/**
 * MARK ALL NOTIFICATIONS AS READ
 * 
 * Route: PATCH /api/notifications/read-all
 * 
 * This endpoint marks ALL unread notifications as read for the current user.
 * It's like a "clear all notifications" or "mark all as read" button.
 * 
 * No parameters needed - it automatically applies to the logged-in user.
 * 
 * Example: PATCH /api/notifications/read-all
 * 
 * Response: Success message with count of how many notifications were marked as read
 */
// Mark all notifications as read for the user
router.patch('/read-all', notificationController.markAllNotificationsAsRead);

/**
 * DELETE NOTIFICATION
 * 
 * Route: DELETE /api/notifications/:notificationId
 * 
 * This endpoint permanently deletes a specific notification.
 * Once deleted, the notification cannot be recovered.
 * 
 * URL Parameters:
 * - notificationId: The ID of the notification to delete
 * 
 * Example: DELETE /api/notifications/123e4567-e89b-12d3-a456-426614174000
 * 
 * Security: Users can only delete their own notifications
 * 
 * Response: Success message or error if notification not found
 */
// Delete a specific notification
router.delete('/:notificationId', notificationController.deleteNotification);

/**
 * GET UNREAD NOTIFICATION COUNT
 * 
 * Route: GET /api/notifications/unread-count
 * 
 * This endpoint returns only the count of unread notifications for the current user.
 * It's useful for showing notification badges in the UI without loading all notification data.
 * 
 * No parameters needed - it automatically applies to the logged-in user.
 * 
 * Example: GET /api/notifications/unread-count
 * 
 * Response: JSON object with just the unread count number
 * 
 * Use cases:
 * - Showing red badge numbers on notification icons
 * - Updating notification counts in real-time
 * - Lightweight checks without loading full notification data
 */
// Get unread count only
router.get('/unread-count', notificationController.getUnreadCount);

/**
 * CREATE NOTIFICATION (ADMIN ONLY)
 * 
 * Route: POST /api/notifications
 * 
 * This endpoint allows administrators to create notifications for users.
 * It can create notifications for a single user or multiple users at once.
 * 
 * Security: Only users with 'admin' role can access this endpoint
 * 
 * Request Body:
 * - userIds: Single user ID (string) or array of user IDs
 * - type: Type of notification (e.g., 'payment_reminder', 'system_alert')
 * - title: Short, clear title for the notification
 * - message: Detailed message content
 * - priority: 'high', 'medium', or 'low' (default: 'medium')
 * - category: Category like 'payment', 'security', 'system', etc. (required)
 * - actionType: What happens when clicked ('navigate', 'none') (default: 'none')
 * - actionUrl: URL to navigate to if actionType is 'navigate'
 * - icon: Icon name to display with the notification
 * - metadata: Extra data as JSON object
 * - expiresAt: When the notification expires (optional)
 * - relatedEntityType: What this notification relates to (optional)
 * - relatedEntityId: ID of the related entity (optional)
 * 
 * Example Request Body:
 * {
 *   "userIds": ["user1", "user2"],
 *   "type": "system_maintenance",
 *   "title": "Scheduled Maintenance",
 *   "message": "System will be down for maintenance on Sunday from 2-4 AM",
 *   "priority": "medium",
 *   "category": "system",
 *   "actionType": "navigate",
 *   "actionUrl": "/maintenance-info",
 *   "icon": "tools"
 * }
 * 
 * Response: Array of created notification objects with count
 */
// Admin only: Create notification for specific user or users
router.post('/', restrictTo('admin'), notificationController.createNotification);

/**
 * EXPORT THE ROUTER
 * 
 * This makes the notification routes available to the main application.
 * The main server file (server.js) will import this router and use it
 * to handle all notification-related URLs.
 * 
 * Example in server.js:
 * const notificationRoutes = require('./routes/notification.routes');
 * app.use('/api/notifications', notificationRoutes);
 */
module.exports = router;