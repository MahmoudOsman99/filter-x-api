
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Installment = require("./installment.model");
const User = require("./user.model");

const InstallmentPayment = sequelize.define(
  "InstallmentPayment",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    installment_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف القسط",
      references: {
        model: Installment,
        key: "id",
      },
    },
    payment_amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "مبلغ الدفعة",
    },
    payment_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: "تاريخ الدفع",
    },
    payment_method: {
      type: DataTypes.ENUM("cash", "bank_transfer", "check", "card"),
      defaultValue: "cash",
      comment: "طريقة الدفع",
    },
    reference_number: {
      type: DataTypes.STRING(100),
      comment: "رقم المرجع",
    },
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات",
    },
    received_by: {
      type: DataTypes.INTEGER,
      comment: "مستلم الدفعة",
      references: {
        model: User,
        key: "id",
      },
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "installment_payments",
    timestamps: false,
    indexes: [
      { fields: ["installment_id"] },
      { fields: ["payment_date"] },
    ],
  }
);

InstallmentPayment.belongsTo(Installment, { foreignKey: "installment_id" });
InstallmentPayment.belongsTo(User, { foreignKey: "received_by" });

module.exports = InstallmentPayment;


