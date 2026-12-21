'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('commission_payments', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      commission_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'technician_commissions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      technician_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'technicians', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      technician_name: {
        type: Sequelize.STRING(200),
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
    await queryInterface.addIndex('commission_payments', ['commission_id'], {
      name: 'commission_payments_commission_id_idx',
    });
    await queryInterface.addIndex('commission_payments', ['technician_id', 'paid_at'], {
      name: 'commission_payments_tech_paid_at_idx',
    });
    await queryInterface.sequelize.query(`
      INSERT INTO commission_payments
        (commission_id, technician_id, technician_name, amount, paid_at, paid_by, paid_by_name, notes, created_at)
      SELECT
        commission.id,
        commission.technician_id,
        COALESCE(technician.name, 'Deleted technician'),
        commission.paid_amount,
        COALESCE(commission.paid_date, commission.created_at, CURRENT_TIMESTAMP),
        commission.paid_by,
        COALESCE(payer.full_name, payer.username, 'Unknown user'),
        'Imported legacy paid amount; original payment splits are unavailable',
        COALESCE(commission.paid_date, commission.created_at, CURRENT_TIMESTAMP)
      FROM technician_commissions AS commission
      LEFT JOIN technicians AS technician ON technician.id = commission.technician_id
      LEFT JOIN users AS payer ON payer.id = commission.paid_by
      WHERE COALESCE(commission.paid_amount, 0) > 0
    `);
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('commission_payments', 'commission_payments_tech_paid_at_idx').catch(() => {});
    await queryInterface.removeIndex('commission_payments', 'commission_payments_commission_id_idx').catch(() => {});
    await queryInterface.dropTable('commission_payments');
  },
};