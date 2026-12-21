'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('installments', {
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
      product_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'products',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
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
      technical_visit_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'technical_visits',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      installment_type: {
        type: Sequelize.ENUM('filter', 'product', 'maintenance_remaining'),
        defaultValue: 'filter',
      },
      selling_price: {
        type: Sequelize.DECIMAL(12, 2),
      },
      total_amount: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      down_payment: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
      },
      financed_amount: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      interest_rate: {
        type: Sequelize.DECIMAL(6, 2),
        defaultValue: 0,
      },
      total_interest: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
      },
      monthly_payment: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      installment_months: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      remaining_amount: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      paid_amount: {
        type: Sequelize.DECIMAL(12, 2),
        defaultValue: 0,
      },
      start_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      end_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM('active', 'completed', 'cancelled', 'overdue'),
        defaultValue: 'active',
      },
      is_insured: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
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

    await queryInterface.addIndex('installments', ['client_id', 'status'], {
      name: 'installments_client_status_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('installments', 'installments_client_status_idx').catch(() => {});
    await queryInterface.dropTable('installments');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_installments_installment_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_installments_status";');
  },
};