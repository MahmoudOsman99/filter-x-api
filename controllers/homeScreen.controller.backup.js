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
//   sequelize
} = require('../models');
const sequelize = require('../config/database');
const { Op } = require('sequelize');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { roles } = require('../config/roles');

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
    system_status: 'online' // TODO: Get from admin system state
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
      homeData = { dashboard: {} };
  }

  res.status(200).json({
    status: 'success',
    data: {
      ...baseData,
      ...homeData,
      timestamp: new Date()
    }
  });
});

// Admin Home Screen Data
const getAdminHomeData = async (userId) => {
  const today = new Date();
  const startOfDay = new Date(today.setHours(0, 0, 0, 0));
  const endOfDay = new Date(today.setHours(23, 59, 59, 999));
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [
    totalClients,
    totalTechnicians,
    todayVisits,
    pendingRequests,
    monthlyRevenue,
    overduePayments
  ] = await Promise.all([
    Client.count(),
    User.count({ where: { role: 'technician' } }),
    TechnicalVisit.count({
      where: {
        visit_date: {
          [Op.between]: [startOfDay, endOfDay]
        }
      }
    }),
    ClientRequest.count({
      where: { status: 'pending' }
    }),
    sequelize.query(`
      SELECT COALESCE(SUM(payment_amount), 0) as revenue 
      FROM installment_payments 
      WHERE payment_date >= :startDate
    `, {
      replacements: { startDate: startOfMonth },
      type: sequelize.QueryTypes.SELECT
    }),
    Installment.count({
      where: {
        end_date: { [Op.lt]: new Date() },
        status: { [Op.in]: ['active', 'overdue'] }
      }
    })
  ]);

  return {
    dashboard: {
      total_clients: totalClients,
      total_technicians: totalTechnicians,
      today_visits: todayVisits,
      pending_requests: pendingRequests,
      monthly_revenue: parseFloat(monthlyRevenue[0].revenue),
      overdue_payments: overduePayments
    },
    quick_actions: [
      { id: 'view_reports', title: 'View Reports', icon: 'chart' },
      { id: 'manage_technicians', title: 'Manage Technicians', icon: 'users' },
      { id: 'system_status', title: 'System Status', icon: 'settings' },
      { id: 'emergency_actions', title: 'Emergency Actions', icon: 'alert' }
    ],
    recent_activities: await getRecentActivities(userId, 'admin', 5)
  };
};

// Technician Home Screen Data
const getTechnicianHomeData = async (userId) => {
  const today = new Date();
  const startOfDay = new Date(today.setHours(0, 0, 0, 0));
  const endOfDay = new Date(today.setHours(23, 59, 59, 999));
  let technician = await Technician.findOne({ where: { user_id: userId } });
  if (!technician) return { dashboard: {} };
//   const technicianId = technician.id;

//   const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [
    todayAssignments,
    oldAssignments,
    completedVisits,
    pendingVisits,
    monthlyCommission
  ] = await Promise.all([
    DailyAssignment.findAll({
      where: {
        technician_id: userId,
        assignment_date: {
          [Op.between]: [startOfDay, endOfDay]
        }
      },
      include: [
        {
          model: Client,
          attributes: ['id', 'name', 'phone', 'phone2', 'address']
        }
      ],
    //   limit: 10
    }),
    DailyAssignment.findAll({
        where: {
            technician_id: userId,
            // assignment_date: {
            //     [Op.lt]: startOfDay
            // },
            // status: {
            //     [Op.ne]: 'completed'
            // }
        },
        include: [
        {
          model: Client,
          attributes: ['id', 'name', 'phone', 'address']
        }
        ],
        order: [['assignment_date', 'DESC']],
        limit: 10
    }),

    TechnicalVisit.count({
      where: {
        technician_id: userId,
        visit_date: {
          [Op.between]: [startOfDay, endOfDay]
        },
        status: 'completed'
      }
    }),
    TechnicalVisit.count({
      where: {
        technician_id: userId,
        visit_date: {
          [Op.between]: [startOfDay, endOfDay]
        },
        status: 'pending'
      }
    }),
    // get the query from technician_commissions table by sequelize orm
    // TechnicianCommission.findAll({
    //     attributes: [
    //         [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('commission_amount')), 0), 'commission']
    //     ],
    //     where: {
    //         technician_id: userId,
    //         created_at: {
    //             [Op.gte]: startOfMonth
    //         }
    //     },
    //     raw: true
    // }),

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
    previous_pending_assignments: oldAssignments.map(assignment => ({
      id: assignment.id,
      assignment_date: assignment.assignment_date,
      client_name: assignment.Client?.name,
      client_phone: assignment.Client?.phone,
      address: assignment.Client?.address,
      assignment_type: assignment.assignment_type,
      priority: assignment.priority,
      status: assignment.status
    })),
    quick_actions: [
      { id: 'start_visit', title: 'Start Visit', icon: 'play' },
      { id: 'view_schedule', title: 'View Schedule', icon: 'calendar' },
      { id: 'commission_summary', title: 'Commission Summary', icon: 'dollar' },
      { id: 'client_feedback', title: 'Client Feedback', icon: 'star' }
    ]
  };
};

// Client Home Screen Data
const getClientHomeData = async (userId) => {
    // Find client profile by userId
    // select only id, name, phone, address, registration_date
    const clientData = await Client.findOne({ where: { user_id: userId }, attributes: ['id', 'name', "cardNumber", 'phone', 'address', 'registration_date'] });
    if (!clientData) return next(new AppError("Client profile not found", 404));
    const client_id = clientData.id;

  const [
    // clientData,
    activeInstallments,
    upcomingVisits,
    recentPayments,
    totalSpent
  ] = await Promise.all([
    // Client.findOne({
    //   where: { user_id: client_id },
    //   attributes: ['id', 'name', 'phone', 'address', 'registration_date']
    // }),
    Installment.findAll({
      where: {
        client_id: client_id,
        status: 'active'
      },
      limit: 5,
      order: [['end_date', 'ASC']]
    }),
    TechnicalVisit.findAll({
      where: {
        client_id: client_id,
        // visit_date: { [Op.gte]: new Date() },
        status: { [Op.in]: ['scheduled', 'pending'] }
      },
      limit: 10,
    //   order: [['visit_date', 'ASC']],
        order: [['visit_date', 'DESC']],
      include: [
        {
          model: Technician,
          include: [
            {
              model: User,
              attributes: ['id', 'full_name', 'phone']
            }
          ]
        }
      ]
    }),
    // Get Recent Payments //, attributes: ['id', 'monthly_payment', 'status', "remaining_amount"]
    InstallmentPayment.findAll({
        attributes: ['id', 'installment_id', 'payment_date', 'payment_amount', 'payment_method', 'created_at'],
        include: [
            {
                model: Installment,
                where: { client_id: client_id },
                attributes: ['id', 'monthly_payment', 'status', "remaining_amount"]
            }
        ],
        order: [['payment_date', 'DESC']],
        limit: 10,
    }),
    // sequelize.query(`
    //   SELECT ip.* FROM installment_payments ip
    //   JOIN installments i ON ip.installment_id = i.id
    //   WHERE i.client_id = :client_id
    //   ORDER BY ip.payment_date DESC
    //   LIMIT 10
    // `, {
    //   replacements: { client_id: client_id },
    //   type: sequelize.QueryTypes.SELECT,
    // }),

    // create a totalSELECT COALESCE(SUM(payment_amount), 0) as total
    //   FROM installment_payments 
    //   WHERE installment_id IN (
    //     SELECT id FROM installments WHERE client_id = :client_id
    //   ) by sequilize orm not query
    InstallmentPayment.findAll({
        attributes: [
            [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('payment_amount')), 0), 'total']
        ],
        include: [
            {
                model: Installment,
                where: { client_id: client_id },
                attributes: []
            }
        ],
        raw: true
    })

    // sequelize.query(`
    //   SELECT COALESCE(SUM(payment_amount), 0) as total
    //   FROM installment_payments 
    //   WHERE installment_id IN (
    //     SELECT id FROM installments WHERE client_id = :client_id
    //   )
    // `, {
    //   replacements: { client_id: client_id },
    //   type: sequelize.QueryTypes.SELECT
    // })
  ]);

  return {
    profile: clientData,
    dashboard: {
      active_installments: activeInstallments.length,
      upcoming_visits: upcomingVisits.length,
      total_spent: parseFloat(totalSpent[0].total),
      recentPayments: recentPayments,
      next_payment_due: activeInstallments[0]?.end_date || null
    },
    upcoming_visits: upcomingVisits.map(visit => ({
      id: visit.id,
      visit_date: visit.visit_date,
      visit_type: visit.visit_type,
      technician_name: visit.Technician?.User?.full_name,
      technician_phone: visit.Technician?.User?.phone,
      status: visit.status
    })),
    pending_payments: activeInstallments.map(installment => ({
      id: installment.id,
      due_date: installment.end_date,
      amount: installment.monthly_payment,
      remaining_amount: installment.remaining_amount,
      is_overdue: new Date(installment.end_date) < new Date()
    })),
    quick_actions: [
      { id: 'make_payment', title: 'Make Payment', icon: 'credit-card' },
      { id: 'schedule_visit', title: 'Schedule Visit', icon: 'calendar' },
      { id: 'contact_support', title: 'Contact Support', icon: 'phone' },
      { id: 'view_history', title: 'View History', icon: 'history' }
    ]
  };
};

// Get Recent Activities (helper function)
const getRecentActivities = async (userId, role, limit = 5) => {
  // This is a mock implementation - replace with actual activity logging
  // In a real app, fetch from an Activities table filtered by role/user
//   if (role === roles.ADMIN) {
    // Fetch real admin activities from the database if implemented
    let realActivities = await AdminActivity.findAll({
    //   where: { admin_id: userId },
    //   order: [['created_at', 'DESC']],
    //   limit
    });
    // For now, return mock data
    // realActivities.push(
    //   {
    //     id: activities[0]?.id,
    //     title: activities[0]?.title,
    //     description: activities[0]?.description,
    //     timestamp: activities[0]?.created_at,
    //     type: 'user'
    //   },
    //   {
    //     id: 2,
    //     title: 'System backup',
    //     description: 'Admin initiated a system backup',
    //     timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
    //     type: 'system'
    //   }
    // );
//   }




//   const activities = [
//     {
//       id: 1,
//       title: 'System backup completed',
//       description: 'Daily system backup was successful',
//       timestamp: new Date(Date.now() - 30 * 60 * 1000),
//       type: 'system'
//     },
//     {
//       id: 2,
//       title: 'New client registered',
//       description: 'Ahmed Mohamed has registered as a new client',
//       timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
//       type: 'client'
//     }
//   ];
  
//   return activities.slice(0, limit);
    return realActivities.slice(0, limit);
};

// Helper function for getting notifications (used internally)
const getNotificationsHelper = async (userId, userRole, limit = 10) => {
  const notifications = [];
  const now = new Date();
  
  try {
    switch (userRole) {
      case 'admin':
        // Admin notifications: System alerts, security events, pending actions
        const [systemIssues, pendingRequests, securityAlerts] = await Promise.all([
          // System health notifications
          checkSystemHealth(),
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

        // System health notifications
        if (systemIssues.errors > 0) {
          notifications.push({
            id: 'system_errors',
            type: 'system_alert',
            title: 'System Errors Detected',
            message: `${systemIssues.errors} system errors need attention`,
            priority: 'high',
            category: 'system',
            timestamp: now,
            is_read: false,
            action_type: 'navigate',
            action_url: '/admin/system-health',
            icon: 'alert-triangle',
            metadata: {
              error_count: systemIssues.errors
            }
          });
        }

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
            icon: 'clock',
            metadata: {
              request_count: pendingRequests
            }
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
            icon: 'shield-alert',
            metadata: {
              event_type: alert.action_type,
              ip_address: alert.ip_address
            }
          });
        });
        break;

      case 'technician':
        // Technician notifications: New assignments, visit reminders, commission updates
        const [todayAssignments, upcomingVisits] = await Promise.all([
          // Today's assignments
          DailyAssignment.findAll({
            where: {
              technician_id: userId,
              assignment_date: {
                [Op.between]: [
                  new Date(now.getFullYear(), now.getMonth(), now.getDate()),
                  new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)
                ]
              },
              status: 'pending'
            },
            include: [{ model: Client, attributes: ['name', 'phone'] }],
            limit: 3
          }),
          // Tomorrow's visits
          TechnicalVisit.findAll({
            where: {
              technician_id: userId,
              visit_date: {
                [Op.between]: [
                  new Date(now.getTime() + 24 * 60 * 60 * 1000),
                  new Date(now.getTime() + 48 * 60 * 60 * 1000)
                ]
              },
              status: { [Op.in]: ['scheduled', 'confirmed'] }
            },
            include: [{ model: Client, attributes: ['name', 'phone'] }],
            limit: 2
          })
        ]);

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
            icon: 'map-pin',
            metadata: {
              assignment_id: assignment.id,
              client_name: assignment.Client?.name
            }
          });
        });

        // Upcoming visits reminder
        upcomingVisits.forEach(visit => {
          notifications.push({
            id: `visit_${visit.id}`,
            type: 'visit_reminder',
            title: 'Upcoming Visit',
            message: `Visit scheduled with ${visit.Client?.name} tomorrow`,
            priority: 'medium',
            category: 'visit',
            timestamp: visit.created_at,
            is_read: false,
            action_type: 'call',
            action_url: `tel:${visit.Client?.phone}`,
            icon: 'calendar',
            metadata: {
              visit_id: visit.id,
              client_phone: visit.Client?.phone
            }
          });
        });
        break;

      case 'client':
        // Client notifications: Payment reminders, visit confirmations, promotions
        const [overduePayments, upcomingPayments, scheduledVisits] = await Promise.all([
          // Overdue installments
          Installment.findAll({
            where: {
              client_id: userId,
              end_date: { [Op.lt]: new Date() },
              status: 'active'
            },
            limit: 3
          }),
          // Upcoming payments (due in next 7 days)
          Installment.findAll({
            where: {
              client_id: userId,
              end_date: { 
                [Op.between]: [
                  new Date(),
                  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                ]
              },
              status: 'active'
            },
            limit: 3
          }),
          // Upcoming technical visits
          TechnicalVisit.findAll({
            where: {
              client_id: userId,
              visit_date: { [Op.gte]: new Date() },
              status: { [Op.in]: ['scheduled', 'confirmed'] }
            },
            include: [{ model: Technician, include: [{ model: User, attributes: ['full_name', 'phone'] }] }],
            limit: 2
          })
        ]);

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
            icon: 'alert-circle',
            metadata: {
              payment_id: payment.id,
              amount: payment.monthly_payment,
              days_overdue: daysOverdue
            }
          });
        });

        // Upcoming payment reminders
        upcomingPayments.forEach(payment => {
          const daysUntilDue = Math.ceil((new Date(payment.end_date) - new Date()) / (1000 * 60 * 60 * 24));
          notifications.push({
            id: `upcoming_${payment.id}`,
            type: 'payment_reminder',
            title: 'Payment Due Soon',
            message: `Payment of ${payment.monthly_payment} EGP due in ${daysUntilDue} days`,
            priority: daysUntilDue <= 2 ? 'high' : 'medium',
            category: 'payment',
            timestamp: new Date(),
            is_read: false,
            action_type: 'navigate',
            action_url: `/payments/${payment.id}`,
            icon: 'credit-card',
            metadata: {
              payment_id: payment.id,
              amount: payment.monthly_payment,
              days_until_due: daysUntilDue
            }
          });
        });

        // Visit confirmations
        scheduledVisits.forEach(visit => {
          notifications.push({
            id: `visit_conf_${visit.id}`,
            type: 'visit_confirmation',
            title: 'Upcoming Service Visit',
            message: `${visit.Technician?.User?.full_name} will visit you on ${new Date(visit.visit_date).toLocaleDateString()}`,
            priority: 'medium',
            category: 'visit',
            timestamp: visit.created_at,
            is_read: false,
            action_type: 'call',
            action_url: `tel:${visit.Technician?.User?.phone}`,
            icon: 'user-check',
            metadata: {
              visit_id: visit.id,
              technician_name: visit.Technician?.User?.full_name,
              technician_phone: visit.Technician?.User?.phone
            }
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

// Get Notifications for Users
exports.getNotifications = catchAsync(async (req, res, next) => {
  const userId = req.user.id;
  const userRole = req.user.role;
  const limit = parseInt(req.query.limit) || 10;
  
  const notifications = [];
  const now = new Date();
  
  try {
    switch (userRole) {
      case 'admin':
        // Admin notifications: System alerts, security events, pending actions
        const [systemIssues, pendingRequests, securityAlerts] = await Promise.all([
          // System health notifications
          checkSystemHealth(),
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
            limit: 3
          })
        ]);

        // Add system notifications
        if (systemIssues.errors > 0) {
          notifications.push({
            id: `sys_${Date.now()}`,
            type: 'system_alert',
            title: 'System Issues Detected',
            message: `${systemIssues.errors} system errors in the last 24 hours`,
            priority: 'high',
            category: 'system',
            timestamp: new Date(),
            is_read: false,
            action_type: 'navigate',
            action_url: '/admin/system/status',
            icon: 'alert-triangle'
          });
        }

        if (pendingRequests > 0) {
          notifications.push({
            id: `req_${Date.now()}`,
            type: 'pending_requests',
            title: 'Pending Client Requests',
            message: `${pendingRequests} client requests awaiting your review`,
            priority: 'medium',
            category: 'requests',
            timestamp: new Date(),
            is_read: false,
            action_type: 'navigate',
            action_url: '/admin/requests',
            icon: 'users'
          });
        }

        securityAlerts.forEach((alert, index) => {
          notifications.push({
            id: `sec_${alert.id}`,
            type: 'security_alert',
            title: 'Security Event',
            message: alert.description || 'Suspicious activity detected',
            priority: alert.risk_level === 'high' ? 'high' : 'medium',
            category: 'security',
            timestamp: alert.created_at,
            is_read: false,
            action_type: 'navigate',
            action_url: '/admin/security',
            icon: 'shield-alert'
          });
        });
        break;

      case 'technician':
        // Technician notifications: New assignments, visit reminders, commission updates
        const today = new Date();
        const startOfDay = new Date(today.setHours(0, 0, 0, 0));
        const endOfDay = new Date(today.setHours(23, 59, 59, 999));

        const [todayAssignments, upcomingVisits] = await Promise.all([
          DailyAssignment.findAll({
            where: {
              technician_id: userId,
              assignment_date: { [Op.between]: [startOfDay, endOfDay] },
              status: 'pending'
            },
            include: [{ model: Client, attributes: ['name', 'address'] }],
            limit: 5
          }),
          TechnicalVisit.findAll({
            where: {
              technician_id: userId,
              visit_date: { 
                [Op.between]: [
                  new Date(),
                  new Date(Date.now() + 24 * 60 * 60 * 1000)
                ]
              },
              status: { [Op.in]: ['scheduled', 'pending'] }
            },
            include: [{ model: Client, attributes: ['name', 'phone'] }],
            limit: 3
          })
        ]);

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
            icon: 'map-pin',
            metadata: {
              assignment_id: assignment.id,
              client_name: assignment.Client?.name
            }
          });
        });

        // Upcoming visits reminder
        upcomingVisits.forEach(visit => {
          notifications.push({
            id: `visit_${visit.id}`,
            type: 'visit_reminder',
            title: 'Upcoming Visit',
            message: `Visit scheduled with ${visit.Client?.name} tomorrow`,
            priority: 'medium',
            category: 'visit',
            timestamp: visit.created_at,
            is_read: false,
            action_type: 'call',
            action_url: `tel:${visit.Client?.phone}`,
            icon: 'calendar',
            metadata: {
              visit_id: visit.id,
              client_phone: visit.Client?.phone
            }
          });
        });
        break;

      case 'client':
        // Client notifications: Payment reminders, visit confirmations, promotions
        const [overduePayments, upcomingPayments, scheduledVisits] = await Promise.all([
          // Overdue installments
          Installment.findAll({
            where: {
              client_id: userId,
              end_date: { [Op.lt]: new Date() },
              status: 'active'
            },
            limit: 3
          }),
          // Upcoming payments (due in next 7 days)
          Installment.findAll({
            where: {
              client_id: userId,
              end_date: { 
                [Op.between]: [
                  new Date(),
                  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                ]
              },
              status: 'active'
            },
            limit: 3
          }),
          // Upcoming technical visits
          TechnicalVisit.findAll({
            where: {
              client_id: userId,
              visit_date: { [Op.gte]: new Date() },
              status: { [Op.in]: ['scheduled', 'confirmed'] }
            },
            include: [{ model: Technician, include: [{ model: User, attributes: ['full_name', 'phone'] }] }],
            limit: 2
          })
        ]);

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
            icon: 'alert-circle',
            metadata: {
              payment_id: payment.id,
              amount: payment.monthly_payment,
              days_overdue: daysOverdue
            }
          });
        });

        // Upcoming payment reminders
        upcomingPayments.forEach(payment => {
          const daysUntilDue = Math.ceil((new Date(payment.end_date) - new Date()) / (1000 * 60 * 60 * 24));
          notifications.push({
            id: `upcoming_${payment.id}`,
            type: 'payment_reminder',
            title: 'Payment Due Soon',
            message: `Payment of ${payment.monthly_payment} EGP due in ${daysUntilDue} days`,
            priority: daysUntilDue <= 2 ? 'high' : 'medium',
            category: 'payment',
            timestamp: new Date(),
            is_read: false,
            action_type: 'navigate',
            action_url: `/payments/${payment.id}`,
            icon: 'credit-card',
            metadata: {
              payment_id: payment.id,
              amount: payment.monthly_payment,
              days_until_due: daysUntilDue
            }
          });
        });

        // Visit confirmations
        scheduledVisits.forEach(visit => {
          notifications.push({
            id: `visit_conf_${visit.id}`,
            type: 'visit_confirmation',
            title: 'Upcoming Service Visit',
            message: `${visit.Technician?.User?.full_name} will visit you on ${new Date(visit.visit_date).toLocaleDateString()}`,
            priority: 'medium',
            category: 'visit',
            timestamp: visit.created_at,
            is_read: false,
            action_type: 'call',
            action_url: `tel:${visit.Technician?.User?.phone}`,
            icon: 'user-check',
            metadata: {
              visit_id: visit.id,
              technician_name: visit.Technician?.User?.full_name,
              technician_phone: visit.Technician?.User?.phone
            }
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

    res.status(200).json({
      status: 'success',
      data: {
        notifications: notifications,
        total: notifications.length,
        unread_count: notifications.filter(n => !n.is_read).length
      }
    });

  } catch (error) {
    console.error('Error fetching notifications:', error);
    return next(new AppError('Failed to fetch notifications', 500));
  }
});

// Helper function to check system health
const checkSystemHealth = async () => {
  // This would integrate with your monitoring system
  // For now, return mock data
  return {
    errors: 0,
    warnings: 1,
    uptime: '99.9%'
  };
};

module.exports = exports;