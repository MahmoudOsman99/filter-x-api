/**
 * NOTIFICATION SERVICE
 * 
 * This file contains all the business logic for handling notifications in the Filter-X API.
 * A service is like the "brain" of your application - it contains the smart logic that
 * decides HOW things should be done, while controllers decide WHEN to do them.
 * 
 * What is a Service Layer?
 * Think of it like a specialized department in a company:
 * - Controllers are like managers (they decide what needs to be done)
 * - Services are like specialists (they know HOW to do complex tasks)
 * - Models are like filing cabinets (they store and retrieve data)
 * 
 * Why use a Service Layer?
 * 1. Reusability: Multiple controllers can use the same service
 * 2. Testing: Easy to test business logic separately from HTTP handling
 * 3. Organization: Keeps complex logic separate from request/response handling
 * 4. Maintainability: Changes to business rules only happen in one place
 * 
 * Example: If you want to send a notification, you call NotificationService.createNotification()
 * This service handles all the complex stuff like:
 * - Validating the data
 * - Saving to database
 * - Sending push notifications
 * - Logging activities
 * 
 * Author: Filter-X Development Team
 * Last Updated: October 2025
 */

// Import required modules
const { Notification, User, Technician } = require('../models'); // Database models for notifications and users
const { Op } = require('sequelize'); // Sequelize operators for complex database queries

/**
 * NOTIFICATION SERVICE CLASS
 * 
 * This class contains static methods (functions that don't need an instance)
 * for handling all notification-related operations.
 * 
 * Static methods are like utility functions - you can call them directly
 * without creating an object first.
 * 
 * Example: NotificationService.createNotification() instead of new NotificationService().createNotification()
 */
class NotificationService {
  
  /**
   * CREATE A SINGLE NOTIFICATION
   * 
   * This method creates and saves a new notification to the database.
   * It's like sending a message to a specific user that they can see in their notification list.
   * 
   * Parameters (what you need to provide):
   * @param {Object} notificationData - An object containing all notification details
   * @param {string} notificationData.user_id - ID of the user who will receive this notification
   * @param {string} notificationData.type - Type of notification (e.g., 'payment_reminder', 'new_assignment')
   * @param {string} notificationData.title - Short, catchy title for the notification
   * @param {string} notificationData.message - Detailed message explaining what happened
   * @param {string} [notificationData.priority='medium'] - How urgent is this? ('high', 'medium', 'low')
   * @param {string} notificationData.category - What category? ('payment', 'security', 'assignment', etc.)
   * @param {string} [notificationData.actionType='none'] - What happens when clicked? ('navigate', 'none')
   * @param {string} [notificationData.actionUrl=null] - URL to go to when clicked (if actionType is 'navigate')
   * @param {string} [notificationData.icon=null] - Icon name to display (e.g., 'bell', 'warning')
   * @param {Object} [notificationData.metadata=null] - Extra data as JSON object
   * @param {Date} [notificationData.expiresAt=null] - When this notification expires (optional)
   * @param {string} [notificationData.relatedEntityType=null] - What this relates to (e.g., 'payment', 'assignment')
   * @param {number} [notificationData.relatedEntityId=null] - ID of the related item
   * @param {Object} [transaction=null] - Optional Sequelize transaction for atomic operations
   * 
   * Returns:
   * @returns {Promise<Object>} The created notification object from the database
   * 
   * Example usage:
   * const notification = await NotificationService.createNotification({
   *   userId: 123,
   *   type: 'payment_reminder',
   *   title: 'Payment Due Soon',
   *   message: 'Your payment of 500 EGP is due in 3 days',
   *   priority: 'high',
   *   category: 'payment',
   *   actionType: 'navigate',
   *   actionUrl: '/payments/456'
   * });
   */
  static async createNotification({
    user_id: user_id,
    type,
    title,
    message,
    priority = 'medium',
    category,
    actionType = 'none',
    actionUrl = null,
    icon = null,
    metadata = null,
    expiresAt = null,
    relatedEntityType = null,
    relatedEntityId = null
  }, transaction = null) {
    try {
      // Create the notification in the database
      // This is like adding a new row to the notifications table
      const notification = await Notification.create({
        user_id: user_id,                          // Who gets this notification
        type,                                     // What type of notification
        title,                                    // The headline
        message,                                  // The detailed message
        priority,                                 // How important it is
        category,                                 // What category it belongs to
        action_type: actionType,                  // What happens when clicked
        action_url: actionUrl,                    // Where to go when clicked
        icon,                                     // What icon to show
        metadata,                                 // Extra data (stored as JSON)
        expires_at: expiresAt,                    // When it expires (if ever)
        related_entity_type: relatedEntityType,   // What it relates to
        related_entity_id: relatedEntityId        // ID of related item
      }, { transaction });

      // TODO: Send push notification here
      // In the future, we'll add code here to send push notifications
      // to mobile devices when a notification is created
      // await this.sendPushNotification(notification);

      return notification; // Return the created notification
    } catch (error) {
      // Log the error for debugging purposes
      console.error('Error creating notification:', error);
      throw error; // Re-throw the error so the caller knows something went wrong
    }
  }

  /**
   * CREATE NOTIFICATIONS FOR MULTIPLE USERS
   * 
   * This method creates the same notification for multiple users at once.
   * It's like sending a group message - same content, but each person gets their own copy.
   * 
   * This is more efficient than calling createNotification() multiple times because
   * it does all the database work in one operation (bulk insert).
   * 
   * @param {Array<string>} users - Array of user IDs who should receive the notification
   * @param {Object} notificationData - The notification content (same as createNotification)
   * @returns {Promise<Array>} Array of created notification objects
   * 
   * Example usage:
   * const notifications = await NotificationService.createBulkNotifications(
   *   ['user1', 'user2', 'user3'],
   *   {
   *     type: 'system_maintenance',
   *     title: 'System Maintenance',
   *     message: 'System will be down for maintenance on Sunday',
   *     priority: 'medium',
   *     category: 'system'
   *   }
   * );
   */
  // Create notifications for multiple users
  static async createBulkNotifications(users, notificationData) {
    try {
      // Prepare notification data for each user
      // This creates an array where each item is a notification for one user
      const notifications = users.map(userId => ({
        user_id: userId,                                    // Each user gets their own copy
        ...notificationData,                                // Spread operator: copy all properties from notificationData
        action_type: notificationData.actionType,           // Convert camelCase to snake_case for database
        action_url: notificationData.actionUrl,             // Convert camelCase to snake_case for database
        expires_at: notificationData.expiresAt,             // Convert camelCase to snake_case for database
        related_entity_type: notificationData.relatedEntityType, // Convert camelCase to snake_case for database
        related_entity_id: notificationData.relatedEntityId      // Convert camelCase to snake_case for database
      }));

      // Use bulkCreate to insert all notifications at once
      // This is much faster than creating them one by one
      return await Notification.bulkCreate(notifications);
    } catch (error) {
      console.error('Error creating bulk notifications:', error);
      throw error; // Let the caller handle the error
    }
  }

  /**
   * GET NOTIFICATIONS FOR A USER
   * 
   * This method retrieves notifications for a specific user from the database.
   * You can filter and paginate the results using the options parameter.
   * 
   * It automatically excludes expired notifications (if they have an expiration date).
   * 
   * @param {string} userId - ID of the user whose notifications to fetch
   * @param {Object} [options={}] - Configuration options for the query
   * @param {number} [options.limit=20] - Maximum number of notifications to return
   * @param {number} [options.offset=0] - Number of notifications to skip (for pagination)
   * @param {boolean} [options.unreadOnly=false] - If true, only return unread notifications
   * @param {string} [options.category=null] - Filter by category (e.g., 'payment', 'security')
   * @param {string} [options.priority=null] - Filter by priority ('high', 'medium', 'low')
   * @returns {Promise<Array>} Array of notification objects
   * 
   * Example usage:
   * // Get first 10 unread payment notifications
   * const notifications = await NotificationService.getUserNotifications('user123', {
   *   limit: 10,
   *   unreadOnly: true,
   *   category: 'payment'
   * });
   */
  // Get notifications for a user
  static async getUserNotifications(userId, options = {}) {
    // Extract options with default values
    const {
      limit = 20,           // How many notifications to return
      offset = 0,           // How many to skip (for pagination)
      unreadOnly = false,   // Show only unread notifications?
      category = null,      // Filter by category
      priority = null       // Filter by priority
    } = options;

    // Build the database query conditions
    // This is like saying "find notifications where..."
    const whereClause = {
      user_id: userId,  // Must belong to this user
      
      // Only include notifications that haven't expired
      // The Op.or means "either condition can be true"
      [Op.or]: [
        { expires_at: null },                    // No expiration date
        { expires_at: { [Op.gt]: new Date() } }  // Or expiration date is in the future
      ]
    };

    // Add additional filters if provided
    if (unreadOnly) {
      whereClause.is_read = false;  // Only unread notifications
    }

    if (category) {
      whereClause.category = category;  // Only notifications of this category
    }

    if (priority) {
      whereClause.priority = priority;  // Only notifications of this priority
    }

    try {
      // Query the database
      const notifications = await Notification.findAll({
        where: whereClause,           // Apply our filters
        order: [
          ['priority', 'DESC'],       // High priority notifications first
          ['created_at', 'DESC']      // Then newest first
        ],
        limit,    // Maximum number to return
        offset    // How many to skip (for pagination)
      });

      return notifications;
    } catch (error) {
      console.error('Error fetching user notifications:', error);
      throw error; // Let the caller handle the error
    }
  }

  /**
   * MARK NOTIFICATION AS READ
   * 
   * This method marks a specific notification as "read" for a user.
   * Once marked as read, the notification won't count in the "unread" total.
   * 
   * @param {string} notificationId - ID of the notification to mark as read
   * @param {string} userId - ID of the user (for security - users can only mark their own notifications)
   * @returns {Promise<boolean>} True if notification was marked as read, false if not found
   * 
   * Example usage:
   * const wasMarked = await NotificationService.markAsRead('notif123', 'user456');
   * if (wasMarked) {
   *   console.log('Notification marked as read');
   * } else {
   *   console.log('Notification not found or already read');
   * }
   */
  // Mark notification as read
  static async markAsRead(notificationId, userId) {
    try {
      // Use Sequelize's update method to change the notification
      // This returns an array where the first element is the number of affected rows
      const [affectedRows] = await Notification.update(
        { is_read: true },  // Set is_read to true
        {
          where: {
            id: notificationId,   // Must be this specific notification
            user_id: userId       // Must belong to this user (security check)
          }
        }
      );

      // If affectedRows > 0, it means we successfully updated a notification
      return affectedRows > 0;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error; // Let the caller handle the error
    }
  }

  /**
   * MARK ALL NOTIFICATIONS AS READ
   * 
   * This method marks ALL unread notifications as read for a specific user.
   * It's like a "mark all as read" button - clears all unread notifications at once.
   * 
   * @param {string} userId - ID of the user whose notifications to mark as read
   * @returns {Promise<number>} Number of notifications that were marked as read
   * 
   * Example usage:
   * const markedCount = await NotificationService.markAllAsRead('user123');
   * console.log(`Marked ${markedCount} notifications as read`);
   */
  // Mark all notifications as read for a user
  static async markAllAsRead(userId) {
    try {
      // Update all unread notifications for this user
      const [affectedRows] = await Notification.update(
        { is_read: true },  // Set is_read to true
        {
          where: {
            user_id: userId,    // Only this user's notifications
            is_read: false      // Only unread notifications
          }
        }
      );

      // Return the count of how many were updated
      return affectedRows;
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error; // Let the caller handle the error
    }
  }

  /**
   * DELETE NOTIFICATION
   * 
   * This method permanently removes a notification from the database.
   * Once deleted, the notification cannot be recovered.
   * 
   * @param {string} notificationId - ID of the notification to delete
   * @param {string} userId - ID of the user (security check - users can only delete their own notifications)
   * @returns {Promise<boolean>} True if notification was deleted, false if not found
   * 
   * Example usage:
   * const wasDeleted = await NotificationService.deleteNotification('notif123', 'user456');
   * if (wasDeleted) {
   *   console.log('Notification deleted successfully');
   * } else {
   *   console.log('Notification not found or does not belong to this user');
   * }
   */
  // Delete notification
  static async deleteNotification(notificationId, userId) {
    try {
      // Use Sequelize's destroy method to delete the notification
      const affectedRows = await Notification.destroy({
        where: {
          id: notificationId,   // Must be this specific notification
          user_id: userId       // Must belong to this user (security check)
        }
      });

      // If affectedRows > 0, it means we successfully deleted a notification
      return affectedRows > 0;
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error; // Let the caller handle the error
    }
  }

  /**
   * GET UNREAD NOTIFICATION COUNT
   * 
   * This method returns the number of unread notifications for a user.
   * It's useful for showing notification badges in the UI (like the red number on app icons).
   * 
   * Only counts non-expired notifications.
   * 
   * @param {string} userId - ID of the user
   * @returns {Promise<number>} Count of unread notifications
   * 
   * Example usage:
   * const unreadCount = await NotificationService.getUnreadCount('user123');
   * console.log(`User has ${unreadCount} unread notifications`);
   */
  // Get unread count
  static async getUnreadCount(userId) {
    try {
      // Use Sequelize's count method to count matching notifications
      return await Notification.count({
        where: {
          user_id: userId,      // Must belong to this user
          is_read: false,       // Must be unread
          
          // Only count non-expired notifications
          [Op.or]: [
            { expires_at: null },                    // No expiration date
            { expires_at: { [Op.gt]: new Date() } }  // Or expiration date is in the future
          ]
        }
      });
    } catch (error) {
      console.error('Error getting unread count:', error);
      throw error; // Let the caller handle the error
    }
  }

  /**
   * CLEANUP EXPIRED NOTIFICATIONS
   * 
   * This method removes all notifications that have passed their expiration date.
   * It's typically run as a scheduled job (like once per day) to keep the database clean.
   * 
   * @returns {Promise<number>} Number of notifications that were deleted
   * 
   * Example usage:
   * const deletedCount = await NotificationService.cleanupExpiredNotifications();
   * console.log(`Cleaned up ${deletedCount} expired notifications`);
   */
  // Clean up expired notifications
  static async cleanupExpiredNotifications() {
    try {
      // Delete all notifications where the expiration date has passed
      const affectedRows = await Notification.destroy({
        where: {
          expires_at: {
            [Op.lt]: new Date()  // expires_at is less than now (in the past)
          }
        }
      });

      console.log(`Cleaned up ${affectedRows} expired notifications`);
      return affectedRows;
    } catch (error) {
      console.error('Error cleaning up expired notifications:', error);
      throw error; // Let the caller handle the error
    }
  }

  /**
   * AUTO-GENERATE ASSIGNMENT NOTIFICATION
   * 
   * This helper method creates a notification when a new assignment is created for a technician.
   * It's typically called automatically by the system when assignments are created.
   * 
   * @param {Object} assignment - The assignment object from the database
   * @returns {Promise<Object>} The created notification
   * 
   * Example usage:
   * await NotificationService.generateAssignmentNotification(newAssignment);
   */
  // Auto-generate notifications based on events
  static async generateAssignmentNotification(assignment) {
    // Create a notification for the technician about their new assignment
    await this.createNotification({
      user_id: assignment.technician_id,              // Send to the assigned technician
      type: 'new_assignment',                        // Type of notification
      title: 'New Assignment',                       // Simple, clear title
      message: `You have a new assignment for ${assignment.Client?.name}`, // Detailed message
      priority: 'high',                             // High priority because it's time-sensitive
      category: 'assignment',                       // Category for filtering
      actionType: 'navigate',                       // Clicking will navigate somewhere
      actionUrl: `/assignments/${assignment.id}`,   // Where to go when clicked
      icon: 'map-pin',                              // Icon to show (location pin)
      metadata: {                                   // Extra data for the app to use
        assignment_id: assignment.id,
        client_name: assignment.Client?.name
      },
      relatedEntityType: 'assignment',              // What this notification relates to
      relatedEntityId: assignment.id               // ID of the related assignment
    });
  }

  // create more auto-generated notification methods as needed
  // sendAssignmentInProgressNotification
  /**
   * Send a notification when an assignment is in progress.
   * @param {Object} assignment - The assignment object from the database
   * @returns {Promise<Object>} The created notification
   * 
   * Example usage:
   * await NotificationService.sendAssignmentInProgressNotification(assignment); with transaction
   */
  static async sendAssignmentInProgressNotification(assignment, transaction = null) {
    // Create a notification for the client about his in_progress assignment in progress
    await this.createNotification({
        user_id: assignment.client_id,                 // Send to the assigned technician
        type: 'assignment_in_progress',               // Type of notification
        title: 'Assignment In Progress',              // Simple, clear title
        message: `Hi ${assignment.Client?.name}, your assignment is now in progress`, // Detailed message
        priority: 'medium',                           // Medium priority
        category: 'assignment',                       // Category for filtering
        actionType: 'navigate',                       // Clicking will navigate somewhere
        actionUrl: `/assignments/${assignment.id}`,   // Where to go when clicked
        icon: 'info',                                 // Icon to show (information icon)
        metadata: {                                   // Extra data for the app to use
          assignment_id: assignment.id,
          client_name: assignment.Client?.name
        },
        relatedEntityType: 'assignment',              // What this notification relates to
        relatedEntityId: assignment.id               // ID of the related assignment
      }, transaction);
  }

  // create sendNewRatingNotificationToTechnician 
    static async sendNewRatingNotificationToTechnician(technicianId, visitId, user_id, transaction = null) {
        // find technician user to notify
        let techName = await Technician.findOne({ where: { user_id: user_id }, attributes: ['name'] });
        // get first name of technician
        let firstName = techName.name.split(' ')[0];

        // Create a notification for the technician about new rating
        await this.createNotification({
            user_id: user_id,                         // Send to the technician
            type: 'new_rating',                           // Type of notification
            title: 'New Visit Rating Received',           // Simple, clear title
            message: `Hello ${firstName}, You have received a new rating for your recent visit.`, // Detailed message
            priority: 'medium',                           // Medium priority
            category: 'rating',                           // Category for filtering
            actionType: 'navigate',                       // Clicking will navigate somewhere
            actionUrl: `/technician/visits/${visitId}/ratings`, // Where to go when clicked
            icon: 'star',                                 // Icon to show (star icon)
            metadata: {                                   // Extra data for the app to use
              visit_id: visitId,
              technician_id: technicianId
            },
            relatedEntityType: 'visit',                   // What this notification relates to
            relatedEntityId: visitId                      // ID of the related visit
        }, transaction );
    }

    // Create a notification for the admin about new rating with transaction if the rate saved successfully
    static async sendNewRatingNotificationToAdmin(visitId, transaction = null) {
        // Find an admin user to notify
        const adminUser = await User.findOne({ where: { role: 'admin' } });
        if (!adminUser) {
            console.warn('No admin user found to notify about new rating.');
            return;
        }

        // Create a notification for the admin about new rating
        await this.createNotification({
            user_id: adminUser.id,                         // Send to the admin user
            type: 'new_rating',                           // Type of notification
            title: 'New Visit Rating Submitted',          // Simple, clear title
            message: `A new rating has been submitted for a recent visit.`, // Detailed message
            priority: 'medium',                           // Medium priority
            category: 'rating',                           // Category for filtering
            actionType: 'navigate',                       // Clicking will navigate somewhere
            actionUrl: `/admin/visits/${visitId}/ratings`, // Where to go when clicked
            icon: 'star',                                 // Icon to show (star icon)
            metadata: {                                   // Extra data for the app to use
              visit_id: visitId,
              admin_id: adminUser.id
            },
            relatedEntityType: 'visit',                   // What this notification relates to
            relatedEntityId: visitId                      // ID of the related visit
        }, transaction);
    }


  /**
   * AUTO-GENERATE PAYMENT REMINDER NOTIFICATION
   * 
   * This helper method creates a payment reminder notification for clients.
   * The priority is automatically set based on how close the due date is.
   * 
   * @param {Object} installment - The installment object from the database
   * @returns {Promise<Object>} The created notification
   * 
   * Example usage:
   * await NotificationService.generatePaymentReminderNotification(upcomingInstallment);
   */
  static async generatePaymentReminderNotification(installment) {
    // Calculate how many days until the payment is due
    const daysUntilDue = Math.ceil((new Date(installment.end_date) - new Date()) / (1000 * 60 * 60 * 24));
    
    // Create a payment reminder notification
    await this.createNotification({
      user_id: installment.client_id,                 // Send to the client
      type: 'payment_reminder',                      // Type of notification
      title: 'Payment Due Soon',                     // Clear title
      message: `Payment of ${installment.monthly_payment} EGP due in ${daysUntilDue} days`, // Specific details
      priority: daysUntilDue <= 2 ? 'high' : 'medium', // High priority if due within 2 days
      category: 'payment',                           // Category for filtering
      actionType: 'navigate',                        // Clicking will navigate
      actionUrl: `/payments/${installment.id}`,      // Where to go when clicked
      icon: 'credit-card',                           // Credit card icon for payments
      metadata: {                                    // Extra data
        installment_id: installment.id,
        amount: installment.monthly_payment,
        days_until_due: daysUntilDue
      },
      relatedEntityType: 'installment',             // What this relates to
      relatedEntityId: installment.id,              // ID of the installment
      expiresAt: installment.end_date               // Expires when payment is due
    });
  }

  /**
   * SEND PUSH NOTIFICATION (FUTURE FEATURE)
   * 
   * This method will be implemented in the future to send push notifications
   * to mobile devices when notifications are created.
   * 
   * This could use services like:
   * - Firebase Cloud Messaging (FCM) for Android
   * - Apple Push Notification Service (APNs) for iOS
   * - WebSocket connections for real-time web notifications
   * 
   * @param {Object} notification - The notification object to send
   * @returns {Promise<void>}
   */
  // TODO: Add push notification functionality
  static async sendPushNotification(notification) {
    // Implement push notification logic here
    // Could use FCM, APNs, or WebSocket
    console.log(`Sending push notification: ${notification.title}`);
  }
}

/**
 * EXPORT THE SERVICE
 * 
 * This makes the NotificationService available to other parts of the application.
 * Other files can import this service like:
 * 
 * const NotificationService = require('../services/notificationService');
 */
module.exports = NotificationService;