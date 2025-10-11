
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('technical_visits', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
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
      tds: {
        type: Sequelize.DECIMAL(6, 2),

      },
      ph: {
        type: Sequelize.DECIMAL(4, 2),
        defaultValue: 7.1
      },
      total_cost: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
      },
      total_cost_for_changed_items: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
        comment: "إجمالي تكلفة قطع الغيار الشمع التي تم تغييرهم",
      },
      labor_cost: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
        comment: "تكلفة المصنعية او الخدمة",
      },
      other_cost: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
        comment: "تكاليف أخرى",
      },
      discount_amount: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
      },
      remaining_after_discount: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
        comment: "المبلغ المتبقي بعد الخصم",
      },
      paid_amount: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
      },
      remaining_amount: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
      },
      notes: {
        type: Sequelize.TEXT,
      },
      client_feedback: {
        type: Sequelize.TEXT,
      },
      client_rating: {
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

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('technical_visits');
  }
};


