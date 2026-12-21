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
        defaultValue: 7.1,
      },
      total_cost: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
      },
      total_cost_for_changed_items: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
        comment: 'إجمالي تكلفة قطع الغيار الشمع التي تم تغييرهم',
      },
      labor_cost: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
        comment: 'تكلفة المصنعية او الخدمة',
      },
      other_cost: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
        comment: 'تكاليف أخرى',
      },
      discount_amount: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
      },
      remaining_after_discount: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
        comment: 'المبلغ المتبقي بعد الخصم',
      },
      paid_amount: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
      },
      remaining_amount: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
      },
      notes: {
        type: Sequelize.TEXT,
      },
      client_feedback: {
        type: Sequelize.TEXT,
      },
      client_rating: {
        type: Sequelize.SMALLINT,
      },
      status: {
        type: Sequelize.ENUM(
          'scheduled',
          'in_progress',
          'completed',
          'cancelled',
                  'pending_review',
          'rescheduled'
        ),
        defaultValue: 'scheduled',
      },
       reviewer_notes: {
            type: Sequelize.TEXT,
            comment: "ملاحظات المراجع",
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
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('technical_visits', ['client_id'], {
      name: 'technical_visits_client_id_idx',
    });
    await queryInterface.addIndex('technical_visits', ['technician_id', 'visit_date', 'status'], {
      name: 'technical_visits_tech_date_status_idx',
    });
    await queryInterface.addConstraint('technical_visits', {
      fields: ['client_rating'],
      type: 'check',
      name: 'technical_visits_rating_check',
      where: Sequelize.or(
        { client_rating: null },
        { client_rating: { [Sequelize.Op.between]: [1, 5] } }
      ),
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('technical_visits', 'technical_visits_rating_check').catch(() => {});
    await queryInterface.removeIndex('technical_visits', 'technical_visits_tech_date_status_idx').catch(() => {});
    await queryInterface.removeIndex('technical_visits', 'technical_visits_client_id_idx').catch(() => {});
    await queryInterface.dropTable('technical_visits');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_technical_visits_visit_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_technical_visits_status";');
  },
};