const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const InventoryStock = sequelize.define(
  "InventoryStock",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    warehouse_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "warehouses",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    item_type: {
      type: DataTypes.ENUM("candle_type", "product", "spare_part"),
      allowNull: false,
    },
    item_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    quantity: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
    },
    reserved_quantity: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
    },
    minimum_stock: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
    },
    avg_cost: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "inventory_stocks",
    timestamps: false,
    indexes: [
      { fields: ["item_type", "item_id"], name: "idx_inventory_stocks_item" },
    ],
    uniqueKeys: {
      uq_inventory_stocks_warehouse_item: {
        fields: ["warehouse_id", "item_type", "item_id"],
      },
    },
  }
);

module.exports = InventoryStock;