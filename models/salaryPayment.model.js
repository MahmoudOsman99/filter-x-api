const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const User = require("./user.model");

const SalaryPayment = sequelize.define(
  "SalaryPayment",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: User,
        key: "id",
      },
    },
    user_name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    user_role: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    salary_period: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    paid_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    paid_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: User,
        key: "id",
      },
    },
    paid_by_name: {
      type: DataTypes.STRING(200),
      allowNull: false,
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
    tableName: "salary_payments",
    timestamps: false,
    indexes: [
      { fields: ["user_id", "salary_period"] },
      { fields: ["paid_at"] },
    ],
  }
);

SalaryPayment.belongsTo(User, { foreignKey: "user_id", as: "Employee" });
SalaryPayment.belongsTo(User, { foreignKey: "paid_by", as: "PaidBy" });

module.exports = SalaryPayment;