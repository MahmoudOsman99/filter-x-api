
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database").default;

const CommissionSetting = sequelize.define(
  "CommissionSetting",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    setting_key: {
      type: DataTypes.STRING(100),
      allowNull: false,
      // unique: true,
      comment: "مفتاح الإعداد",
    },
    setting_value: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: false,
      comment: "قيمة الإعداد",
    },
    category: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: "فئة الإعداد",
    },
    description: {
      type: DataTypes.TEXT,
      comment: "وصف الإعداد",
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "هل الإعداد نشط",
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      onUpdate: DataTypes.NOW,
    },
  },
  {
    tableName: "commission_settings",
    timestamps: false,
    indexes: [
      { fields: ["category"] },
      { fields: ["is_active"] },
    ],
  }
);

module.exports = CommissionSetting;


