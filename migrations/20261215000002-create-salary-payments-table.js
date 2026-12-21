'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('salary_payments', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      user_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      user_role: {
        type: Sequelize.STRING(30),
        allowNull: false,
      },
      salary_period: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      amount: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      paid_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      paid_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      paid_by_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });
    await queryInterface.addIndex('salary_payments', ['user_id', 'salary_period'], {
      name: 'salary_payments_user_period_idx',
    });
    await queryInterface.addIndex('salary_payments', ['paid_at'], {
      name: 'salary_payments_paid_at_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('salary_payments', 'salary_payments_paid_at_idx').catch(() => {});
    await queryInterface.removeIndex('salary_payments', 'salary_payments_user_period_idx').catch(() => {});
    await queryInterface.dropTable('salary_payments');
  },
};