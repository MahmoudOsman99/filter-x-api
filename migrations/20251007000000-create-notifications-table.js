'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('notifications', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      type: {
        type: Sequelize.ENUM(
          'system_alert', 'pending_action', 'security_alert',
          'new_assignment', 'visit_reminder', 'commission_update',
          'payment_overdue', 'payment_reminder', 'visit_confirmation',
          'promotion', 'system_maintenance', 'user_message'
        ),
        allowNull: false,
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      message: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      priority: {
        type: Sequelize.ENUM('low', 'medium', 'high', 'critical'),
        defaultValue: 'medium',
      },
      category: {
        type: Sequelize.ENUM(
          'system', 'business', 'security', 'assignment',
          'visit', 'payment', 'promotion', 'maintenance'
        ),
        allowNull: false,
      },
      is_read: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      action_type: {
        type: Sequelize.ENUM('navigate', 'call', 'email', 'none'),
        defaultValue: 'none',
      },
      action_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      icon: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      metadata: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      sent_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      related_entity_type: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      related_entity_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('notifications', ['user_id'], { name: 'notifications_user_id_idx' });
    await queryInterface.addIndex('notifications', ['type'], { name: 'notifications_type_idx' });
    await queryInterface.addIndex('notifications', ['priority'], { name: 'notifications_priority_idx' });
    await queryInterface.addIndex('notifications', ['is_read'], { name: 'notifications_is_read_idx' });
    await queryInterface.addIndex('notifications', ['created_at'], { name: 'notifications_created_at_idx' });
    await queryInterface.addIndex('notifications', ['expires_at'], { name: 'notifications_expires_at_idx' });
    await queryInterface.addIndex('notifications', ['related_entity_type', 'related_entity_id'], {
      name: 'notifications_related_entity_idx',
    });
    await queryInterface.addIndex('notifications', ['user_id', 'is_read', 'created_at'], {
      name: 'user_unread_notifications',
    });
  },

  down: async (queryInterface) => {
    for (const name of [
      'user_unread_notifications',
      'notifications_related_entity_idx',
      'notifications_expires_at_idx',
      'notifications_created_at_idx',
      'notifications_is_read_idx',
      'notifications_priority_idx',
      'notifications_type_idx',
      'notifications_user_id_idx',
    ]) {
      await queryInterface.removeIndex('notifications', name).catch(() => {});
    }
    await queryInterface.dropTable('notifications');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_notifications_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_notifications_priority";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_notifications_category";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_notifications_action_type";');
  },
};