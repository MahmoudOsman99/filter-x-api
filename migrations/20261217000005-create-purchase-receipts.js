'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('purchase_receipts', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      receipt_number: {
        type: Sequelize.STRING(80),
        allowNull: false,
        unique: true,
      },
      supplier_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'suppliers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      warehouse_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'warehouses', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      received_by_user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      received_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      shipping_cost: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      shipping_allocation: {
        type: Sequelize.ENUM('by_value', 'by_quantity'),
        allowNull: false,
        defaultValue: 'by_value',
      },
      subtotal_cost: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      total_cost: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: Sequelize.ENUM('posted', 'cancelled'),
        allowNull: false,
        defaultValue: 'posted',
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
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('purchase_receipts', ['warehouse_id', 'received_at'], {
      name: 'idx_purchase_receipts_wh_date',
    });
    await queryInterface.addIndex('purchase_receipts', ['supplier_id'], {
      name: 'idx_purchase_receipts_supplier',
    });
    await queryInterface.addIndex('purchase_receipts', ['received_by_user_id'], {
      name: 'idx_purchase_receipts_receiver',
    });

    await queryInterface.createTable('purchase_receipt_items', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      purchase_receipt_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'purchase_receipts', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      item_type: {
        type: Sequelize.ENUM('candle_type', 'spare_part', 'product'),
        allowNull: false,
      },
      item_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      quantity: {
        type: Sequelize.DECIMAL(12, 3),
        allowNull: false,
      },
      unit_price: {
        type: Sequelize.DECIMAL(12, 4),
        allowNull: false,
      },
      allocated_shipping: {
        type: Sequelize.DECIMAL(12, 4),
        allowNull: false,
        defaultValue: 0,
      },
      line_total_cost: {
        type: Sequelize.DECIMAL(12, 4),
        allowNull: false,
      },
      effective_unit_cost: {
        type: Sequelize.DECIMAL(12, 4),
        allowNull: false,
      },
      prev_quantity: {
        type: Sequelize.DECIMAL(12, 3),
        allowNull: false,
        defaultValue: 0,
      },
      prev_avg_cost: {
        type: Sequelize.DECIMAL(12, 4),
        allowNull: false,
        defaultValue: 0,
      },
      new_avg_cost: {
        type: Sequelize.DECIMAL(12, 4),
        allowNull: false,
        defaultValue: 0,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('purchase_receipt_items', ['purchase_receipt_id'], {
      name: 'idx_pri_receipt_id',
    });
    await queryInterface.addIndex('purchase_receipt_items', ['item_type', 'item_id'], {
      name: 'idx_pri_item',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('purchase_receipt_items');
    await queryInterface.dropTable('purchase_receipts');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_purchase_receipt_items_item_type";').catch(() => {});
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_purchase_receipts_status";').catch(() => {});
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_purchase_receipts_shipping_allocation";').catch(() => {});
  },
};