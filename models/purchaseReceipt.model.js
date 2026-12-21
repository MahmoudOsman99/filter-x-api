const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const PurchaseReceipt = sequelize.define(
  "PurchaseReceipt",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    receipt_number: {
      type: DataTypes.STRING(80),
      allowNull: false,
      unique: true,
    },
    supplier_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "suppliers", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    warehouse_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "warehouses", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    received_by_user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    received_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    shipping_cost: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    shipping_allocation: {
      type: DataTypes.ENUM("by_value", "by_quantity"),
      allowNull: false,
      defaultValue: "by_value",
    },
    subtotal_cost: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    total_cost: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    status: {
      type: DataTypes.ENUM("posted", "cancelled"),
      allowNull: false,
      defaultValue: "posted",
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
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "purchase_receipts",
    timestamps: false,
    indexes: [
      { fields: ["warehouse_id", "received_at"], name: "idx_purchase_receipts_wh_date" },
      { fields: ["supplier_id"], name: "idx_purchase_receipts_supplier" },
      { fields: ["received_by_user_id"], name: "idx_purchase_receipts_receiver" },
    ],
  }
);

module.exports = PurchaseReceipt;