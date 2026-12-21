"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      'ALTER TYPE "enum_inventory_movements_item_type" ADD VALUE IF NOT EXISTS \'candle_type\';'
    );
    await queryInterface.sequelize.query(
      'ALTER TYPE "enum_inventory_movements_movement_type" ADD VALUE IF NOT EXISTS \'in\';'
    );
    await queryInterface.sequelize.query(
      'ALTER TYPE "enum_inventory_movements_movement_type" ADD VALUE IF NOT EXISTS \'out\';'
    );

    await queryInterface.changeColumn(
      "inventory_movements",
      "quantity_change",
      {
        type: Sequelize.DECIMAL(12, 3),
        allowNull: false,
      }
    );
    await queryInterface.changeColumn(
      "inventory_movements",
      "stock_before",
      {
        type: Sequelize.DECIMAL(12, 3),
        allowNull: false,
      }
    );
    await queryInterface.changeColumn(
      "inventory_movements",
      "stock_after",
      {
        type: Sequelize.DECIMAL(12, 3),
        allowNull: false,
      }
    );

    await queryInterface.addColumn("inventory_movements", "warehouse_id", {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: "warehouses", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
    await queryInterface.addColumn("inventory_movements", "quantity", {
      type: Sequelize.DECIMAL(12, 3),
      allowNull: true,
    });
    await queryInterface.addColumn("inventory_movements", "unit_cost", {
      type: Sequelize.DECIMAL(12, 4),
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("inventory_movements", "unit_cost");
    await queryInterface.removeColumn("inventory_movements", "quantity");
    await queryInterface.removeColumn("inventory_movements", "warehouse_id");
    await queryInterface.changeColumn(
      "inventory_movements",
      "stock_after",
      { type: Sequelize.INTEGER, allowNull: false }
    );
    await queryInterface.changeColumn(
      "inventory_movements",
      "stock_before",
      { type: Sequelize.INTEGER, allowNull: false }
    );
    await queryInterface.changeColumn(
      "inventory_movements",
      "quantity_change",
      { type: Sequelize.INTEGER, allowNull: false }
    );
  },
};
