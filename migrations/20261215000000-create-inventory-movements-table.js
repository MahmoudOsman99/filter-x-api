"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("inventory_movements", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      item_type: {
        type: Sequelize.ENUM("product", "candle", "spare_part"),
        allowNull: false,
      },
      item_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      item_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      user_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      movement_type: {
        type: Sequelize.ENUM("stock_in", "stock_out", "adjustment", "opening_stock"),
        allowNull: false,
      },
      quantity_change: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      stock_before: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      stock_after: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      technical_visit_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      visit_detail_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("inventory_movements", ["item_type", "item_id"]);
    await queryInterface.addIndex("inventory_movements", ["user_id"]);
    await queryInterface.addIndex("inventory_movements", ["created_at"]);
    await queryInterface.addIndex("inventory_movements", ["technical_visit_id"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("inventory_movements");
  },
};
