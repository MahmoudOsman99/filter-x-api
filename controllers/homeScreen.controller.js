/**
 * HOME SCREEN CONTROLLER
 * 
 * This file handles the main home screen data for the Filter-X mobile application.
 * It provides role-specific dashboard information for admins, technicians, and clients.
 * 
 * The home screen is the first thing users see when they open the app, so it needs to:
 * - Load quickly with relevant information
 * - Show different data based on user role
 * - Include notifications and system status
 * - Provide easy access to important features
 * 
 * Author: Filter-X Development Team
 * Last Updated: October 2025
 */

// Import required modules
const {
    Client,
    TechnicalVisit,
    Installment,
    InstallmentPayment,
    User,
    DailyAssignment,
    ClientRequest,
    AdminActivity,
    Technician,
    TechnicianCommission,
    Notification,
} = require('../models');
const sequelize = require('../config/database').default;
const { Op } = require('sequelize');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const notificationController = require('./notification.controller'); // Import notification controller

/**
 * HOME SCREEN DATA ENDPOINT
 * 
 * This is the main endpoint that mobile apps call to get home screen data.
 * It returns different information based on the user's role (admin, technician, client).
 * 
 * Response includes:
 * - User profile information
 * - Role-specific dashboard data
 * - Recent notifications
 * - System status
 * 
 * The data is customized for each role to show the most relevant information.
 */
// Home Screen Data for Mobile App
exports.getHomeScreenData = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const userRole = req.user.role;

    let homeData = {};

    // Base data for all users
    const baseData = {
        user: {
            id: req.user.id,
            name: req.user.full_name,
            role: req.user.role,
            phone: req.user.phone,
            email: req.user.email
        },
        // Get notifications using the notification controller's helper function
        notifications: await notificationController.generateHomeScreenNotifications(userId, userRole),
        system_status: 'online'
    };

    // Role-specific data generation
    // Different user roles see different information on their home screen
    switch (userRole) {
        case 'admin':
            homeData = await getAdminHomeData(userId);
            break;
        case 'technician':
            homeData = await getTechnicianHomeData(userId);
            break;
        case 'client':
            homeData = await getClientHomeData(userId);
            break;
        case 'employee':
            homeData = await getEmployeeHomeData(userId);
            break;
        default:
            return next(new AppError('Invalid user role', 400));
    }

    // Combine base data with role-specific data
    const response = { ...baseData, ...homeData };

    // Send successful response to the mobile app
    res.status(200).json({
        status: 'success',
        data: response
    });
});

/**
 * ADMIN HOME DATA
 * 
 * This function generates dashboard data specifically for admin users.
 * Admins need to see system-wide statistics and recent activities.
 * 
 * Includes:
 * - Total counts (users, clients, installments)
 * - Revenue information
 * - Pending items that need attention
 * - Recent system activities
 */
// Admin specific home data
const getAdminHomeData = async (userId) => {
    // Set up date ranges for calculations
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // Fetch all admin dashboard data in parallel for better performance
    // Using Promise.all means all queries run at the same time instead of one after another
    const [
        totalUsers,           // Count of active users in the system
        totalClients,         // Count of all clients
        activeInstallments,   // Count of active payment installments
        monthlyRevenue,       // Revenue for current month
        pendingVisits,        // Technical visits that need to be completed
        recentActivities      // Recent admin activities for the activity log
    ] = await Promise.all([
        // Count active users
        User.count({ where: { is_active: true } }),

        // Count all clients
        Client.count(),

        // Count active installments
        Installment.count({ where: { status: 'active' } }),

        // Calculate monthly revenue from installment payments using raw SQL
        sequelize.query(`
      SELECT COALESCE(SUM(payment_amount), 0) as revenue 
      FROM installment_payments 
      WHERE payment_date >= :startOfMonth
    `, {
            replacements: { startOfMonth },
            type: sequelize.QueryTypes.SELECT
        }),

        // Count pending technical visits
        TechnicalVisit.count({ where: { status: 'pending' } }),

        // Get recent admin activities with user information
        AdminActivity.findAll({
            limit: 5,
            order: [['created_at', 'DESC']], // Most recent first
            include: [{ model: User, as: 'Admin', attributes: ['full_name'] }] // Include admin name
        })
    ]);

    // Return structured admin dashboard data
    return {
        dashboard: {
            total_users: totalUsers,                              // Number of active users
            total_clients: totalClients,                          // Number of clients
            active_installments: activeInstallments,              // Number of active payment plans
            monthly_revenue: parseFloat(monthlyRevenue[0].revenue), // Revenue for current month
            pending_visits: pendingVisits                         // Technical visits waiting to be completed
        },
        recent_activities: recentActivities.map(activity => ({
            id: activity.id,
            action: activity.action_type,                         // What action was performed
            user: activity.Admin?.full_name,                      // Who performed it
            timestamp: activity.created_at,                       // When it happened
            details: activity.details                             // Additional details
        }))
    };
};

/**
 * TECHNICIAN HOME DATA
 * 
 * This function generates dashboard data specifically for technician users.
 * Technicians need to see their assignments and work-related information.
 * 
 * Includes:
 * - Today's assignments and schedule
 * - Previous assignments for reference
 * - Performance metrics (completed visits, commission)
 * - Work statistics
 */
// Technician specific home data
const getTechnicianHomeData = async (userId) => {
    // Set up date ranges for technician calculations
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // Fetch all technician data in parallel
    const [
        todayAssignments,     // Assignments scheduled for today
        previousAssignments,  // Recent past assignments for reference
        completedVisits,      // Visits completed today
        pendingVisits,        // Visits still pending today
        // todayCommissions,     // Commission earned today from technical visits and installments
        // monthlyCommission,    // Commission earned this month
        // lifetimeCommission,   // Total commission earned lifetime
        // paidCommission,       // Total commission that has been paid out
        // unpaidCommission      // Total commission not yet paid out
    ] = await Promise.all([
        // Get today's assignments with client information
        DailyAssignment.findAll({
            where: {
                technician_id: userId,
                assignment_date: { [Op.between]: [startOfDay, endOfDay] }
            },
            include: [{ model: Client, attributes: ['name', 'phone', 'phone2', 'address', 'latitude', 'longitude'] }]
        }),

        // Get recent previous assignments for reference
        DailyAssignment.findAll({
            where: {
                technician_id: userId,
                // Note: Commented out date filter to show all previous assignments
                assignment_date: { [Op.lt]: startOfDay }
            },
            include: [{ model: Client, attributes: ['name', 'phone', 'address'] }],
            order: [['assignment_date', 'DESC']], // Most recent first
            limit: 5
        }),

        // Count completed visits today
        TechnicalVisit.count({
            where: {
                technician_id: userId,
                visit_date: { [Op.between]: [startOfDay, endOfDay] },
                status: 'completed'
            }
        }),

        // Count pending visits today
        TechnicalVisit.count({
            where: {
                technician_id: userId,
                visit_date: { [Op.between]: [startOfDay, endOfDay] },
                status: 'pending'
            }
        }),

        // Get today's commission from both technical visits and installment payments
    //     sequelize.query(`
    //   SELECT COALESCE(SUM(commission_amount), 0) as commission
    //   FROM technician_commissions 
    //   WHERE technician_id = :technicianId 
    //   AND DATE(created_at) = CURRENT_DATE()
    // `, {
    //         replacements: { technicianId: userId },
    //         type: sequelize.QueryTypes.SELECT
    //     }),

        // Calculate monthly commission using raw SQL
    //     sequelize.query(`
    //   SELECT COALESCE(SUM(commission_amount), 0) as commission
    //   FROM technician_commissions 
    //   WHERE technician_id = :technicianId 
    //   AND MONTH(created_at) = MONTH(CURRENT_DATE())
    //   AND YEAR(created_at) = YEAR(CURRENT_DATE())
    // `, {
    //         replacements: { technicianId: userId },
    //         type: sequelize.QueryTypes.SELECT
    //     }),

        // Get lifetime commission for this technician
    //     sequelize.query(`
    //   SELECT COALESCE(SUM(commission_amount), 0) as commission
    //   FROM technician_commissions 
    //   WHERE technician_id = :technicianId
    // `, {
    //         replacements: { technicianId: userId },
    //         type: sequelize.QueryTypes.SELECT
    //     }),

        // Get paid commission (using is_paid field)
    //     sequelize.query(`
    //   SELECT COALESCE(SUM(commission_amount), 0) as commission
    //   FROM technician_commissions 
    //   WHERE technician_id = :technicianId 
    //   AND is_paid = true
    // `, {
    //         replacements: { technicianId: userId },
    //         type: sequelize.QueryTypes.SELECT
    //     }),

        // Get unpaid commission
    //     sequelize.query(`
    //   SELECT COALESCE(SUM(commission_amount), 0) as commission
    //   FROM technician_commissions 
    //   WHERE technician_id = :technicianId 
    //   AND (is_paid = false OR is_paid IS NULL)
    // `, {
    //         replacements: { technicianId: userId },
    //         type: sequelize.QueryTypes.SELECT
    //     })
    ]);

    // Return structured technician dashboard data
    return {
        dashboard: {
            today_assignments_count: todayAssignments.length,           // Number of assignments today
            completed_visits: completedVisits,                    // Visits completed today
            pending_visits: pendingVisits,                        // Visits still pending today
            // today_commissions: parseFloat(todayCommissions[0].commission), // Commission earned today
            // monthly_commission: parseFloat(monthlyCommission[0].commission), // Commission earned this month
            // lifetime_commission: parseFloat(lifetimeCommission[0].commission), // Total commission earned lifetime
            // paid_commission: parseFloat(paidCommission[0].commission), // Commission that has been paid out
            // unpaid_commission: parseFloat(unpaidCommission[0].commission) // Commission not yet paid out
        },
        today_schedule: todayAssignments.map(assignment => ({
            id: assignment.id,
            assignment_date: assignment.assignment_date,
            client_name: assignment.Client?.name,
            client_phone: assignment.Client?.phone,
            client_phone2: assignment.Client?.phone2,
            client_location: {
                latitude: assignment.Client?.latitude ?? null,
                longitude: assignment.Client?.longitude ?? null
            },
            address: assignment.Client?.address,
            assignment_type: assignment.assignment_type,
            priority: assignment.priority,
            status: assignment.status
        })),
        previous_assignments: previousAssignments.map(assignment => ({
            id: assignment.id,
            assignment_date: assignment.assignment_date,
            client_name: assignment.Client?.name,
            // client_phone: assignment.Client?.phone,
            // address: assignment.Client?.address,
            assignment_type: assignment.assignment_type,
            priority: assignment.priority,
            status: assignment.status
        })),
    };
};

/**
 * CLIENT HOME DATA
 * 
 * This function generates dashboard data specifically for client users.
 * Clients need to see their payment information and service history.
 * 
 * Includes:
 * - Client profile information
 * - Active payment installments
 * - Upcoming technical visits
 * - Payment history
 * - Total amount spent
 */
// Client specific home data
const getClientHomeData = async (userId) => {
    // First find the client record associated with this user
    // Note: Users and Clients are separate tables - users handle login, clients handle business data
    const clientData = await Client.findOne({
        where: { user_id: userId },
        attributes: ['id', 'cardNumber', 'name', 'phone', 'phone2', 'address', 'registration_date']
    });

    // If no client record found, this user isn't set up as a client yet
    if (!clientData) return next(new AppError("Client profile not found", 404));
    const client_id = clientData.id;

    // Fetch all client-related data in parallel
    const [
        activeInstallments,   // Current payment plans
        upcomingVisits,       // Scheduled technical visits
        recentPayments,       // Recent payment history
        totalSpentInstallments, // Total amount paid in installments by this client
        totalSpentTechnicalVisits, // Total amount spent on technical visits
        recentTechnicalVisits,   // Recent technical visit history
        upcomingTechnicalVisits  // Upcoming technical visits with costs
    ] = await Promise.all([
        // Get active payment installments for this client
        Installment.findAll({
            where: {
                client_id: client_id,
                status: 'active'
            },
            // attributes: ['id', 'monthly_payment', 'remaining_amount', 'end_date'],
            limit: 10
        }),

        // Get upcoming technical visits
        TechnicalVisit.findAll({
            where: {
                client_id: client_id,
                visit_date: { [Op.gte]: new Date() },  // Future visits only
                status: { [Op.in]: ['scheduled', 'confirmed'] }
            },
            include: [{ model: Technician, attributes: ['name', 'phone'] }],
            limit: 3
        }),

        // Get recent payment history, the installment payments do not have client_id, installment has, so we need to find by installment_id
        InstallmentPayment.findAll({
            //   where: { installment_id: { [Op.in]: sequelize.literal(`(SELECT id FROM installments WHERE client_id = ${client_id})`) } },
            include: [{ model: Installment, where: { client_id: client_id } }],
            order: [['payment_date', 'DESC']], // Most recent first
            limit: 5
        }),

        // Calculate total amount spent by this client on installments
       InstallmentPayment.sum('payment_amount', {
        where: {
            client_id: client_id
        }
       }),
    //     sequelize.query(`
    //   SELECT COALESCE(SUM(ip.payment_amount), 0) as total
    //   FROM installment_payments ip
    //   JOIN installments i ON ip.installment_id = i.id
    //   WHERE i.client_id = :clientId
    // `, {
    //         replacements: { clientId: client_id },
    //         type: sequelize.QueryTypes.SELECT
    //     }),

        // Calculate total amount spent by this client on technical visits
        sequelize.query(`
      SELECT COALESCE(SUM(paid_amount), 0) as total
      FROM technical_visits 
      WHERE client_id = :clientId AND status = 'completed'
    `, {
            replacements: { clientId: client_id },
            type: sequelize.QueryTypes.SELECT
        }),
        // sequelize.query(`
        //   SELECT COALESCE(SUM(paid_amount), 0) as total
        //   FROM technical_visits 
        //   WHERE client_id = :clientId AND status = 'completed'
        // `, {
        //   replacements: { clientId: client_id },
        //   type: sequelize.QueryTypes.SELECT
        // }),

        // Get recent technical visit history for this client
        sequelize.query(`
      SELECT id, visit_date, visit_type, total_cost, paid_amount, 
             remaining_amount, status, notes,
             (SELECT name FROM technicians WHERE id = technical_visits.technician_id) as technician_name
      FROM technical_visits 
      WHERE client_id = :clientId 
      ORDER BY visit_date DESC 
      LIMIT 5
    `, {
            replacements: { clientId: client_id },
            type: sequelize.QueryTypes.SELECT
        }),

        // Get upcoming technical visits with estimated costs, this is the where condition AND visit_date >= CURRENT_DATE() using sequelize orm
        TechnicalVisit.findAll({
            where: {
                client_id: client_id,
                visit_date: { [Op.gte]: new Date() },  // Future visits only
                status: { [Op.in]: ['scheduled', 'in_progress'] }
            },
            //   include: [{ model: Technician, attributes: ['name', 'phone'] }],
            limit: 3
        }),

        // sequelize.query(`
        //   SELECT id, visit_date, visit_type, total_cost, status, notes,
        //          (SELECT name FROM technicians WHERE id = technical_visits.technician_id) as technician_name,
        //          (SELECT phone FROM technicians WHERE id = technical_visits.technician_id) as technician_phone
        //   FROM technical_visits 
        //   WHERE client_id = :clientId 
        //   AND visit_date >= CURRENT_DATE()
        //   AND status IN ('scheduled', 'confirmed', 'in_progress')
        //   ORDER BY visit_date ASC 
        //   LIMIT 3
        // `, {
        //   replacements: { clientId: client_id },
        //   type: sequelize.QueryTypes.SELECT
        // }),

        // Alternative SQL query approach (commented out but kept for reference)
        // sequelize.query(`
        //   SELECT COALESCE(SUM(amount), 0) as total
        //   FROM installment_payments 
        //   WHERE client_id = :clientId
        // `, {
        //   replacements: { clientId: client_id },
        //   type: sequelize.QueryTypes.SELECT
        // })
    ]);
//     let test = await InstallmentPayment.findAll({
//         include: [{ model: Installment,
//              where: { client_id: client_id },
//              attributes: [],
//              }],
//              attributes: [
//                 [sequelize.fn('SUM', sequelize.col('payment_amount')), 'total']
//              ], 
//              raw: true,
//     });
//     const payments = await InstallmentPayment.findAll({
//   include: [{
//     model: Installment,
//     where: { client_id: client_id },
//     attributes: [] // لا تجلب أي أعمدة من Installment
//   }],
//             attributes: [
//                 [sequelize.fn('SUM', sequelize.col('payment_amount')), 'total_payment']
//             ],
//   raw: true,
// });
// const totalPayment = payments[0].total_payment;
//     console.log("Test Data: ", test[0].total);

    // Return structured client dashboard data
    return {
        profile: {
            cardNumber: clientData.cardNumber,                  // Client's card number 
            name: clientData.name,                                // Client's name
            phone: clientData.phone,                              // Contact phone
            phone2: clientData.phone2,                            // Contact phone 2
            address: clientData.address,                          // Client's address
            member_since: clientData.registration_date            // When they became a client
        },
        dashboard: {
            active_installments: activeInstallments.length,       // Number of active payment plans
            total_spent_installments: parseFloat(totalSpentInstallments), // Total amount spent on installments
            total_spent_technical_visits: parseFloat(totalSpentTechnicalVisits[0].total), // Total amount spent on technical visits
            // total_spent: parseFloat(totalSpentInstallments[0].total) + parseFloat(totalSpentTechnicalVisits[0].total), // Combined total spending
            upcoming_visits: upcomingVisits.length,               // Number of scheduled visits (legacy)
            upcoming_technical_visits: upcomingTechnicalVisits.length, // Number of scheduled technical visits
            payment_status: activeInstallments.length > 0 ? 'active' : 'none' // Whether they have active payments
        },
        // Detailed list of active installments
        active_installments: activeInstallments.map(installment => ({
            id: installment.id,
            monthly_payment: installment.monthly_payment,          // How much to pay each month
            remaining_amount: installment.remaining_amount,        // How much is left to pay
            due_date: installment.end_date,                         // When the next payment is due
            notes: installment.notes,
            type: installment.installment_type                                   // Any special notes
        })),
        // Detailed list of upcoming visits
        upcoming_visits: upcomingVisits.map(visit => ({
            id: visit.id,
            visit_date: visit.visit_date,                          // When the visit is scheduled
            technician_name: visit.Technician?.name,               // Who is coming to visit
            technician_phone: visit.Technician?.phone,             // Technician's contact number
            status: visit.status                                   // Visit status (scheduled, confirmed, etc.)
        })),
        // Detailed list of recent payments
        recent_payments: recentPayments.map(payment => ({
            id: payment.id,
            installment_id: payment.installment_id,                // Which installment this payment was for
            amount: payment.payment_amount,                        // How much was paid
            payment_date: payment.payment_date,                    // When it was paid
            payment_method: payment.payment_method,                 // How it was paid (cash, card, etc.)
            notes: payment.notes                                     // Any additional notes
        })),
        // Recent technical visit history
        recent_technical_visits: recentTechnicalVisits.map(visit => ({
            id: visit.id,
            visit_date: visit.visit_date,                          // When the visit happened
            visit_type: visit.visit_type,                          // Type of visit (maintenance, repair, etc.)
            total_cost: parseFloat(visit.total_cost),              // Total cost of the visit
            paid_amount: parseFloat(visit.paid_amount),            // Amount paid for the visit
            remaining_amount: parseFloat(visit.remaining_amount),  // Remaining amount if any
            status: visit.status,                                  // Visit status
            technician_name: visit.technician_name,               // Technician who performed the visit
            notes: visit.notes                                     // Visit notes
        })),
        // Upcoming technical visits with costs
        upcoming_technical_visits: upcomingTechnicalVisits.map(visit => ({
            id: visit.id,
            visit_date: visit.visit_date,                          // When the visit is scheduled
            visit_type: visit.visit_type,                          // Type of visit
            estimated_cost: parseFloat(visit.total_cost),          // Estimated cost if available
            status: visit.status,                                  // Visit status
            technician_name: visit.technician_name,               // Assigned technician
            technician_phone: visit.technician_phone,             // Technician's contact
            notes: visit.notes                                     // Visit notes
        }))
    };
};

/**
 * GET NOTIFICATIONS ENDPOINT
 * 
 * This endpoint returns notifications for the current user.
 * It's a simpler version that just gets notifications without the full home screen data.
 * 
 * This endpoint is kept for backward compatibility but now uses the
 * notification controller for consistent behavior.
 */
// Get Notifications for Users (API endpoint)
exports.getNotifications = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const userRole = req.user.role;
    const limit = parseInt(req.query.limit) || 10;

    // Use the notification controller's helper function to get notifications
    const notifications = await notificationController.generateHomeScreenNotifications(userId, userRole, limit);

    // Get unread count from notification service
    const NotificationService = require('../services/notificationService');
    let unreadCount;
    try {
        unreadCount = await NotificationService.getUnreadCount(userId);
    } catch (error) {
        // Fallback to counting from current notifications
        unreadCount = notifications.filter(n => !n.is_read).length;
    }

    res.status(200).json({
        status: 'success',
        data: {
            notifications: notifications,
            total: notifications.length,
            unread_count: unreadCount
        }
    });
});

/**
 * EMPLOYEE HOME DATA
 * 
 * This function generates dashboard data specifically for employee users.
 * Employees (responsible for creating technical visits) need to see their performance metrics.
 * 
 * Includes:
 * - Technical visits they created and their revenue impact
 * - Monthly performance metrics
 * - Revenue generated through their created technical visits
 * - Client satisfaction metrics from their managed visits
 */
// Employee specific home data
const getEmployeeHomeData = async (userId) => {
    // Set up date ranges for employee calculations
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

    // Fetch all employee performance data in parallel
    const [
        technicalVisitsCreated,        // Technical visits created by this employee
        monthlyRevenueGenerated,       // Revenue from technical visits they created this month
        todayRevenueGenerated,         // Revenue generated today from their visits
        completedVisitsThisMonth,      // Completed visits from their created visits this month
        pendingVisitsCreated,          // Pending visits they created
        recentCreatedVisits           // Recent technical visits they created
    ] = await Promise.all([
        // Count technical visits created by this employee
        sequelize.query(`
      SELECT COUNT(*) as count
      FROM technical_visits 
      WHERE responsible_employee_id = :employeeId
    `, {
            replacements: { employeeId: userId },
            type: sequelize.QueryTypes.SELECT
        }),

        // Calculate monthly revenue from technical visits they created
        sequelize.query(`
      SELECT COALESCE(SUM(paid_amount), 0) as revenue
      FROM technical_visits 
      WHERE responsible_employee_id = :employeeId 
      AND MONTH(visit_date) = MONTH(CURRENT_DATE())
      AND YEAR(visit_date) = YEAR(CURRENT_DATE())
      AND status = 'completed'
    `, {
            replacements: { employeeId: userId },
            type: sequelize.QueryTypes.SELECT
        }),

        // Calculate today's revenue from technical visits they created
        sequelize.query(`
      SELECT COALESCE(SUM(paid_amount), 0) as revenue
      FROM technical_visits 
      WHERE responsible_employee_id = :employeeId 
      AND DATE(visit_date) = CURRENT_DATE()
      AND status = 'completed'
    `, {
            replacements: { employeeId: userId },
            type: sequelize.QueryTypes.SELECT
        }),

        // Count completed visits this month from their created visits
        sequelize.query(`
      SELECT COUNT(*) as count
      FROM technical_visits 
      WHERE responsible_employee_id = :employeeId 
      AND MONTH(visit_date) = MONTH(CURRENT_DATE())
      AND YEAR(visit_date) = YEAR(CURRENT_DATE())
      AND status = 'completed'
    `, {
            replacements: { employeeId: userId },
            type: sequelize.QueryTypes.SELECT
        }),

        // Count pending visits they created
        sequelize.query(`
      SELECT COUNT(*) as count
      FROM technical_visits 
      WHERE responsible_employee_id = :employeeId 
      AND status IN ('scheduled', 'in_progress')
    `, {
            replacements: { employeeId: userId },
            type: sequelize.QueryTypes.SELECT
        }),

        // Get recent technical visits they created with details
        sequelize.query(`
      SELECT tv.id, tv.visit_date, tv.visit_type, tv.total_cost, 
             tv.paid_amount, tv.status,
             c.name as client_name, c.phone as client_phone,
             t.name as technician_name
      FROM technical_visits tv
      LEFT JOIN clients c ON tv.client_id = c.id
      LEFT JOIN technicians t ON tv.technician_id = t.id
      WHERE tv.responsible_employee_id = :employeeId 
      ORDER BY tv.created_at DESC 
      LIMIT 10
    `, {
            replacements: { employeeId: userId },
            type: sequelize.QueryTypes.SELECT
        })
    ]);

    // Return structured employee dashboard data
    return {
        dashboard: {
            technical_visits_created: parseInt(technicalVisitsCreated[0].count), // Total visits created by employee
            monthly_revenue_generated: parseFloat(monthlyRevenueGenerated[0].revenue), // Revenue generated this month
            today_revenue_generated: parseFloat(todayRevenueGenerated[0].revenue), // Revenue generated today
            completed_visits_this_month: parseInt(completedVisitsThisMonth[0].count), // Completed visits this month
            pending_visits_created: parseInt(pendingVisitsCreated[0].count) // Pending visits they created
        },
        recent_created_visits: recentCreatedVisits.map(visit => ({
            id: visit.id,
            visit_date: visit.visit_date,                          // When the visit is/was scheduled
            visit_type: visit.visit_type,                          // Type of visit (maintenance, repair, etc.)
            total_cost: parseFloat(visit.total_cost),              // Total cost of the visit
            paid_amount: parseFloat(visit.paid_amount),            // Amount paid for the visit
            status: visit.status,                                  // Visit status
            client_name: visit.client_name,                        // Client name
            client_phone: visit.client_phone,                      // Client contact
            technician_name: visit.technician_name                 // Assigned technician
        })),
        performance_metrics: {
            avg_visit_value: technicalVisitsCreated[0].count > 0 ?
                parseFloat(monthlyRevenueGenerated[0].revenue) / parseInt(completedVisitsThisMonth[0].count || 1) : 0,
            completion_rate: technicalVisitsCreated[0].count > 0 ?
                (parseInt(completedVisitsThisMonth[0].count) / parseInt(technicalVisitsCreated[0].count)) * 100 : 0,
            monthly_target_progress: (parseFloat(monthlyRevenueGenerated[0].revenue) / 10000) * 100 // Assuming 10,000 EGP monthly target
        }
    };
};

/**
 * EXPORT CONTROLLER FUNCTIONS
 * 
 * This makes the controller functions available to the route files.
 * Other files can import these functions like:
 * 
 * const homeScreenController = require('../controllers/homeScreen.controller');
 */
module.exports = exports;