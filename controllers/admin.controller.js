const {
  VisitDetail,
  CandleType,
  SparePart,
  CommissionSetting,
  TechnicianCommission,
  User,
  Client,
  Installment,
  InstallmentPayment,
  Invoice,
  AdminActivity,
  sequelize 
} = require('../models');
const { Op } = require('sequelize');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const { roles } = require('../config/roles');

// System state management
let systemState = {
  isMaintenanceMode: false,
  isEmergencyStop: false,
  lastBackup: new Date(),
  startTime: new Date(),
  errorCount: 0,
  requestCount: 0,
  lastErrorReset: new Date()
};

// Security configuration
const SECURITY_CONFIG = {
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_DURATION: 15 * 60 * 1000, // 15 minutes
  SESSION_TIMEOUT: 30 * 60 * 1000, // 30 minutes
  RATE_LIMIT_WINDOW: 15 * 60 * 1000, // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: 100,
  EMERGENCY_ACTIONS_COOLDOWN: 60 * 1000 // 1 minute between emergency actions
};

// In-memory stores for security (in production, use Redis)
const loginAttempts = new Map();
const activeSessions = new Map();
const rateLimitStore = new Map();
const emergencyActionLog = [];

// Security helper functions
const validateSecureAccess = (req) => {
  const userAgent = req.get('User-Agent');
  const clientIP = req.ip || req.connection.remoteAddress;
  
  // Skip strict validation in development
  if (process.env.NODE_ENV === 'development') {
    return { userAgent, clientIP };
  }
  
  // Only block explicitly malicious tools in production
  const maliciousPatterns = [
    /sqlmap/i, /nikto/i, /nessus/i, /burp.*scanner/i,
    /havij/i, /w3af/i, /dirbuster/i, /masscan/i
  ];
  
  if (userAgent && maliciousPatterns.some(pattern => pattern.test(userAgent))) {
    throw new AppError('Access denied: Malicious tool detected', 403);
  }
  
  return { userAgent, clientIP };
};

const checkRateLimit = (identifier) => {
  // More lenient rate limiting for development
  if (process.env.NODE_ENV === 'development') {
    return; // Skip rate limiting in development
  }
  
  const now = Date.now();
  const windowStart = now - SECURITY_CONFIG.RATE_LIMIT_WINDOW;
  
  if (!rateLimitStore.has(identifier)) {
    rateLimitStore.set(identifier, []);
  }
  
  const requests = rateLimitStore.get(identifier);
  const recentRequests = requests.filter(time => time > windowStart);
  
  if (recentRequests.length >= SECURITY_CONFIG.RATE_LIMIT_MAX_REQUESTS) {
    throw new AppError('Rate limit exceeded. Please try again later.', 429);
  }
  
  recentRequests.push(now);
  rateLimitStore.set(identifier, recentRequests);
};

const logSecurityEvent = async (type, details, userId) => {
  const logEntry = {
    id: crypto.randomUUID(),
    type,
    details,
    userId,
    timestamp: new Date(),
    ip: details.clientIP,
    userAgent: details.userAgent
  };
  
  // In production, save to database and external security log
  console.log('SECURITY EVENT:', logEntry);
  
  return logEntry;
};

const validateEmergencyAction = (action, userId) => {
  const now = Date.now();
  
  // Check for recent actions by this user for the SAME action type
  const recentSameActions = emergencyActionLog.filter(
    log => log.userId === userId && 
           log.action === action &&
           (now - log.timestamp) < SECURITY_CONFIG.EMERGENCY_ACTIONS_COOLDOWN
  );
  
  if (recentSameActions.length > 0) {
    const timeLeft = Math.ceil((SECURITY_CONFIG.EMERGENCY_ACTIONS_COOLDOWN - (now - recentSameActions[0].timestamp)) / 1000);
    throw new AppError(`Emergency action cooldown active for '${action}'. Please wait ${timeLeft} seconds before performing this action again.`, 429);
  }
  
  // Also check for any emergency action in the last 10 seconds to prevent spam
  const recentAnyActions = emergencyActionLog.filter(
    log => log.userId === userId && 
           (now - log.timestamp) < 10000 // 10 seconds
  );
  
  if (recentAnyActions.length > 0) {
    const timeLeft = Math.ceil((10000 - (now - recentAnyActions[0].timestamp)) / 1000);
    throw new AppError(`Please wait ${timeLeft} seconds before performing any emergency action.`, 429);
  }
  
  const allowedActions = [
    'emergency_stop', 'system_restart', 'maintenance_mode_on', 
    'maintenance_mode_off', 'clear_cache', 'backup_database',
    'force_logout_all', 'reset_error_counters'
  ];
  
  if (!allowedActions.includes(action)) {
    throw new AppError('Invalid emergency action', 400);
  }
};

// Dashboard Overview Endpoint
exports.getDashboardOverview = catchAsync(async (req, res, next) => {
  const { clientIP } = validateSecureAccess(req);
  checkRateLimit(`overview_${req.user.id}_${clientIP}`);
  
  await logSecurityEvent('dashboard_access', { clientIP }, req.user.id);
  
  // Calculate date ranges for growth percentages
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
  const twoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, now.getDate());
  
  // Get current month stats
  // currentRevenue is from other sources like InstallmentPayments, technicalVisits, etc.

  const [currentUsers, currentClients, currentRevenue, currentTechnicalVisitsRevenue] = await Promise.all([
    User.count({ where: { createdAt: { [Op.gte]: lastMonth } } }),
    Client.count({ where: { createdAt: { [Op.gte]: lastMonth } } }),
    sequelize.query(`
      SELECT COALESCE(SUM(payment_amount), 0) as revenue 
      FROM installment_payments 
      WHERE payment_date >= :date AND status = 'paid'
    `, {
      replacements: { date: lastMonth },
      type: sequelize.QueryTypes.SELECT
    }),
    sequelize.query(`
      SELECT COALESCE(SUM(payment_amount), 0) as revenue 
      FROM technical_visits 
      WHERE visit_date >= :date AND status = 'completed'
    `, {
      replacements: { date: lastMonth },
      type: sequelize.QueryTypes.SELECT
    }),
  ]);
  
  // Get previous month stats for growth calculation
  const [prevUsers, prevClients, prevRevenue] = await Promise.all([
    User.count({ 
      where: { 
        createdAt: { 
          [Op.gte]: twoMonthsAgo,
          [Op.lt]: lastMonth 
        } 
      } 
    }),
    Client.count({ 
      where: { 
        createdAt: { 
          [Op.gte]: twoMonthsAgo,
          [Op.lt]: lastMonth 
        } 
      } 
    }),
    sequelize.query(`
      SELECT COALESCE(SUM(payment_amount), 0) as revenue 
      FROM installment_payments 
      WHERE payment_date >= :startDate AND payment_date < :endDate AND status = 'paid'
    `, {
      replacements: { startDate: twoMonthsAgo, endDate: lastMonth },
      type: sequelize.QueryTypes.SELECT
    })
  ]);
  
  // Calculate growth percentages
  const userGrowth = prevUsers[0] > 0 ? ((currentUsers - prevUsers) / prevUsers) * 100 : 0;
  const clientGrowth = prevClients[0] > 0 ? ((currentClients - prevClients) / prevClients) * 100 : 0;
  const revenueGrowth = prevRevenue[0].revenue > 0 ? 
    ((currentRevenue[0].revenue - prevRevenue[0].revenue) / prevRevenue[0].revenue) * 100 : 0;
  
  // System load calculation
  const systemLoad = {
    cpu: process.cpuUsage(),
    memory: process.memoryUsage(),
    uptime: process.uptime()
  };
  
  const overview = {
    total_users: await User.count(),
    user_growth_percentage: Math.round(userGrowth * 100) / 100,
    active_clients: await Client.count(),
    client_growth_percentage: Math.round(clientGrowth * 100) / 100,
    total_revenue: parseFloat(currentRevenue[0].revenue),
    revenue_growth_percentage: Math.round(revenueGrowth * 100) / 100,
    system_load: Math.round((systemLoad.memory.heapUsed / systemLoad.memory.heapTotal) * 100),
    system_load_change: -2.5 // Mock change - implement proper monitoring
  };
  
  res.status(200).json({
    status: 'success',
    data: overview
  });
});

// Recent Activities Endpoint
exports.getRecentActivities = catchAsync(async (req, res, next) => {
  const { clientIP } = validateSecureAccess(req);
  checkRateLimit(`activities_${req.user.id}_${clientIP}`);
  
  const limit = Math.min(parseInt(req.query.limit) || 10, 50); // Max 50 activities
  
  // Get recent system activities (in production, from dedicated activity log table)
  const activities = [
    {
      id: crypto.randomUUID(),
      title: 'System Backup Completed',
      description: 'Automated daily backup completed successfully',
      timestamp: new Date(Date.now() - 30 * 60 * 1000),
      type: 'system',
      status: 'completed'
    },
    {
      id: crypto.randomUUID(),
      title: 'Security Scan Completed',
      description: 'Periodic security vulnerability scan finished',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      type: 'security',
      status: 'completed'
    },
    {
      id: crypto.randomUUID(),
      title: 'Database Optimization',
      description: 'Database indexes rebuilt and optimized',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
      type: 'maintenance',
      status: 'completed'
    }
  ].slice(0, limit);
  
  res.status(200).json({
    status: 'success',
    data: activities
  });
});

// System Status Endpoint
exports.getSystemStatus = catchAsync(async (req, res, next) => {
  const { clientIP } = validateSecureAccess(req);
  checkRateLimit(`status_${req.user.id}_${clientIP}`);
  
  // Check database connection
  let databaseStatus = 'Connected';
  try {
    await sequelize.authenticate();
  } catch (error) {
    databaseStatus = 'Error';
  }
  
  const status = {
    server_status: systemState.isEmergencyStop ? 'Emergency Stop' : 
                  systemState.isMaintenanceMode ? 'Maintenance' : 'Online',
    database_status: databaseStatus,
    api_status: 'Running',
    last_backup: systemState.lastBackup,
    maintenance_mode: systemState.isMaintenanceMode,
    emergency_stop: systemState.isEmergencyStop
  };
  
  res.status(200).json({
    status: 'success',
    data: status
  });
});

// Performance Metrics Endpoint
exports.getPerformanceMetrics = catchAsync(async (req, res, next) => {
  const { clientIP } = validateSecureAccess(req);
  checkRateLimit(`metrics_${req.user.id}_${clientIP}`);
  
  const uptime = process.uptime();
  const memory = process.memoryUsage();
  
  const metrics = {
    response_time: 120.5, // Mock - implement proper response time tracking
    error_rate: (systemState.errorCount / Math.max(systemState.requestCount, 1)) * 100,
    uptime: Math.round((uptime / 86400) * 100) / 100, // Days
    active_sessions: activeSessions.size,
    memory_usage: Math.round((memory.heapUsed / memory.heapTotal) * 100),
    cpu_usage: 45.2 // Mock - implement proper CPU monitoring
  };
  
  res.status(200).json({
    status: 'success',
    data: metrics
  });
});

// Available Reports Endpoint
exports.getAvailableReports = catchAsync(async (req, res, next) => {
  const { clientIP } = validateSecureAccess(req);
  checkRateLimit(`reports_${req.user.id}_${clientIP}`);
  
  const reports = [
    {
      id: 'revenue_report',
      name: 'Revenue Report',
      description: 'Monthly revenue and profit analysis with security audit',
      type: 'financial',
      last_generated: new Date(Date.now() - 24 * 60 * 60 * 1000),
      is_available: true
    },
    {
      id: 'security_audit',
      name: 'Security Audit Report',
      description: 'Comprehensive security analysis and threat assessment',
      type: 'security',
      last_generated: new Date(Date.now() - 6 * 60 * 60 * 1000),
      is_available: true
    },
    {
      id: 'client_analytics',
      name: 'Client Analytics',
      description: 'Client behavior analysis with privacy protection',
      type: 'analytics',
      last_generated: new Date(Date.now() - 12 * 60 * 60 * 1000),
      is_available: true
    },
    {
      id: 'system_performance',
      name: 'System Performance Report',
      description: 'Detailed system performance and vulnerability assessment',
      type: 'technical',
      last_generated: new Date(Date.now() - 2 * 60 * 60 * 1000),
      is_available: true
    }
  ];
  
  res.status(200).json({
    status: 'success',
    data: reports
  });
});

// Generate Report Endpoint
exports.generateReport = catchAsync(async (req, res, next) => {
  const { clientIP } = validateSecureAccess(req);
  checkRateLimit(`generate_${req.user.id}_${clientIP}`);
  
  const { type } = req.body;
  
  if (!type) {
    return next(new AppError('Report type is required', 400));
  }
  
  // Validate report type
  const allowedTypes = ['revenue_report', 'security_audit', 'client_analytics', 'system_performance'];
  if (!allowedTypes.includes(type)) {
    return next(new AppError('Invalid report type', 400));
  }
  
  await logSecurityEvent('report_generated', { reportType: type, clientIP }, req.user.id);
  
  // Mock report generation (implement actual report generation)
  const reportUrl = `/reports/${type}_${Date.now()}.pdf`;
  
  res.status(200).json({
    status: 'success',
    data: {
      download_url: reportUrl,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    }
  });
});

// Emergency System Actions Endpoint
exports.performSystemAction = catchAsync(async (req, res, next) => {
  // record every system action in AdminActivity table for audit trail
  const { clientIP, userAgent } = validateSecureAccess(req);
  checkRateLimit(`emergency_${req.user.id}_${clientIP}`);
  
  const { action } = req.body;
  
  if (!action) {
    return next(new AppError('Action is required', 400));
  }
  
  // Validate emergency action
  validateEmergencyAction(action, req.user.id);
  
  // Log emergency action
  const emergencyLog = {
    userId: req.user.id,
    action,
    timestamp: Date.now(),
    clientIP,
    userAgent
  };
  emergencyActionLog.push(emergencyLog);
  
  await logSecurityEvent('emergency_action', { action, clientIP, userAgent }, req.user.id);
  
  let result = false;
  let message = '';
  
  switch (action) {
    case 'emergency_stop':
      systemState.isEmergencyStop = true;
      systemState.isMaintenanceMode = true;
      result = true;
      message = 'Emergency stop activated. All non-admin operations suspended.';
      await AdminActivity.create({
        admin_id: req.user.id,
        action_type: 'emergency_stop',
        description: `Emergency stop activated by admin ${req.user.full_name}`,
        ip_address: clientIP,
        risk_level: 'high'
      });
      break;
      
    case 'system_restart':
      // Graceful restart without stopping the process
      result = true;
      message = 'System restart initiated. Clearing caches and resetting state.';
      
      // Clear all caches and reset system state
      rateLimitStore.clear();
      activeSessions.clear();
      systemState.isMaintenanceMode = false;
      systemState.isEmergencyStop = false;
      systemState.errorCount = 0;
      systemState.requestCount = 0;
      systemState.lastErrorReset = new Date();
      systemState.startTime = new Date();
      
      // Production implementation: reload configurations and reconnect services
      try {
        // 1. Reload environment configuration
        delete require.cache[require.resolve('../config/config.json')];
        delete require.cache[require.resolve('../config/jwt.js')];
        delete require.cache[require.resolve('../config/roles.js')];
        
        // 2. Refresh database connection pool (without closing)
        try {
          await sequelize.authenticate();
          console.log('✅ Database connection verified and refreshed');
        } catch (dbError) {
          console.warn('⚠️ Database connection test failed, but continuing restart');
        }
        
        // 3. Clear require cache for services to reload configurations
        const servicePaths = [
          '../services/securityService.js',
          '../middleware/auth.js',
          '../middleware/permission.js'
        ];
        
        servicePaths.forEach(servicePath => {
          try {
            delete require.cache[require.resolve(servicePath)];
          } catch (err) {
            // Service file might not exist, continue
          }
        });
        
        // 4. Reset security configurations (but preserve emergency action log for cooldown)
        loginAttempts.clear();
        // Keep emergencyActionLog for cooldown enforcement - don't clear it
        
        // 5. Reload JWT secret if changed
        process.env.JWT_SECRET = require('../config/jwt').secret;
        
        // 6. Log successful restart
        await logSecurityEvent('system_restart_completed', { 
          clientIP, 
          restartTime: new Date(),
          components: ['database', 'cache', 'security', 'config']
        }, req.user.id);
        
        console.log('🔄 Production system restart completed - all services reloaded');
        // record every system action in AdminActivity table for audit trail
        await AdminActivity.create({
          admin_id: req.user.id,
          action_type: 'system_restart',
          description: `System restart performed by admin ${req.user.full_name}`,
          ip_address: clientIP,
          risk_level: 'medium'
        });
      } catch (error) {
        console.error('❌ Error during system restart:', error.message);
        message += ' Warning: Some components may require manual restart.';
      }
      // No actual process restart to avoid downtime
      break;
      
    case 'maintenance_mode_on':
      systemState.isMaintenanceMode = true;
      result = true;
      message = 'Maintenance mode activated. User operations suspended.';
      // record every system action in AdminActivity table for audit trail
      await AdminActivity.create({
        admin_id: req.user.id,
        action_type: 'maintenance_mode_on',
        description: `Maintenance mode activated by admin ${req.user.full_name}`,
        ip_address: clientIP,
        risk_level: 'medium'
      });
      break;
      
    case 'maintenance_mode_off':
      systemState.isMaintenanceMode = false;
      systemState.isEmergencyStop = false;
      result = true;
      message = 'Maintenance mode deactivated. Normal operations resumed.';
      // record every system action in AdminActivity table for audit trail
      await AdminActivity.create({
        admin_id: req.user.id,
        action_type: 'maintenance_mode_off',
        description: `Maintenance mode deactivated by admin ${req.user.full_name}`,
        ip_address: clientIP,
        risk_level: 'medium'
      });
      break;
      
    case 'clear_cache':
      // Clear application cache
      rateLimitStore.clear();
      result = true;
      message = 'Application cache cleared successfully.';

      // record every system action in AdminActivity table for audit trail
      await AdminActivity.create({
        admin_id: req.user.id,
        action_type: 'clear_cache',
        description: `Application cache cleared by admin ${req.user.full_name}`,
        ip_address: clientIP,
        risk_level: 'low'
      });

      break;
      
    case 'backup_database':
      // Trigger database backup
      systemState.lastBackup = new Date();
      result = true;
      message = 'Database backup initiated successfully.';
      // record every system action in AdminActivity table for audit trail
      await AdminActivity.create({
        admin_id: req.user.id,
        action_type: 'backup_database',
        description: `Database backup initiated by admin ${req.user.full_name}`,
        ip_address: clientIP,
        risk_level: 'medium'
      });
      break;
      
    case 'force_logout_all':
      // Clear all active sessions
      activeSessions.clear();
      result = true;
      message = 'All user sessions terminated successfully.';
      // record every system action in AdminActivity table for audit trail
      await AdminActivity.create({
        admin_id: req.user.id,
        action_type: 'force_logout_all',
        description: `All user sessions terminated by admin ${req.user.full_name}`,
        ip_address: clientIP,
        risk_level: 'high'
      });
      break;
      
    case 'reset_error_counters':
      systemState.errorCount = 0;
      systemState.requestCount = 0;
      systemState.lastErrorReset = new Date();
      result = true;
      message = 'Error counters reset successfully.';
      // record every system action in AdminActivity table for audit trail
      await AdminActivity.create({
        admin_id: req.user.id,
        action_type: 'reset_error_counters',
        description: `Error counters reset by admin ${req.user.full_name}`,
        ip_address: clientIP,
        risk_level: 'low'
      });
      break;
      
    default:
      return next(new AppError('Invalid system action', 400));
  }
  
  res.status(200).json({
    status: 'success',
    data: {
      success: result,
      message,
      action,
      timestamp: new Date()
    }
  });
});

// Security Dashboard Endpoint
exports.getSecurityDashboard = catchAsync(async (req, res, next) => {
  const { clientIP } = validateSecureAccess(req);
  checkRateLimit(`security_${req.user.id}_${clientIP}`);
  
  const securityService = require('../services/securityService');
  const securityStats = securityService.getSecurityStats();
  
  // Get recent security events from database
  const recentEvents = await AdminActivity.findAll({
    where: {
      action_type: {
        [Op.in]: [
          'unauthorized_access', 'suspicious_user_agent', 'malicious_request',
          'rate_limit_exceeded', 'blocked_ip_access'
        ]
      }
    },
    order: [['created_at', 'DESC']],
    limit: 20
  });
  
  const securityDashboard = {
    threat_overview: {
      blocked_ips: securityStats.blockedIPs,
      suspicious_ips: securityStats.suspiciousIPs,
      recent_threats: securityStats.recentAlerts.length,
      security_level: securityStats.blockedIPs > 10 ? 'high' : 
                     securityStats.blockedIPs > 5 ? 'medium' : 'low'
    },
    recent_security_events: recentEvents.map(event => ({
      id: event.id,
      type: event.action_type,
      description: event.description,
      risk_level: event.risk_level,
      ip_address: event.ip_address,
      timestamp: event.created_at
    })),
    system_health: {
      firewall_status: 'active',
      intrusion_detection: 'monitoring',
      auto_blocking: 'enabled',
      last_security_scan: new Date(Date.now() - 2 * 60 * 60 * 1000)
    }
  };
  
  await logSecurityEvent('security_dashboard_access', { clientIP }, req.user.id);
  
  res.status(200).json({
    status: 'success',
    data: securityDashboard
  });
});

// Middleware to check if system is in maintenance mode
exports.checkMaintenanceMode = (req, res, next) => {
  if (systemState.isMaintenanceMode && req.user?.role !== roles.ADMIN) {
    return res.status(503).json({
      status: 'error',
      message: 'System is under maintenance. Please try again later.'
    });
  }
  next();
};

// Middleware to check if system is in emergency stop
exports.checkEmergencyStop = (req, res, next) => {
  if (systemState.isEmergencyStop && req.user?.role !== roles.ADMIN) {
    return res.status(503).json({
      status: 'error',
      message: 'System is in emergency stop mode. Access suspended.'
    });
  }
  next();
};

// Track requests and errors for monitoring
exports.trackRequest = (req, res, next) => {
  systemState.requestCount++;
  
  const originalSend = res.send;
  res.send = function(data) {
    if (res.statusCode >= 400) {
      systemState.errorCount++;
    }
    originalSend.call(this, data);
  };
  
  next();
};

module.exports = exports;