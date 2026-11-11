const { DataTypes } = require("sequelize");
const sequelize = require("../config/database").default;
const User = require("./user.model");

const SecurityEvent = sequelize.define(
  "SecurityEvent",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    event_type: {
      type: DataTypes.ENUM([
        'login_attempt', 'login_success', 'login_failure', 'logout',
        'unauthorized_access', 'permission_denied', 'password_reset',
        'account_locked', 'account_unlocked', 'token_expired',
        'suspicious_activity', 'brute_force_attempt', 'ip_blocked',
        'rate_limit_exceeded', 'malicious_request', 'suspicious_user_agent',
        'sql_injection_attempt', 'xss_attempt', 'csrf_attempt',
        'file_upload_blocked', 'admin_action', 'system_breach',
        'data_export', 'configuration_change', 'privilege_escalation',
        'session_hijack', 'anomalous_behavior', 'security_scan_detected',
        'emergency_stop', 'maintenance_mode', 'system_restart'
      ]),
      allowNull: false,
      comment: "نوع الحدث الأمني",
    },
    severity: {
      type: DataTypes.ENUM(['low', 'medium', 'high', 'critical']),
      defaultValue: 'medium',
      comment: "مستوى خطورة الحدث الأمني",
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: User,
        key: "id",
      },
      comment: "معرف المستخدم المرتبط بالحدث",
    },
    ip_address: {
      type: DataTypes.STRING(45), // IPv6 compatible
      allowNull: true,
      comment: "عنوان IP المصدر",
    },
    user_agent: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "معلومات المتصفح",
    },
    endpoint: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: "نقطة النهاية أو الرابط",
    },
    http_method: {
      type: DataTypes.ENUM(['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD']),
      allowNull: true,
      comment: "طريقة HTTP المستخدمة",
    },
    status_code: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "رمز الحالة HTTP",
    },
    request_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: "معرف الطلب الفريد",
    },
    session_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "معرف الجلسة",
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: "وصف مفصل للحدث الأمني",
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: "بيانات إضافية منظمة",
    },
    threat_indicators: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: "مؤشرات التهديد",
    },
    geolocation: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: "بيانات الموقع الجغرافي",
    },
    device_fingerprint: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "بصمة الجهاز",
    },
    blocked: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "هل تم حظر الإجراء",
    },
    auto_resolved: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "هل تم حل الحدث تلقائياً",
    },
    resolution_status: {
      type: DataTypes.ENUM(['pending', 'investigating', 'resolved', 'false_positive', 'ignored']),
      defaultValue: 'pending',
      comment: "حالة حل الحدث",
    },
    resolved_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: User,
        key: "id",
      },
      comment: "المشرف الذي حل الحدث",
    },
    resolved_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "وقت حل الحدث",
    },
    resolution_notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "ملاحظات حول الحل",
    },
    related_event_id: {
      type: DataTypes.UUID,
      allowNull: true,
      comment: "مرجع لحدث أمني مرتبط",
    },
    source_system: {
      type: DataTypes.STRING(100),
      defaultValue: 'filter-x-api',
      comment: "النظام المصدر للحدث",
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      onUpdate: DataTypes.NOW,
    },
  },
  {
    tableName: "security_events",
    timestamps: false,
    indexes: [
      { fields: ["event_type"] },
      { fields: ["severity"] },
      { fields: ["user_id"] },
      { fields: ["ip_address"] },
      { fields: ["created_at"] },
      { fields: ["resolution_status"] },
      { fields: ["blocked"] },
      { fields: ["endpoint"] },
      { fields: ["status_code"] },
      { fields: ["request_id"] },
    ],
  }
);

// Instance methods
SecurityEvent.prototype.isCritical = function() {
  return this.severity === 'critical';
};

SecurityEvent.prototype.isResolved = function() {
  return ['resolved', 'false_positive', 'ignored'].includes(this.resolution_status);
};

SecurityEvent.prototype.isPending = function() {
  return this.resolution_status === 'pending';
};

SecurityEvent.prototype.resolve = async function(resolvedBy, notes = null) {
  this.resolution_status = 'resolved';
  this.resolved_by = resolvedBy;
  this.resolved_at = new Date();
  this.resolution_notes = notes;
  return await this.save();
};

SecurityEvent.prototype.markAsFalsePositive = async function(resolvedBy, notes = null) {
  this.resolution_status = 'false_positive';
  this.resolved_by = resolvedBy;
  this.resolved_at = new Date();
  this.resolution_notes = notes;
  return await this.save();
};

// Static methods
SecurityEvent.findCriticalEvents = function(limit = 50) {
  return SecurityEvent.findAll({
    where: { severity: 'critical' },
    order: [['created_at', 'DESC']],
    limit,
    include: [
      { model: User, as: 'User', attributes: ['id', 'username', 'full_name'] },
      { model: User, as: 'ResolvedBy', attributes: ['id', 'username', 'full_name'] }
    ]
  });
};

SecurityEvent.findUnresolvedEvents = function(limit = 100) {
  return SecurityEvent.findAll({
    where: { resolution_status: ['pending', 'investigating'] },
    order: [['created_at', 'DESC']],
    limit,
    include: [
      { model: User, as: 'User', attributes: ['id', 'username', 'full_name'] }
    ]
  });
};

SecurityEvent.findByIP = function(ipAddress, limit = 50) {
  return SecurityEvent.findAll({
    where: { ip_address: ipAddress },
    order: [['created_at', 'DESC']],
    limit
  });
};

SecurityEvent.findByUser = function(userId, limit = 50) {
  return SecurityEvent.findAll({
    where: { user_id: userId },
    order: [['created_at', 'DESC']],
    limit
  });
};

SecurityEvent.getSecurityStats = async function() {
  const [
    totalEvents,
    criticalEvents,
    unresolvedEvents,
    recentThreats,
    topIPs
  ] = await Promise.all([
    SecurityEvent.count(),
    SecurityEvent.count({ where: { severity: 'critical' } }),
    SecurityEvent.count({ where: { resolution_status: ['pending', 'investigating'] } }),
    SecurityEvent.count({ 
      where: { 
        created_at: { 
          [sequelize.Sequelize.Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) 
        } 
      } 
    }),
    SecurityEvent.findAll({
      attributes: [
        'ip_address',
        [sequelize.fn('COUNT', sequelize.col('id')), 'event_count']
      ],
      where: {
        ip_address: { [sequelize.Sequelize.Op.ne]: null }
      },
      group: ['ip_address'],
      order: [[sequelize.fn('COUNT', sequelize.col('id')), 'DESC']],
      limit: 10,
      raw: true
    })
  ]);

  return {
    total_events: totalEvents,
    critical_events: criticalEvents,
    unresolved_events: unresolvedEvents,
    recent_threats: recentThreats,
    top_threat_ips: topIPs
  };
};

SecurityEvent.cleanupOldEvents = async function(daysToKeep = 90) {
  const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);
  return await SecurityEvent.destroy({
    where: {
      created_at: { [sequelize.Sequelize.Op.lt]: cutoffDate },
      resolution_status: ['resolved', 'false_positive', 'ignored']
    }
  });
};

// Associations
SecurityEvent.belongsTo(User, { foreignKey: "user_id", as: "User" });
SecurityEvent.belongsTo(User, { foreignKey: "resolved_by", as: "ResolvedBy" });

module.exports = SecurityEvent;