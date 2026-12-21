'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('installment_payments', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      installment_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'installments',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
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
      payment_amount: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      payment_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      payment_method: {
        type: Sequelize.ENUM('cash', 'bank_transfer', 'check', 'card'),
        defaultValue: 'cash',
      },
      reference_number: {
        type: Sequelize.STRING(100),
      },
      status: {
        type: Sequelize.ENUM('pending', 'paid', 'failed', 'refunded'),
        defaultValue: 'paid',
      },
      notes: {
        type: Sequelize.TEXT,
      },
      collector_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'technicians',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      employee_id: {
        type: Sequelize.INTEGER,
        comment: 'Responsible Employee',
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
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

    await queryInterface.addIndex('installment_payments', ['installment_id', 'payment_date'], {
      name: 'installment_payments_inst_date_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('installment_payments', 'installment_payments_inst_date_idx').catch(() => {});
    await queryInterface.dropTable('installment_payments');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_installment_payments_payment_method";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_installment_payments_status";');
  },
};