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
} = require('../models');
const sequelize = require('../config/database');
const { Op } = require('sequelize');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');

// Helper function for getting notifications (used internally)
const getNotificationsHelper = async (userId, userRole, limit = 5) => {
  const notifications = [];
  const now = new Date();
  
  try {
    switch (userRole) {
      case 'admin':
        // Admin notifications: System alerts, security events, pending actions
        const [systemIssues, pendingRequests, securityAlerts] = await Promise.all([
          // System health notifications (mock data for now)
          Promise.resolve({ errors: 0, warnings: 1, uptime: '99.9%' }),
          // Pending client requests
          ClientRequest.count({ where: { status: 'pending' } }),
          // Recent security events from admin activities
          AdminActivity.findAll({
            where: {
              action_type: {
                [Op.in]: ['unauthorized_access', 'suspicious_user_agent', 'rate_limit_exceeded']
              },
              created_at: { [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) }
            },
            limit: 5
          })
        ]);

        // Pending requests
        if (pendingRequests > 0) {
          notifications.push({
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
          });
        }

        // Security alerts
        securityAlerts.forEach(alert => {
          notifications.push({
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
          });
        });
        break;

      case 'technician':
        // Technician notifications: New assignments, visit reminders
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
        
        const todayAssignments = await DailyAssignment.findAll({
          where: {
            technician_id: userId,
            assignment_date: { [Op.between]: [todayStart, todayEnd] },
            status: 'pending'
          },
          include: [{ model: Client, attributes: ['name', 'phone'] }],
          limit: 3
        });

        // Today's assignments
        todayAssignments.forEach(assignment => {
          notifications.push({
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
          });
        });
        break;

      case 'client':
        // Client notifications: Payment reminders, visit confirmations
        const overduePayments = await Installment.findAll({
          where: {
            client_id: userId,
            end_date: { [Op.lt]: new Date() },
            status: 'active'
          },
          limit: 3
        });

        // Overdue payment notifications
        overduePayments.forEach(payment => {
          const daysOverdue = Math.floor((new Date() - new Date(payment.end_date)) / (1000 * 60 * 60 * 24));
          notifications.push({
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
          });
        });
        break;
    }

    // Sort by priority and timestamp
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
    console.error('Error fetching notifications:', error);
    return [];
  }
};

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
    notifications: await getNotificationsHelper(userId, userRole),
    system_status: 'online'
  };

  // Role-specific data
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
    default:
      return next(new AppError('Invalid user role', 400));
  }

  // Combine base data with role-specific data
  const response = { ...baseData, ...homeData };

  res.status(200).json({
    status: 'success',
    data: response
  });
});

// Admin specific home data
const getAdminHomeData = async (userId) => {
  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [
    totalUsers,
    totalClients,
    activeInstallments,
    monthlyRevenue,
    pendingVisits,
    recentActivities
  ] = await Promise.all([
    User.count({ where: { is_active: true } }),
    Client.count(),
    Installment.count({ where: { status: 'active' } }),
    sequelize.query(`
      SELECT COALESCE(SUM(amount), 0) as revenue
      FROM installment_payments 
      WHERE payment_date >= :startOfMonth
    `, {
      replacements: { startOfMonth },
      type: sequelize.QueryTypes.SELECT
    }),
    TechnicalVisit.count({ where: { status: 'pending' } }),
    AdminActivity.findAll({
      limit: 5,
      order: [['created_at', 'DESC']],
      include: [{ model: User, attributes: ['full_name'] }]
    })
  ]);

  return {
    dashboard: {
      total_users: totalUsers,
      total_clients: totalClients,
      active_installments: activeInstallments,
      monthly_revenue: parseFloat(monthlyRevenue[0].revenue),
      pending_visits: pendingVisits
    },
    recent_activities: recentActivities.map(activity => ({
      id: activity.id,
      action: activity.action_type,
      user: activity.User?.full_name,
      timestamp: activity.created_at,
      details: activity.details
    }))
  };
};

// Technician specific home data
const getTechnicianHomeData = async (userId) => {
  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [
    todayAssignments,
    previousAssignments,
    completedVisits,
    pendingVisits,
    monthlyCommission
  ] = await Promise.all([
    DailyAssignment.findAll({
      where: {
        technician_id: userId,
        assignment_date: { [Op.between]: [startOfDay, endOfDay] }
      },
      include: [{ model: Client, attributes: ['name', 'phone', 'address'] }]
    }),
    DailyAssignment.findAll({
        where: {
            technician_id: userId,
            // assignment_date: { [Op.lt]: startOfDay }
        },
        include: [{ model: Client, attributes: ['name', 'phone', 'address'] }],
        order: [['assignment_date', 'DESC']],
        limit: 5
    }),
    TechnicalVisit.count({
      where: {
        technician_id: userId,
        visit_date: { [Op.between]: [startOfDay, endOfDay] },
        status: 'completed'
      }
    }),
    TechnicalVisit.count({
      where: {
        technician_id: userId,
        visit_date: { [Op.between]: [startOfDay, endOfDay] },
        status: 'pending'
      }
    }),
    sequelize.query(`
      SELECT COALESCE(SUM(commission_amount), 0) as commission
      FROM technician_commissions 
      WHERE technician_id = :technicianId 
      AND MONTH(created_at) = MONTH(CURRENT_DATE())
      AND YEAR(created_at) = YEAR(CURRENT_DATE())
    `, {
      replacements: { technicianId: userId },
      type: sequelize.QueryTypes.SELECT
    })
  ]);

  return {
    dashboard: {
      today_assignments: todayAssignments.length,
      completed_visits: completedVisits,
      pending_visits: pendingVisits,
      monthly_commission: parseFloat(monthlyCommission[0].commission)
    },
    today_schedule: todayAssignments.map(assignment => ({
      id: assignment.id,
      assignment_date: assignment.assignment_date,
      client_name: assignment.Client?.name,
      client_phone: assignment.Client?.phone,
      address: assignment.Client?.address,
      assignment_type: assignment.assignment_type,
      priority: assignment.priority,
      status: assignment.status
    })),
    previous_assignments: previousAssignments.map(assignment => ({
      id: assignment.id,
      assignment_date: assignment.assignment_date,
      client_name: assignment.Client?.name,
      client_phone: assignment.Client?.phone,
      address: assignment.Client?.address,
      assignment_type: assignment.assignment_type,
      priority: assignment.priority,
      status: assignment.status
    })),
  };
};

// Client specific home data
const getClientHomeData = async (userId) => {
  // First find the client record
  const clientData = await Client.findOne({
    where: { user_id: userId },
    attributes: ['id', 'name', 'phone', 'address', 'registration_date']
  });

  if (!clientData) return next(new AppError("Client profile not found", 404));
  const client_id = clientData.id;

  const [
    activeInstallments,
    upcomingVisits,
    recentPayments,
    totalSpent
  ] = await Promise.all([
    Installment.findAll({
      where: {
        client_id: client_id,
        status: 'active'
      },
      attributes: ['id', 'monthly_payment', 'remaining_amount', 'end_date'],
      limit: 5
    }),
    TechnicalVisit.findAll({
      where: {
        client_id: client_id,
        visit_date: { [Op.gte]: new Date() },
        status: { [Op.in]: ['scheduled', 'confirmed'] }
      },
      include: [{ model: Technician, include: [{ model: User, attributes: ['full_name', 'phone'] }] }],
      limit: 3
    }),
    InstallmentPayment.findAll({
      where: { client_id: client_id },
      order: [['payment_date', 'DESC']],
      limit: 5
    }),
    sequelize.query(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM installment_payments 
      WHERE client_id = :clientId
    `, {
      replacements: { clientId: client_id },
      type: sequelize.QueryTypes.SELECT
    })
  ]);

  return {
    profile: {
      name: clientData.name,
      phone: clientData.phone,
      address: clientData.address,
      member_since: clientData.registration_date
    },
    dashboard: {
      active_installments: activeInstallments.length,
      total_spent: parseFloat(totalSpent[0].total),
      upcoming_visits: upcomingVisits.length,
      payment_status: activeInstallments.length > 0 ? 'active' : 'none'
    },
    active_installments: activeInstallments.map(installment => ({
      id: installment.id,
      monthly_payment: installment.monthly_payment,
      remaining_amount: installment.remaining_amount,
      due_date: installment.end_date
    })),
    upcoming_visits: upcomingVisits.map(visit => ({
      id: visit.id,
      visit_date: visit.visit_date,
      technician_name: visit.Technician?.User?.full_name,
      technician_phone: visit.Technician?.User?.phone,
      status: visit.status
    })),
    recent_payments: recentPayments.map(payment => ({
      id: payment.id,
      amount: payment.amount,
      payment_date: payment.payment_date,
      payment_method: payment.payment_method
    }))
  };
};

// Get Notifications for Users (API endpoint)
exports.getNotifications = catchAsync(async (req, res, next) => {
  const userId = req.user.id;
  const userRole = req.user.role;
  const limit = parseInt(req.query.limit) || 10;
  
  const notifications = await getNotificationsHelper(userId, userRole, limit);

  res.status(200).json({
    status: 'success',
    data: {
      notifications: notifications,
      total: notifications.length,
      unread_count: notifications.filter(n => !n.is_read).length
    }
  });
});

module.exports = exports;