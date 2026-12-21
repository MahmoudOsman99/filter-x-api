'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('security_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        primaryKey: true,
      },
      event_type: {
        type: Sequelize.ENUM(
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
        ),
        allowNull: false,
        comment: 'Type of security event',
      },
      severity: {
        type: Sequelize.ENUM('low', 'medium', 'high', 'critical'),
        defaultValue: 'medium',
        comment: 'Security event severity level',
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'User involved in the security event (null for system events)',
      },
      ip_address: {
        type: Sequelize.STRING(45), // IPv6 compatible
        allowNull: true,
        comment: 'IP address from which the event originated',
      },
      user_agent: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'User agent string of the client',
      },
      endpoint: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'API endpoint or URL where the event occurred',
      },
      http_method: {
        type: Sequelize.ENUM('GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD'),
        allowNull: true,
        comment: 'HTTP method used',
      },
      status_code: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'HTTP status code returned',
      },
      request_id: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'Unique request identifier for correlation',
      },
      session_id: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Session identifier if applicable',
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
        comment: 'Detailed description of the security event',
      },
      metadata: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Additional structured data about the event',
      },
      threat_indicators: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Indicators of compromise or threat intelligence',
      },
      geolocation: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Geographic location data (country, city, coordinates)',
      },
      device_fingerprint: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Device fingerprint hash for tracking',
      },
      blocked: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
        comment: 'Whether the action was blocked',
      },
      auto_resolved: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
        comment: 'Whether the event was automatically resolved',
      },
      resolution_status: {
        type: Sequelize.ENUM('pending', 'investigating', 'resolved', 'false_positive', 'ignored'),
        defaultValue: 'pending',
        comment: 'Current resolution status of the security event',
      },
      resolved_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'Admin user who resolved the event',
      },
      resolved_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Timestamp when the event was resolved',
      },
      resolution_notes: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Notes about the resolution',
      },
      related_event_id: {
        type: Sequelize.UUID,
        allowNull: true,
        comment: 'Reference to related security event',
      },
      source_system: {
        type: Sequelize.STRING(100),
        defaultValue: 'filter-x-api',
        comment: 'Source system that generated the event',
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        allowNull: false,
      },
    });

    const indexes = [
      ['event_type', 'security_events_event_type_idx'],
      ['severity', 'security_events_severity_idx'],
      ['user_id', 'security_events_user_id_idx'],
      ['ip_address', 'security_events_ip_address_idx'],
      ['created_at', 'security_events_created_at_idx'],
      ['resolution_status', 'security_events_resolution_status_idx'],
      ['blocked', 'security_events_blocked_idx'],
      ['endpoint', 'security_events_endpoint_idx'],
      ['status_code', 'security_events_status_code_idx'],
      ['request_id', 'security_events_request_id_idx'],
    ];

    for (const [col, name] of indexes) {
      await queryInterface.addIndex('security_events', [col], { name });
    }
  },

  async down (queryInterface, Sequelize) {
    const indexNames = [
      'security_events_request_id_idx',
      'security_events_status_code_idx',
      'security_events_endpoint_idx',
      'security_events_blocked_idx',
      'security_events_resolution_status_idx',
      'security_events_created_at_idx',
      'security_events_ip_address_idx',
      'security_events_user_id_idx',
      'security_events_severity_idx',
      'security_events_event_type_idx',
    ];

    for (const name of indexNames) {
      await queryInterface.removeIndex('security_events', name).catch(() => {});
    }

    await queryInterface.dropTable('security_events');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_security_events_event_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_security_events_severity";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_security_events_http_method";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_security_events_resolution_status";');
  },
};