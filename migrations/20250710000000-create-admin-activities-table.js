'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('admin_activities', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      admin_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      action_type: {
        type: Sequelize.ENUM([
          'login', 'logout', 'dashboard_access', 'report_generated', 
          'emergency_stop', 'system_restart', 'maintenance_mode_on', 
          'maintenance_mode_off', 'user_created', 'user_updated', 
          'user_deleted', 'system_backup', 'security_scan',
          'rate_limit_exceeded', 'unauthorized_access', 'session_timeout',
          'suspicious_user_agent', 'malicious_request', 'blocked_ip_access',
          'ip_blocked', 'security_dashboard_access'
        ]),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      ip_address: {
        type: Sequelize.STRING(45), // IPv6 compatible
        allowNull: true,
      },
      user_agent: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      risk_level: {
        type: Sequelize.ENUM(['low', 'medium', 'high', 'critical']),
        defaultValue: 'low',
      },
      additional_data: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
        allowNull: false,
      },
    });

    // Add indexes for better performance
    await queryInterface.addIndex('admin_activities', ['admin_id']);
    await queryInterface.addIndex('admin_activities', ['action_type']);
    await queryInterface.addIndex('admin_activities', ['created_at']);
    await queryInterface.addIndex('admin_activities', ['risk_level']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('admin_activities');
  }
};