const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Warehouse = sequelize.define(
  "Warehouse",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(120),
      allowNull: false,
      comment: "اسم المخزن أو الفرع أو السيارة",
    },
    code: {
      type: DataTypes.STRING(40),
      allowNull: false,
      unique: true,
      comment: "كود تعريفي فريد للمخزن",
    },
    warehouse_type: {
      type: DataTypes.ENUM("main", "branch", "pickup", "vehicle"),
      allowNull: false,
      defaultValue: "main",
      comment: "نوع المخزن",
    },
    address: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "العنوان أو وصف المركبة",
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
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
    tableName: "warehouses",
    timestamps: false,
    indexes: [
      { fields: ["is_active", "warehouse_type"], name: "idx_warehouses_active_type" },
    ],
  }
);

module.exports = Warehouse;