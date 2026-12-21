'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('daily_assignments', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      technician_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'technicians',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      assignment_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      assignment_time: {
        type: Sequelize.TIME,
        allowNull: true,
        comment: 'وقت المهمة (إن وجد)',
      },
      assignment_type: {
        type: Sequelize.ENUM(
          'installment_collection',
          'technical_visit',
          'maintenance',
          'complaint'
        ),
        allowNull: false,
      },
      client_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'clients',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      filter_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'filters',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      visit_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'technical_visits',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      visit_detail_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'visit_details',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      installment_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'installments',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      priority: {
        type: Sequelize.ENUM('urgent', 'high', 'medium', 'low'),
        defaultValue: 'medium',
      },
      status: {
        type: Sequelize.ENUM(
          'pending',
          'in_progress',
          'completed',
          'postponed',
          'cancelled'
        ),
        defaultValue: 'pending',
      },
      expected_amount: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
      },
      collected_amount: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
      },
      commission_amount: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
      },
      required_candles: {
        type: Sequelize.JSONB,
      },
      notes: {
        type: Sequelize.TEXT,
      },
      completion_notes: {
        type: Sequelize.TEXT,
      },
      started_at: {
        type: Sequelize.DATE,
      },
      completed_at: {
        type: Sequelize.DATE,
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

    await queryInterface.addIndex('daily_assignments', ['technician_id', 'assignment_date', 'status'], {
      name: 'daily_assignments_tech_date_status_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('daily_assignments', 'daily_assignments_tech_date_status_idx').catch(() => {});
    await queryInterface.dropTable('daily_assignments');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_daily_assignments_assignment_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_daily_assignments_priority";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_daily_assignments_status";');
  },
};