'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('notifications', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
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
        type: Sequelize.ENUM([
          'system_alert', 'pending_action', 'security_alert',
          'new_assignment', 'visit_reminder', 'commission_update',
          'payment_overdue', 'payment_reminder', 'visit_confirmation',
          'promotion', 'system_maintenance', 'user_message'
        ]),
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
        type: Sequelize.ENUM(['low', 'medium', 'high', 'critical']),
        defaultValue: 'medium',
      },
      category: {
        type: Sequelize.ENUM([
          'system', 'business', 'security', 'assignment', 
          'visit', 'payment', 'promotion', 'maintenance'
        ]),
        allowNull: false,
      },
      is_read: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      action_type: {
        type: Sequelize.ENUM(['navigate', 'call', 'email', 'none']),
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
        type: Sequelize.JSON,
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
        defaultValue: Sequelize.NOW,
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      }
    });

    // Add indexes
    await queryInterface.addIndex('notifications', ['user_id']);
    await queryInterface.addIndex('notifications', ['type']);
    await queryInterface.addIndex('notifications', ['priority']);
    await queryInterface.addIndex('notifications', ['is_read']);
    await queryInterface.addIndex('notifications', ['created_at']);
    await queryInterface.addIndex('notifications', ['expires_at']);
    await queryInterface.addIndex('notifications', ['related_entity_type', 'related_entity_id']);
    await queryInterface.addIndex('notifications', ['user_id', 'is_read', 'created_at'], {
      name: 'user_unread_notifications'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('notifications');
  }
};