const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const TechnicianCommission = require("./technicianCommission.model");
const Technician = require("./technician.model");
const User = require("./user.model");

const CommissionPayment = sequelize.define(
  "CommissionPayment",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    commission_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: TechnicianCommission,
        key: "id",
      },
    },
    technician_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Technician,
        key: "id",
      },
    },
    technician_name: {
      type: DataTypes.STRING(200),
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
    tableName: "commission_payments",
    timestamps: false,
    indexes: [
      { fields: ["commission_id"] },
      { fields: ["technician_id", "paid_at"] },
    ],
  }
);

CommissionPayment.belongsTo(TechnicianCommission, { foreignKey: "commission_id" });
CommissionPayment.belongsTo(Technician, { foreignKey: "technician_id" });
CommissionPayment.belongsTo(User, { foreignKey: "paid_by", as: "PaidBy" });

module.exports = CommissionPayment;