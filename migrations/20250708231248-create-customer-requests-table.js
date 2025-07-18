
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('customer_requests', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      customer_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'customers',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      request_type: {
        type: Sequelize.ENUM(
          'technical_visit',
          'maintenance',
          'complaint',
          'periodic_visit'
        ),
        allowNull: false,
      },
      priority: {
        type: Sequelize.ENUM('urgent', 'high', 'medium', 'low'),
        defaultValue: 'medium',
      },
      status: {
        type: Sequelize.ENUM(
          'pending',
          'approved',
          'rejected',
          'in_progress',
          'completed',
          'cancelled'
        ),
        defaultValue: 'pending',
      },
      subject: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      preferred_date: {
        type: Sequelize.DATEONLY,
      },
      preferred_time_from: {
        type: Sequelize.TIME,
      },
      preferred_time_to: {
        type: Sequelize.TIME,
      },
      assigned_technician_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'technicians',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      assigned_date: {
        type: Sequelize.DATEONLY,
      },
      visit_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'technical_visits',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      admin_notes: {
        type: Sequelize.TEXT,
      },
      customer_phone: {
        type: Sequelize.STRING(20),
      },
      is_emergency: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      estimated_cost: {
        type: Sequelize.DECIMAL(10, 2),
      },
      actual_cost: {
        type: Sequelize.DECIMAL(10, 2),
      },
      completion_date: {
        type: Sequelize.DATE,
      },
      customer_satisfaction: {
        type: Sequelize.TINYINT,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('customer_requests');
  }
};


