/**
 * NOTIFICATION CONTROLLER
 * 
 * This file handles all HTTP requests related to notifications in the Filter-X API.
 * A controller acts as the middleman between the routes (what URLs the app responds to)
 * and the services (the business logic that does the actual work).
 * 
 * Think of it like a waiter in a restaurant:
 * - Routes are like the menu (what customers can order)
 * - Controller is the waiter (takes orders and brings food)
 * - Service is the kitchen (where the actual cooking happens)
 * 
 * Why separate controllers from routes?
 * 1. Clean code organization - easier to find things
 * 2. Reusable logic - can use the same controller method in multiple routes
 * 3. Better testing - can test business logic separately from routing
 * 4. Easier maintenance - changes in one place don't affect others
 * 
 * Author: Filter-X Development Team
 * Last Updated: October 2025
 */

// Import required modules
const NotificationService = require('../services/notificationService'); // Business logic for notifications
const catchAsync = require('../utils/catchAsync'); // Wrapper to handle async errors automatically
const AppError = require('../utils/appError'); // Custom error class for consistent error handling

/**
 * GET USER NOTIFICATIONS
 * 
 * This function gets all notifications for the currently logged-in user.
 * It supports filtering options like showing only unread notifications,
 * limiting the number of results, and filtering by category or priority.
 * 
 * @param {Object} req - Express request object (contains user info and query parameters)
 * @param {Object} res - Express response object (used to send data back to client)
 * @param {Function} next - Express next function (used for error handling)
 * 
 * Example URL: GET /api/notifications?limit=10&unreadOnly=true&category=payment
 */
exports.getUserNotifications = catchAsync(async (req, res, next) => {
  // Get the current user's ID from the authentication middleware
  const userId = req.user.id;
  
  // Extract query parameters with default values
  // The || operator means "use this default value if nothing was provided"
  const { 
    limit = 20,           // How many notifications to return (default: 20)
    offset = 0,           // How many to skip (for pagination, default: 0)
    unreadOnly = false,   // Show only unread notifications? (default: false)
    category,             // Filter by category (e.g., 'payment', 'security')
    priority              // Filter by priority (e.g., 'high', 'medium', 'low')
  } = req.query;

  // Call the service to get notifications from the database
  const notifications = await NotificationService.getUserNotifications(userId, {
    limit: parseInt(limit),     // Convert string to number
    offset: parseInt(offset),   // Convert string to number
    unreadOnly: unreadOnly === 'true', // Convert string to boolean
    category,
    priority
  });

  // Get the count of unread notifications separately
  const unreadCount = await NotificationService.getUnreadCount(userId);

  // Send successful response back to the client
  res.status(200).json({
    status: 'success',
    data: {
      notifications,              // The actual notification data
      total: notifications.length, // How many notifications were returned
      unread_count: unreadCount   // Total unread notifications
    }
  });
});

/**
 * MARK NOTIFICATION AS READ
 * 
 * This function marks a specific notification as read for the current user.
 * Once marked as read, the notification won't appear in "unread" counts.
 * 
 * @param {Object} req - Contains the notification ID in the URL parameters
 * @param {Object} res - Used to send success/error response
 * @param {Function} next - Used for error handling
 * 
 * Example URL: PATCH /api/notifications/123/read
 */
exports.markNotificationAsRead = catchAsync(async (req, res, next) => {
  // Get notification ID from URL parameters (e.g., /notifications/123/read)
  const { notificationId } = req.params;
  const userId = req.user.id;

  // Try to mark the notification as read
  const updated = await NotificationService.markAsRead(notificationId, userId);

  // If no notification was updated, it means the notification doesn't exist
  // or doesn't belong to this user
  if (!updated) {
    return next(new AppError('Notification not found or already read', 404));
  }

  // Send success response
  res.status(200).json({
    status: 'success',
    message: 'Notification marked as read'
  });
});

/**
 * MARK ALL NOTIFICATIONS AS READ
 * 
 * This function marks ALL notifications as read for the current user.
 * Useful when a user wants to clear all their notifications at once.
 * 
 * Example URL: PATCH /api/notifications/read-all
 */
exports.markAllNotificationsAsRead = catchAsync(async (req, res, next) => {
  const userId = req.user.id;

  // Mark all unread notifications as read
  const updatedCount = await NotificationService.markAllAsRead(userId);

  // Send response with count of how many were updated
  res.status(200).json({
    status: 'success',
    message: `${updatedCount} notifications marked as read`
  });
});

/**
 * DELETE NOTIFICATION
 * 
 * This function permanently deletes a notification for the current user.
 * Once deleted, the notification cannot be recovered.
 * 
 * Example URL: DELETE /api/notifications/123
 */
exports.deleteNotification = catchAsync(async (req, res, next) => {
  const { notificationId } = req.params;
  const userId = req.user.id;

  // Try to delete the notification
  const deleted = await NotificationService.deleteNotification(notificationId, userId);

  // If nothing was deleted, the notification doesn't exist or doesn't belong to this user
  if (!deleted) {
    return next(new AppError('Notification not found', 404));
  }

  // Send success response
  res.status(200).json({
    status: 'success',
    message: 'Notification deleted successfully'
  });
});

/**
 * GET UNREAD COUNT
 * 
 * This function returns only the count of unread notifications.
 * Useful for showing notification badges in the UI without loading all notifications.
 * 
 * Example URL: GET /api/notifications/unread-count
 */
exports.getUnreadCount = catchAsync(async (req, res, next) => {
  const userId = req.user.id;

  // Get the count of unread notifications
  const unreadCount = await NotificationService.getUnreadCount(userId);

  // Send just the count
  res.status(200).json({
    status: 'success',
    data: {
      unread_count: unreadCount
    }
  });
});

/**
 * CREATE NOTIFICATION (ADMIN ONLY)
 * 
 * This function allows administrators to create notifications for users.
 * It can create notifications for a single user or multiple users at once.
 * 
 * Security Note: Only users with 'admin' role can access this function.
 * 
 * Example URL: POST /api/notifications
 */
exports.createNotification = catchAsync(async (req, res, next) => {
  // Extract data from request body
  const {
    userIds,          // Array of user IDs or single user ID
    type,             // Type of notification (e.g., 'payment_reminder')
    title,            // Notification title
    message,          // Notification message
    priority = 'medium', // Priority level (high, medium, low)
    category,         // Category (payment, security, assignment, etc.)
    actionType = 'none', // What happens when user clicks (navigate, none)
    actionUrl,        // URL to navigate to (if actionType is 'navigate')
    icon,             // Icon to display with notification
    metadata,         // Extra data as JSON object
    expiresAt,        // When notification expires (optional)
    relatedEntityType, // What this notification relates to (optional)
    relatedEntityId   // ID of related entity (optional)
  } = req.body;

  // Validate required fields
  if (!userIds || !title || !message || !category) {
    return next(new AppError('Missing required fields: userIds, title, message, category', 400));
  }

  let notifications;

  // Check if we're creating notifications for multiple users
  if (Array.isArray(userIds)) {
    // Create notifications for multiple users at once
    notifications = await NotificationService.createBulkNotifications(userIds, {
      type,
      title,
      message,
      priority,
      category,
      actionType,
      actionUrl,
      icon,
      metadata,
      expiresAt,
      relatedEntityType,
      relatedEntityId
    });
  } else {
    // Create notification for a single user
    const notification = await NotificationService.createNotification({
      user_id: userIds,
      type,
      title,
      message,
      priority,
      category,
      actionType,
      actionUrl,
      icon,
      metadata,
      expiresAt,
      relatedEntityType,
      relatedEntityId
    });
    notifications = [notification];
  }

  // Send success response with created notifications
  res.status(201).json({
    status: 'success',
    data: {
      notifications,
      count: notifications.length
    }
  });
});

/**
 * GENERATE NOTIFICATIONS FOR HOME SCREEN
 * 
 * This function generates appropriate notifications based on the user's role and current data.
 * It's used by the home screen to show relevant, timely notifications to users.
 * 
 * This function combines database notifications with auto-generated ones based on:
 * - User role (admin, technician, client)
 * - Current data state (pending assignments, overdue payments, etc.)
 * - Business rules (priority, relevance, timing)
 * 
 * @param {string} userId - ID of the user requesting notifications
 * @param {string} userRole - Role of the user (admin, technician, client)
 * @param {number} limit - Maximum number of notifications to return
 * @returns {Array} Array of notification objects
 */
exports.generateHomeScreenNotifications = async (userId, userRole, limit = 5) => {
  try {
    // First, try to get existing notifications from the database
    const dbNotifications = await NotificationService.getUserNotifications(userId, { 
      limit: limit * 2, // Get more to account for potential filtering
      unreadOnly: false 
    });

    // If we have database notifications, format and return them
    if (dbNotifications && dbNotifications.length > 0) {
      return dbNotifications.map(notification => ({
        id: notification.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        priority: notification.priority,
        category: notification.category,
        timestamp: notification.created_at,
        is_read: notification.is_read,
        action_type: notification.action_type,
        action_url: notification.action_url,
        icon: notification.icon,
        metadata: notification.metadata
      })).slice(0, limit);
    }

    // If no database notifications exist, generate them based on current data
    // Import models here to avoid circular dependency issues
    const {
      Client,
      TechnicalVisit,
      Installment,
      DailyAssignment,
      ClientRequest,
      AdminActivity,
    } = require('../models');
    const { Op } = require('sequelize');

    const notifications = [];
    const now = new Date();
    
    // Generate different notifications based on user role
    switch (userRole) {
      case 'admin':
        await generateAdminNotifications(notifications, userId, now);
        break;
      case 'technician':
        await generateTechnicianNotifications(notifications, userId, now);
        break;
      case 'client':
        await generateClientNotifications(notifications, userId, now);
        break;
    }

    // Sort notifications by priority and timestamp
    return notifications
      .sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
          return priorityOrder[b.priority] - priorityOrder[a.priority];
        }
        return new Date(b.timestamp) - new Date(a.timestamp);
      })
      .slice(0, limit);

  } catch (error) {
    console.error('Error generating home screen notifications:', error);
    return []; // Return empty array on error to prevent home screen from breaking
  }
};

/**
 * HELPER FUNCTIONS FOR GENERATING ROLE-SPECIFIC NOTIFICATIONS
 * 
 * These functions are internal helpers that generate notifications
 * based on the user's role and current system state.
 */

// Generate notifications for admin users
async function generateAdminNotifications(notifications, userId, now) {
  const {
    ClientRequest,
    AdminActivity,
  } = require('../models');
  const { Op } = require('sequelize');

  // Check for pending client requests
  const pendingRequests = await ClientRequest.count({ where: { status: 'pending' } });
  
  if (pendingRequests > 0) {
    const notification = {
      id: 'pending_requests',
      type: 'pending_action',
      title: 'Pending Client Requests',
      message: `${pendingRequests} client requests awaiting approval`,
      priority: 'medium',
      category: 'business',
      timestamp: now,
      is_read: false,
      action_type: 'navigate',
      action_url: '/admin/client-requests',
      icon: 'clock'
    };
    notifications.push(notification);

    // Save to database for future use
    await saveNotificationToDatabase(userId, notification, { count: pendingRequests });
  }

  // Check for recent security events
  const securityAlerts = await AdminActivity.findAll({
    where: {
      action_type: {
        [Op.in]: ['unauthorized_access', 'suspicious_user_agent', 'rate_limit_exceeded']
      },
      created_at: { [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    },
    limit: 5
  });

  for (const alert of securityAlerts) {
    const notification = {
      id: `security_${alert.id}`,
      type: 'security_alert',
      title: 'Security Event',
      message: `${alert.action_type.replace('_', ' ')} detected`,
      priority: 'high',
      category: 'security',
      timestamp: alert.created_at,
      is_read: false,
      action_type: 'navigate',
      action_url: '/admin/security-logs',
      icon: 'shield-alert'
    };
    notifications.push(notification);

    // Save to database
    await saveNotificationToDatabase(userId, notification, null, 'admin_activity', alert.id);
  }
}

// Generate notifications for technician users
async function generateTechnicianNotifications(notifications, userId, now) {
  const {
    DailyAssignment,
    Client,
  } = require('../models');
  const { Op } = require('sequelize');

  // Get today's assignments
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  
  const todayAssignments = await DailyAssignment.findAll({
    where: {
      technician_id: userId,
      assignment_date: { [Op.between]: [todayStart, todayEnd] },
      status: 'pending'
    },
    include: [{ model: Client, attributes: ['name', 'phone'] }],
  });

  for (const assignment of todayAssignments) {
    const notification = {
      id: `assign_${assignment.id}`,
      type: 'new_assignment',
      title: 'Today\'s Assignment',
      message: `Visit ${assignment.Client?.name} - ${assignment.assignment_type}`,
      priority: 'high',
      category: 'assignment',
      timestamp: assignment.created_at,
      is_read: false,
      action_type: 'navigate',
      action_url: `/assignments/${assignment.id}`,
      icon: 'map-pin'
    };
    notifications.push(notification);

    // Save to database
    await saveNotificationToDatabase(
      userId, 
      notification, 
      {
        assignment_id: assignment.id,
        client_name: assignment.Client?.name
      },
      'assignment',
      assignment.id
    );
  }
}

// Generate notifications for client users
async function generateClientNotifications(notifications, userId, now) {
  const {
    Client,
    Installment,
  } = require('../models');
  const { Op } = require('sequelize');

  // First find the client record
  const clientData = await Client.findOne({
    where: { user_id: userId },
    attributes: ['id']
  });

  if (!clientData) return;

  // Check for overdue payments
  const overduePayments = await Installment.findAll({
    where: {
      client_id: clientData.id,
      end_date: { [Op.lt]: new Date() },
      status: 'active'
    },
    limit: 3
  });

  for (const payment of overduePayments) {
    const daysOverdue = Math.floor((new Date() - new Date(payment.end_date)) / (1000 * 60 * 60 * 24));
    const notification = {
      id: `overdue_${payment.id}`,
      type: 'payment_overdue',
      title: 'Payment Overdue',
      message: `Payment of ${payment.monthly_payment} EGP is ${daysOverdue} days overdue`,
      priority: 'high',
      category: 'payment',
      timestamp: payment.end_date,
      is_read: false,
      action_type: 'navigate',
      action_url: `/payments/${payment.id}`,
      icon: 'alert-circle'
    };
    notifications.push(notification);

    // Save to database
    await saveNotificationToDatabase(
      userId,
      notification,
      {
        payment_id: payment.id,
        amount: payment.monthly_payment,
        days_overdue: daysOverdue
      },
      'installment',
      payment.id
    );
  }
}

// Helper function to save generated notifications to database
async function saveNotificationToDatabase(userId, notification, metadata = null, relatedEntityType = null, relatedEntityId = null) {
  try {
    await NotificationService.createNotification({
      user_id: userId,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      priority: notification.priority,
      category: notification.category,
      actionType: notification.action_type,
      actionUrl: notification.action_url,
      icon: notification.icon,
      metadata: metadata,
      relatedEntityType: relatedEntityType,
      relatedEntityId: relatedEntityId
    });
  } catch (err) {
    // Silently fail if database table doesn't exist yet
    console.log('Info: Could not save notification to database (table might not exist yet)');
  }
}

// Export the controller functions for use in routes
module.exports = exports;