const { permissions, roles } = require("../config/roles");
const AppError = require("../utils/appError");
const crypto = require('crypto');

// Advanced security tracking
const securityTracker = {
  failedAttempts: new Map(),
  suspiciousActivity: new Map(),
  adminSessions: new Map()
};

// Security configuration
const SECURITY_LIMITS = {
  MAX_FAILED_ATTEMPTS: 3,
  LOCKOUT_DURATION: 15 * 60 * 1000, // 15 minutes
  SUSPICIOUS_THRESHOLD: 10,
  SESSION_TIMEOUT: 30 * 60 * 1000 // 30 minutes
};

// Enhanced admin access control with security layers
exports.restrictToSecureAdmin = () => {
  return async (req, res, next) => {
    try {
      // Basic authentication check
      if (!req.user || !req.user.role) {
        await logSecurityViolation(req, 'unauthorized_access_attempt');
        return next(new AppError("Authentication required for admin access.", 401));
      }

      // Role verification
      if (req.user.role !== roles.ADMIN) {
        await logSecurityViolation(req, 'insufficient_privileges', req.user.id);
        return next(new AppError("Admin privileges required.", 403));
      }

      // Check for account lockout
      const lockoutKey = `admin_${req.user.id}`;
      const lockoutInfo = securityTracker.failedAttempts.get(lockoutKey);
      if (lockoutInfo && lockoutInfo.lockedUntil > Date.now()) {
        await logSecurityViolation(req, 'locked_account_access', req.user.id);
        return next(new AppError("Account temporarily locked due to security violations.", 423));
      }

      // IP and User-Agent validation
      const clientIP = req.ip || req.connection.remoteAddress;
      const userAgent = req.get('User-Agent');
      
      if (!userAgent || userAgent.length < 10) {
        await logSecurityViolation(req, 'suspicious_user_agent', req.user.id);
        return next(new AppError("Invalid client detected.", 400));
      }

      // Session validation
      const sessionKey = `${req.user.id}_${clientIP}`;
      const sessionInfo = securityTracker.adminSessions.get(sessionKey);
      
      if (!sessionInfo) {
        // Create new session
        securityTracker.adminSessions.set(sessionKey, {
          userId: req.user.id,
          ip: clientIP,
          userAgent,
          startTime: Date.now(),
          lastActivity: Date.now(),
          requestCount: 0
        });
      } else {
        // Update existing session
        sessionInfo.lastActivity = Date.now();
        sessionInfo.requestCount++;
        
        // Check for session timeout
        if (Date.now() - sessionInfo.lastActivity > SECURITY_LIMITS.SESSION_TIMEOUT) {
          securityTracker.adminSessions.delete(sessionKey);
          await logSecurityViolation(req, 'session_timeout', req.user.id);
          return next(new AppError("Session expired. Please login again.", 401));
        }
      }

      // Rate limiting for admin actions
      const rateLimitKey = `admin_rate_${req.user.id}`;
      const currentMinute = Math.floor(Date.now() / 60000);
      const rateInfo = securityTracker.suspiciousActivity.get(rateLimitKey) || { count: 0, minute: currentMinute };
      
      if (rateInfo.minute === currentMinute) {
        rateInfo.count++;
        if (rateInfo.count > 30) { // Max 30 admin requests per minute
          await logSecurityViolation(req, 'rate_limit_exceeded', req.user.id);
          return next(new AppError("Rate limit exceeded. Please slow down.", 429));
        }
      } else {
        rateInfo.count = 1;
        rateInfo.minute = currentMinute;
      }
      securityTracker.suspiciousActivity.set(rateLimitKey, rateInfo);

      // Add security headers
      req.securityContext = {
        clientIP,
        userAgent,
        sessionKey,
        timestamp: Date.now()
      };

      next();
    } catch (error) {
      await logSecurityViolation(req, 'security_middleware_error', req.user?.id);
      return next(new AppError("Security validation failed.", 500));
    }
  };
};

exports.restrictTo = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(new AppError("You are not logged in to perform this action.", 403));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to perform this action.", 403));
    }

    next();
  };
};

exports.checkPermission = (requiredPermission) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(new AppError("You are not logged in to perform this action.", 403));
    }

    const userPermissions = permissions[req.user.role];
    if (
      req.user.role === roles.ADMIN &&
      userPermissions?.includes("manage_all_data")
    ) {
      return next();
    }
    if (!userPermissions || !userPermissions.includes(requiredPermission)) {
      return next(new AppError("You do not have the necessary permissions to perform this action.", 403));
    }

    next();
  };
};

// Emergency action permission with extra security
exports.requireEmergencyPermission = () => {
  return async (req, res, next) => {
    try {
      // Must be admin first
      if (!req.user || req.user.role !== roles.ADMIN) {
        await logSecurityViolation(req, 'emergency_unauthorized', req.user?.id);
        return next(new AppError("Emergency actions require admin privileges.", 403));
      }

      // Additional verification for emergency actions
      const { action } = req.body;
      const criticalActions = ['emergency_stop', 'system_restart', 'force_logout_all'];
      
      // In development mode, skip complex token validation for easier testing
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔧 Development Mode: Emergency action '${action}' allowed without confirmation token`);
        return next();
      }
      
      if (criticalActions.includes(action)) {
        // Require additional confirmation header for critical actions in production
        const confirmationToken = req.get('X-Emergency-Confirmation');
        const expectedToken = crypto.createHash('sha256')
          .update(`${req.user.id}:${action}:${Math.floor(Date.now() / 300000)}`) // 5-minute window
          .digest('hex');
        
        if (!confirmationToken || confirmationToken !== expectedToken) {
          await logSecurityViolation(req, 'emergency_invalid_confirmation', req.user.id);
          return next(new AppError("Emergency action requires valid confirmation token.", 403));
        }
      }

      next();
    } catch (error) {
      await logSecurityViolation(req, 'emergency_permission_error', req.user?.id);
      return next(new AppError("Emergency permission validation failed.", 500));
    }
  };
};

// Security violation logging
const logSecurityViolation = async (req, violationType, userId = null) => {
  const violation = {
    type: violationType,
    userId,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('User-Agent'),
    endpoint: req.originalUrl,
    method: req.method,
    timestamp: new Date(),
    id: crypto.randomUUID()
  };

  // Log to console (in production, save to secure log file and alert system)
  console.error('SECURITY VIOLATION:', violation);
  
  // Increment failed attempts for lockout mechanism
  if (userId && ['unauthorized_access_attempt', 'insufficient_privileges'].includes(violationType)) {
    const lockoutKey = `admin_${userId}`;
    const attempts = securityTracker.failedAttempts.get(lockoutKey) || { count: 0, firstAttempt: Date.now() };
    attempts.count++;
    
    if (attempts.count >= SECURITY_LIMITS.MAX_FAILED_ATTEMPTS) {
      attempts.lockedUntil = Date.now() + SECURITY_LIMITS.LOCKOUT_DURATION;
    }
    
    securityTracker.failedAttempts.set(lockoutKey, attempts);
  }
};

// Clean up expired security tracking data
setInterval(() => {
  const now = Date.now();
  
  // Clean up expired lockouts
  for (const [key, data] of securityTracker.failedAttempts.entries()) {
    if (data.lockedUntil && data.lockedUntil < now) {
      securityTracker.failedAttempts.delete(key);
    }
  }
  
  // Clean up old sessions
  for (const [key, data] of securityTracker.adminSessions.entries()) {
    if (now - data.lastActivity > SECURITY_LIMITS.SESSION_TIMEOUT) {
      securityTracker.adminSessions.delete(key);
    }
  }
}, 5 * 60 * 1000); // Clean up every 5 minutes


