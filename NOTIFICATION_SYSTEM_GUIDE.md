# Filter-X Notification System - Complete Guide

## 📖 Table of Contents
1. [Overview](#overview)
2. [Architecture](#architecture)
3. [File Structure](#file-structure)
4. [Understanding Each Component](#understanding-each-component)
5. [How It All Works Together](#how-it-all-works-together)
6. [API Endpoints](#api-endpoints)
7. [Common Tasks](#common-tasks)
8. [Troubleshooting](#troubleshooting)
9. [For Non-Technical People](#for-non-technical-people)

---

## 🎯 Overview

The Filter-X notification system is like a smart messaging service for your application. It helps keep users informed about important events, reminders, and updates. Think of it like the notification system on your phone - it tells you when something important happens.

### What Does It Do?
- 📱 Sends notifications to users about important events
- 🔔 Shows different notifications based on user role (admin, technician, client)
- 💾 Stores notifications in the database for persistence
- 🎯 Auto-generates relevant notifications based on business events
- 📊 Provides notification management (mark as read, delete, etc.)

---

## 🏗️ Architecture

The notification system follows a **layered architecture** pattern, which is like organizing a company with different departments:

```
┌─────────────────┐
│     Routes      │ ← The "Reception Desk" - handles incoming requests
│   (Menu/URLs)   │
└─────────────────┘
         ↓
┌─────────────────┐
│   Controllers   │ ← The "Managers" - decide what to do with requests
│  (Decision Layer)│
└─────────────────┘
         ↓
┌─────────────────┐
│    Services     │ ← The "Specialists" - do the actual work
│ (Business Logic)│
└─────────────────┘
         ↓
┌─────────────────┐
│     Models      │ ← The "Database" - store and retrieve data
│  (Data Layer)   │
└─────────────────┘
```

### Why This Structure?
1. **Separation of Concerns**: Each layer has one job
2. **Reusability**: Services can be used by multiple controllers
3. **Testing**: Each layer can be tested independently
4. **Maintenance**: Changes in one layer don't break others
5. **Scalability**: Easy to add new features

---

## 📁 File Structure

```
Filter-X API/
├── controllers/
│   ├── notification.controller.js     ← Handles HTTP requests for notifications
│   └── homeScreen.controller.js       ← Generates home screen data with notifications
├── services/
│   └── notificationService.js         ← Business logic for notifications
├── routes/
│   └── notification.routes.js         ← API endpoints for notifications
├── models/
│   └── notification.model.js          ← Database model for notifications
└── migrations/
    └── 20251007000000-create-notifications-table.js ← Database setup
```

---

## 🔍 Understanding Each Component

### 1. **Routes** (`notification.routes.js`)
**What it is**: The "menu" of your API - defines what URLs your app responds to.

**Think of it like**: A restaurant menu that lists what dishes you can order.

**What it does**:
- `GET /notifications` - "Get my notifications"
- `PATCH /notifications/:id/read` - "Mark this notification as read"
- `DELETE /notifications/:id` - "Delete this notification"
- `POST /notifications` - "Create a new notification" (admin only)

**Example**:
```javascript
// When someone visits GET /api/notifications
router.get('/', notificationController.getUserNotifications);
```

### 2. **Controllers** (`notification.controller.js`)
**What it is**: The "waiter" that takes your order and brings your food.

**Think of it like**: A waiter who understands what you want and coordinates with the kitchen.

**What it does**:
- Receives requests from routes
- Validates the request data
- Calls the appropriate service functions
- Formats and sends the response back

**Example**:
```javascript
// Get user notifications
exports.getUserNotifications = async (req, res, next) => {
  const userId = req.user.id;
  const notifications = await NotificationService.getUserNotifications(userId);
  res.json({ status: 'success', data: notifications });
};
```

### 3. **Services** (`notificationService.js`)
**What it is**: The "kitchen" where the actual work happens.

**Think of it like**: The kitchen staff who prepare your food according to recipes.

**What it does**:
- Contains all the business logic
- Interacts with the database
- Handles complex operations like filtering and sorting
- Can be reused by multiple controllers

**Example**:
```javascript
// Create a notification
static async createNotification(notificationData) {
  const notification = await Notification.create(notificationData);
  // Maybe send push notification here
  return notification;
}
```

### 4. **Models** (`notification.model.js`)
**What it is**: The "recipe book" that defines how data is structured.

**Think of it like**: The blueprint that defines what a notification looks like.

**What it does**:
- Defines the structure of notifications in the database
- Sets up relationships with other data (like users)
- Provides validation rules

**Example**:
```javascript
// A notification has these fields:
{
  id: "unique identifier",
  title: "Payment Due Soon",
  message: "Your payment of 500 EGP is due in 3 days",
  priority: "high",
  is_read: false
}
```

---

## 🔄 How It All Works Together

Let's trace what happens when a user wants to see their notifications:

### Step 1: User Makes Request
```
User's Phone App → GET /api/notifications
```

### Step 2: Route Receives Request
```javascript
// notification.routes.js
router.get('/', notificationController.getUserNotifications);
```
*"Someone wants to get notifications, let me pass this to the controller"*

### Step 3: Controller Processes Request
```javascript
// notification.controller.js
exports.getUserNotifications = async (req, res, next) => {
  const userId = req.user.id; // Get user ID from login token
  // Call the service to do the work
  const notifications = await NotificationService.getUserNotifications(userId);
  // Send response back
  res.json({ status: 'success', data: notifications });
};
```
*"I need to get notifications for this user, let me ask the service"*

### Step 4: Service Does the Work
```javascript
// notificationService.js
static async getUserNotifications(userId, options = {}) {
  const notifications = await Notification.findAll({
    where: { user_id: userId, is_read: false },
    order: [['priority', 'DESC'], ['created_at', 'DESC']]
  });
  return notifications;
}
```
*"Let me query the database and get the user's unread notifications, sorted by priority"*

### Step 5: Response Goes Back
```
Database → Service → Controller → Route → User's Phone App
```

---

## 🔌 API Endpoints

### For Regular Users

#### Get Notifications
```http
GET /api/notifications?limit=10&unreadOnly=true
```
**What it does**: Gets notifications for the logged-in user
**Parameters**:
- `limit`: How many to return (default: 20)
- `unreadOnly`: Only unread notifications (true/false)
- `category`: Filter by category (payment, security, etc.)

#### Mark as Read
```http
PATCH /api/notifications/123/read
```
**What it does**: Marks notification 123 as read

#### Delete Notification
```http
DELETE /api/notifications/123
```
**What it does**: Permanently deletes notification 123

#### Mark All as Read
```http
PATCH /api/notifications/read-all
```
**What it does**: Marks ALL notifications as read for the user

#### Get Unread Count
```http
GET /api/notifications/unread-count
```
**What it does**: Returns just the number of unread notifications

### For Administrators

#### Create Notification
```http
POST /api/notifications
Content-Type: application/json

{
  "userIds": ["user1", "user2"],
  "title": "System Maintenance",
  "message": "System will be down Sunday 2-4 AM",
  "priority": "medium",
  "category": "system"
}
```
**What it does**: Creates notifications for specified users

---

## 📋 Common Tasks

### Adding a New Notification Type

1. **Add the type to your service**:
```javascript
// In notificationService.js
static async generateMaintenanceNotification(users) {
  await this.createBulkNotifications(users, {
    type: 'maintenance',
    title: 'Scheduled Maintenance',
    message: 'System will be down for maintenance',
    priority: 'medium',
    category: 'system'
  });
}
```

2. **Call it from your business logic**:
```javascript
// When maintenance is scheduled
await NotificationService.generateMaintenanceNotification(allUserIds);
```

### Customizing Notifications by Role

The system automatically shows different notifications based on user role:

- **Admins see**: System alerts, pending requests, security events
- **Technicians see**: New assignments, visit reminders
- **Clients see**: Payment reminders, visit confirmations

### Setting Up Automatic Notifications

You can trigger notifications automatically when certain events happen:

```javascript
// When a new assignment is created
await NotificationService.generateAssignmentNotification(assignment);

// When a payment is due soon
await NotificationService.generatePaymentReminderNotification(installment);
```

---

## 🔧 Troubleshooting

### Common Issues

#### 1. "Notification table doesn't exist"
**Problem**: Database migration hasn't been run
**Solution**: 
```bash
npx sequelize-cli db:migrate
```

#### 2. "User can't see notifications"
**Problem**: User isn't authenticated or doesn't have permission
**Solution**: Check if user is logged in and has valid token

#### 3. "Notifications not showing up"
**Problem**: Might be filtered out or expired
**Solution**: Check notification filters and expiration dates

#### 4. "Can't create notifications"
**Problem**: Missing required fields or insufficient permissions
**Solution**: Ensure all required fields are provided and user has admin role

### Debugging Tips

1. **Check the logs**: Look for error messages in the console
2. **Test the API**: Use tools like Postman to test endpoints directly
3. **Check permissions**: Make sure users have the right roles
4. **Verify data**: Check if the notification data is correctly structured

---

## 👥 For Non-Technical People

### What is this notification system?

Think of the notification system like a smart secretary for your business app. It automatically tells people about important things happening:

- **For Managers (Admins)**: "You have 5 pending requests to review"
- **For Field Workers (Technicians)**: "You have a visit scheduled with John at 2 PM"
- **For Customers (Clients)**: "Your payment of $100 is due in 3 days"

### How does it help your business?

1. **Keeps everyone informed**: No one misses important deadlines or tasks
2. **Reduces manual work**: Automatically creates reminders instead of manual calls
3. **Improves customer service**: Clients get timely reminders about payments
4. **Increases efficiency**: Technicians know their schedule immediately
5. **Better oversight**: Managers can see what needs attention

### What can you customize?

- **What notifications to send**: Payment reminders, appointment confirmations, etc.
- **Who gets them**: Different notifications for different user types
- **When to send them**: Immediate, daily, weekly
- **How urgent they are**: High priority (red), medium (yellow), low (green)

### Real-world examples:

1. **Payment Reminder**: 
   - *When*: 3 days before payment due
   - *Who*: The client
   - *Message*: "Hi John, your payment of $500 is due on Friday"

2. **New Assignment**:
   - *When*: When admin assigns a job
   - *Who*: The technician
   - *Message*: "New job: Visit ABC Company for filter maintenance"

3. **Security Alert**:
   - *When*: Suspicious login detected
   - *Who*: All administrators
   - *Message*: "Unusual login attempt detected from new location"

### How to manage notifications:

- **View all notifications**: Like checking your phone's notification panel
- **Mark as read**: Like swiping away notifications you've seen
- **Delete old ones**: Clean up notifications you don't need anymore
- **Create new ones**: Send announcements to users (admin only)

---

## 🚀 Getting Started

### For Developers

1. **Run the migration** to create the notification table:
   ```bash
   npx sequelize-cli db:migrate
   ```

2. **Test the endpoints** using the API documentation above

3. **Add notification triggers** to your business logic where appropriate

### For Business Users

1. **Log into the admin panel** (if you have admin access)
2. **Navigate to notifications** section
3. **Create announcements** for users as needed
4. **Monitor notification metrics** to see engagement

---

## 📚 Additional Resources

- **API Documentation**: See the main API documentation for detailed endpoint specs
- **Database Schema**: Check the migration files for database structure
- **Error Codes**: Refer to the error handling documentation
- **Security**: Review the authentication and authorization guides

---

*This guide was created to make the notification system accessible to developers of all experience levels. If you have questions or suggestions for improvement, please reach out to the development team.*