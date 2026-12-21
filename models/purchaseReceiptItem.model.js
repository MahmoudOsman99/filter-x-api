const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const PurchaseReceiptItem = sequelize.define(
  "PurchaseReceiptItem",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    purchase_receipt_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "purchase_receipts", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    item_type: {
      type: DataTypes.ENUM("candle_type", "spare_part", "product"),
      allowNull: false,
    },
    item_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    quantity: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
    },
    unit_price: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
    },
    allocated_shipping: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      defaultValue: 0,
    },
    line_total_cost: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
    },
    effective_unit_cost: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
    },
    prev_quantity: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
    },
    prev_avg_cost: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      defaultValue: 0,
    },
    new_avg_cost: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      defaultValue: 0,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "purchase_receipt_items",
    timestamps: false,
    indexes: [
      { fields: ["purchase_receipt_id"], name: "idx_pri_receipt_id" },
      { fields: ["item_type", "item_id"], name: "idx_pri_item" },
    ],
  }
);

module.exports = PurchaseReceiptItem;