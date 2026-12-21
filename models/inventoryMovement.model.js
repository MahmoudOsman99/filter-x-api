const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const InventoryMovement = sequelize.define(
  "InventoryMovement",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    item_type: {
      type: DataTypes.ENUM("product", "candle", "candle_type", "spare_part"),
      allowNull: false,
    },
    item_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    item_name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    user_name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    movement_type: {
      type: DataTypes.ENUM(
        "stock_in",
        "stock_out",
        "adjustment",
        "opening_stock",
        "in",
        "out"
      ),
      allowNull: false,
    },
    quantity_change: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
    },
    stock_before: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
    },
    stock_after: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
    },
    technical_visit_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    visit_detail_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    warehouse_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "warehouses",
        key: "id",
      },
    },
    quantity: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: true,
    },
    unit_cost: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "inventory_movements",
    timestamps: false,
    indexes: [
      { fields: ["item_type", "item_id"] },
      { fields: ["user_id"] },
      { fields: ["created_at"] },
      { fields: ["technical_visit_id"] },
    ],
  }
);

module.exports = InventoryMovement;