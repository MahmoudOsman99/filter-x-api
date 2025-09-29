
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
        allowNull: true, // Can be null for manual commissions
        references: {
          model: 'visit_details',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      installment_payment_id: {
        type: Sequelize.INTEGER,
        comment: "معرف زيارة تحصيل القسط",
        allowNull: true, // Can be null for manual commissions
        references: {
          model: 'installment_payments',
          key: "id",
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      commission_type: {
        type: Sequelize.ENUM('candle_change', 'spare_part_change', 'installation', "installment_payment_collection", 'visit_bonus', 'special_bonus', 'manual'),
        allowNull: false,
      },
      commission_amount: {
        type: Sequelize.DECIMAL(5, 2),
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
        type: Sequelize.DECIMAL(8, 2),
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
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('technician_commissions');
  }
};


