'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('admin_activities', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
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
        type: Sequelize.ENUM(
          'login', 'logout', 'dashboard_access', 'report_generated',
          'emergency_stop', 'system_restart', 'maintenance_mode_on',
          'maintenance_mode_off', 'user_created', 'user_updated',
          'user_deleted', 'system_backup', 'security_scan',
          'rate_limit_exceeded', 'unauthorized_access', 'session_timeout',
          'suspicious_user_agent', 'malicious_request', 'blocked_ip_access',
          'ip_blocked', 'security_dashboard_access'
        ),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      ip_address: {
        type: Sequelize.STRING(45),
        allowNull: true,
      },
      user_agent: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      risk_level: {
        type: Sequelize.ENUM('low', 'medium', 'high', 'critical'),
        defaultValue: 'low',
      },
      additional_data: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('admin_activities', ['admin_id'], { name: 'admin_activities_admin_id_idx' });
    await queryInterface.addIndex('admin_activities', ['action_type'], { name: 'admin_activities_action_type_idx' });
    await queryInterface.addIndex('admin_activities', ['created_at'], { name: 'admin_activities_created_at_idx' });
    await queryInterface.addIndex('admin_activities', ['risk_level'], { name: 'admin_activities_risk_level_idx' });
  },

  down: async (queryInterface) => {
    for (const name of [
      'admin_activities_risk_level_idx',
      'admin_activities_created_at_idx',
      'admin_activities_action_type_idx',
      'admin_activities_admin_id_idx',
    ]) {
      await queryInterface.removeIndex('admin_activities', name).catch(() => {});
    }
    await queryInterface.dropTable('admin_activities');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_admin_activities_action_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_admin_activities_risk_level";');
  },
};