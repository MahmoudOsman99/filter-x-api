
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('technical_visits', {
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
      filter_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'filters',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      technician_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'technicians',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      responsible_employee_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      visit_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      scheduled_time: {
        type: Sequelize.TIME,
      },
      visit_type: {
        type: Sequelize.ENUM(
          'maintenance',
          'repair',
          'installation',
          'inspection',
          'installment_collection'
        ),
        defaultValue: 'maintenance',
      },
      tds_before: {
        type: Sequelize.DECIMAL(6, 2),
      },
      tds_after: {
        type: Sequelize.DECIMAL(6, 2),
      },
      ph_before: {
        type: Sequelize.DECIMAL(4, 2),
      },
      ph_after: {
        type: Sequelize.DECIMAL(4, 2),
      },
      total_cost: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
      },
      amount_paid: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
      },
      remaining_amount: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
      },
      visit_notes: {
        type: Sequelize.TEXT,
      },
      customer_feedback: {
        type: Sequelize.TEXT,
      },
      customer_rating: {
        type: Sequelize.TINYINT,
      },
      status: {
        type: Sequelize.ENUM(
          'scheduled',
          'in_progress',
          'completed',
          'cancelled',
          'rescheduled'
        ),
        defaultValue: 'scheduled',
      },
      created_by: {
        type: Sequelize.INTEGER,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      completed_at: {
        type: Sequelize.DATE,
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
    await queryInterface.dropTable('technical_visits');
  }
};


