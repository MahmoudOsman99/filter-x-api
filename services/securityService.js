const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const { AdminActivity } = require('../models');

class SecurityService {
  constructor() {
    this.suspiciousIPs = new Set();
    this.blockedIPs = new Map();
    this.securityAlerts = [];
    this.honeypots = new Set();
    
    // Security thresholds
    this.THRESHOLDS = {
      MAX_FAILED_LOGINS: 5,
      MAX_REQUESTS_PER_MINUTE: 60,
      SUSPICIOUS_PATTERNS: [
        /\b(union|select|insert|delete|update|drop|create|alter)\b/i,
        /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
        /javascript:/i,
        /vbscript:/i,
        /onload|onerror|onclick/i,
      ],
      BLOCKED_USER_AGENTS: [
        /sqlmap/i,
        /nikto/i,
        /nessus/i,
        /burp/i,
        /havij/i,
        /w3af/i,
      ],
    };
    
    this.initializeSecurityMonitoring();
  }

  // Initialize continuous security monitoring
  initializeSecurityMonitoring() {
    // Clean up blocked IPs every hour
    setInterval(() => {
      this.cleanupBlockedIPs();
    }, 60 * 60 * 1000);

    // Generate security reports every 24 hours
    setInterval(() => {
      this.generateSecurityReport();
    }, 24 * 60 * 60 * 1000);
  }

  // Validate request for security threats
  async validateRequest(req, res, next) {
    try {
      const clientIP = this.getClientIP(req);
      const userAgent = req.get('User-Agent') || '';
      const url = req.originalUrl;
      const method = req.method;
      const body = req.body;

      // Skip security checks for development environment
      if (process.env.NODE_ENV === 'development') {
        this.addSecurityHeaders(res);
        return next();
      }

      // Check if IP is blocked
      if (this.isIPBlocked(clientIP)) {
        await this.logSecurityEvent('blocked_ip_access', {
          ip: clientIP,
          userAgent,
          url,
          method
        });
        return res.status(403).json({
          status: 'error',
          message: 'Access denied. Your IP has been blocked due to security violations.'
        });
      }

      // Check for suspicious user agents (only block explicitly malicious ones)
      if (this.isSuspiciousUserAgent(userAgent)) {
        await this.blockIP(clientIP, 'suspicious_user_agent');
        await this.logSecurityEvent('suspicious_user_agent', {
          ip: clientIP,
          userAgent,
          url
        });
        return res.status(403).json({
          status: 'error',
          message: 'Access denied. Malicious tool detected.'
        });
      }

      // Check for SQL injection and XSS attempts
      if (this.containsMaliciousPatterns(url, body)) {
        await this.blockIP(clientIP, 'malicious_patterns');
        await this.logSecurityEvent('malicious_request', {
          ip: clientIP,
          userAgent,
          url,
          method,
          body: this.sanitizeLogData(body)
        });
        return res.status(403).json({
          status: 'error',
          message: 'Access denied. Malicious request detected.'
        });
      }

      // Check rate limiting per IP (more lenient in development)
      if (this.isRateLimited(clientIP)) {
        await this.logSecurityEvent('rate_limit_exceeded', {
          ip: clientIP,
          userAgent,
          url
        });
        return res.status(429).json({
          status: 'error',
          message: 'Rate limit exceeded. Please slow down.'
        });
      }

      // Add security headers
      this.addSecurityHeaders(res);

      next();
    } catch (error) {
      console.error('Security validation error:', error);
      next();
    }
  }

  // Get real client IP (considering proxies)
  getClientIP(req) {
    return req.headers['cf-connecting-ip'] ||
           req.headers['x-real-ip'] ||
           req.headers['x-forwarded-for']?.split(',')[0] ||
           req.connection.remoteAddress ||
           req.socket.remoteAddress ||
           (req.connection.socket ? req.connection.socket.remoteAddress : null);
  }

  // Check if IP is currently blocked
  isIPBlocked(ip) {
    const blockInfo = this.blockedIPs.get(ip);
    if (!blockInfo) return false;
    
    if (Date.now() > blockInfo.expiresAt) {
      this.blockedIPs.delete(ip);
      return false;
    }
    
    return true;
  }

  // Block an IP address
  async blockIP(ip, reason, duration = 24 * 60 * 60 * 1000) { // Default 24 hours
    this.blockedIPs.set(ip, {
      reason,
      blockedAt: Date.now(),
      expiresAt: Date.now() + duration
    });

    // Add to suspicious IPs for monitoring
    this.suspiciousIPs.add(ip);

    await this.logSecurityEvent('ip_blocked', {
      ip,
      reason,
      duration: duration / 1000 / 60 // minutes
    });
  }

  // Check for suspicious user agents
  isSuspiciousUserAgent(userAgent) {
    if (!userAgent || userAgent.length < 5) return true;
    
    // Only block explicitly malicious tools, not legitimate clients
    const maliciousPatterns = [
      /sqlmap/i,
      /nikto/i,
      /nessus/i,
      /havij/i,
      /w3af/i,
      /dirbuster/i,
      /dirb\b/i,
      /masscan/i,
      /nmap/i
    ];
    
    return maliciousPatterns.some(pattern => pattern.test(userAgent));
  }

  // Check for malicious patterns in URL and body
  containsMaliciousPatterns(url, body) {
    const textToCheck = `${url} ${JSON.stringify(body)}`;
    
    return this.THRESHOLDS.SUSPICIOUS_PATTERNS.some(pattern =>
      pattern.test(textToCheck)
    );
  }

  // Simple rate limiting check
  isRateLimited(ip) {
    // More lenient rate limiting for development
    const maxRequests = process.env.NODE_ENV === 'development' ? 200 : this.THRESHOLDS.MAX_REQUESTS_PER_MINUTE;
    
    const key = `rate_${ip}`;
    const now = Date.now();
    const windowStart = now - 60000; // 1 minute window
    
    if (!this.requestCounts) {
      this.requestCounts = new Map();
    }
    
    const requests = this.requestCounts.get(key) || [];
    const recentRequests = requests.filter(time => time > windowStart);
    
    if (recentRequests.length >= maxRequests) {
      return true;
    }
    
    recentRequests.push(now);
    this.requestCounts.set(key, recentRequests);
    
    return false;
  }

  // Add security headers to response
  addSecurityHeaders(res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Security-Scan', crypto.randomBytes(16).toString('hex'));
  }

  // Log security events
  async logSecurityEvent(eventType, data, adminId = null) {
    try {
      const riskLevel = this.calculateRiskLevel(eventType);
      
      await AdminActivity.create({
        admin_id: adminId,
        action_type: eventType,
        description: this.getEventDescription(eventType, data),
        ip_address: data.ip || null,
        user_agent: data.userAgent || null,
        risk_level: riskLevel,
        additional_data: data,
      });

      // Add to security alerts if high risk
      if (riskLevel === 'high' || riskLevel === 'critical') {
        this.securityAlerts.push({
          id: crypto.randomUUID(),
          type: eventType,
          data,
          timestamp: new Date(),
          riskLevel
        });
      }

    } catch (error) {
      console.error('Failed to log security event:', error);
    }
  }

  // Calculate risk level based on event type
  calculateRiskLevel(eventType) {
    const criticalEvents = ['emergency_stop', 'system_restart', 'malicious_request'];
    const highEvents = ['unauthorized_access', 'suspicious_user_agent', 'rate_limit_exceeded'];
    const mediumEvents = ['blocked_ip_access', 'session_timeout'];
    
    if (criticalEvents.includes(eventType)) return 'critical';
    if (highEvents.includes(eventType)) return 'high';
    if (mediumEvents.includes(eventType)) return 'medium';
    return 'low';
  }

  // Get human-readable event description
  getEventDescription(eventType, data) {
    const descriptions = {
      blocked_ip_access: `Blocked IP ${data.ip} attempted to access ${data.url}`,
      suspicious_user_agent: `Suspicious user agent detected: ${data.userAgent}`,
      malicious_request: `Malicious request detected from ${data.ip} to ${data.url}`,
      rate_limit_exceeded: `Rate limit exceeded by IP ${data.ip}`,
      emergency_stop: `Emergency stop activated by admin`,
      system_restart: `System restart initiated`,
      ip_blocked: `IP ${data.ip} blocked for ${data.reason}`,
    };
    
    return descriptions[eventType] || `Security event: ${eventType}`;
  }

  // Sanitize sensitive data for logging
  sanitizeLogData(data) {
    if (typeof data !== 'object') return data;
    
    const sanitized = { ...data };
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'auth'];
    
    Object.keys(sanitized).forEach(key => {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        sanitized[key] = '[REDACTED]';
      }
    });
    
    return sanitized;
  }

  // Clean up expired blocked IPs
  cleanupBlockedIPs() {
    const now = Date.now();
    for (const [ip, blockInfo] of this.blockedIPs.entries()) {
      if (now > blockInfo.expiresAt) {
        this.blockedIPs.delete(ip);
      }
    }
  }

  // Generate security report
  async generateSecurityReport() {
    try {
      const report = {
        timestamp: new Date(),
        blockedIPs: Array.from(this.blockedIPs.keys()),
        suspiciousIPs: Array.from(this.suspiciousIPs),
        recentAlerts: this.securityAlerts.slice(-50), // Last 50 alerts
        statistics: {
          totalBlockedIPs: this.blockedIPs.size,
          totalSuspiciousIPs: this.suspiciousIPs.size,
          totalAlerts: this.securityAlerts.length,
        }
      };

      // Save report to file
      const reportPath = path.join(__dirname, '../logs', `security-report-${Date.now()}.json`);
      await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
      
      console.log('Security report generated:', reportPath);
    } catch (error) {
      console.error('Failed to generate security report:', error);
    }
  }

  // Get security statistics
  getSecurityStats() {
    return {
      blockedIPs: this.blockedIPs.size,
      suspiciousIPs: this.suspiciousIPs.size,
      recentAlerts: this.securityAlerts.slice(-10),
      lastReportTime: new Date()
    };
  }

  // Manual IP unblock (for admin use)
  unblockIP(ip) {
    const wasBlocked = this.blockedIPs.has(ip);
    this.blockedIPs.delete(ip);
    this.suspiciousIPs.delete(ip);
    return wasBlocked;
  }
}

module.exports = new SecurityService();