'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('technician_commissions', {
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
      visit_details_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'visit_details',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      installment_payment_id: {
        type: Sequelize.INTEGER,
        comment: 'معرف زيارة تحصيل القسط',
        allowNull: true,
        references: {
          model: 'installment_payments',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      commission_type: {
        type: Sequelize.ENUM(
          'candle_change',
          'spare_part_change',
          'installation',
          'installment_payment_collection',
          'visit_bonus',
          'special_bonus',
          'manual'
        ),
        allowNull: false,
      },
      commission_amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      commission_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
      },
      is_paid: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      paid_date: {
        type: Sequelize.DATEONLY,
      },
      paid_amount: {
        type: Sequelize.DECIMAL(10, 2),
      },
      paid_by: {
        type: Sequelize.INTEGER,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      notes: {
        type: Sequelize.TEXT,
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

    await queryInterface.addIndex('technician_commissions', ['technician_id', 'commission_date'], {
      name: 'tech_commissions_tech_date_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('technician_commissions', 'tech_commissions_tech_date_idx').catch(() => {});
    await queryInterface.dropTable('technician_commissions');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_technician_commissions_commission_type";');
  },
};