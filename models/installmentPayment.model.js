
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database").default;
const Installment = require("./installment.model");
const Technician = require("./technician.model");
const User = require("./user.model");
const Client = require("./client.model");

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
    client_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف العميل",
      references: {
        model: Client,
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
    status: {
      type: DataTypes.ENUM("pending", "paid", "failed", "refunded"),
      defaultValue: "paid",
      comment: "حالة الدفع",
    },
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات",
    },
    collector_id: {
      type: DataTypes.INTEGER,
      comment: "Collected technician or the collecter",
      references: {
        model: Technician,
        key: "id",
      },
    },
    employee_id: {
      type: DataTypes.INTEGER,
      comment: "Responsible Employee",
      references: {
        model: User,
        key: "id",
      },
    },
    created_by: {
      type: DataTypes.INTEGER,
      comment: "Logged in User who created this record",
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
InstallmentPayment.belongsTo(Technician, { foreignKey: "collector_id" });
InstallmentPayment.belongsTo(User, { foreignKey: "created_by" });
InstallmentPayment.belongsTo(User, { foreignKey: "employee_id" });
InstallmentPayment.belongsTo(Client, { foreignKey: "client_id" });

module.exports = InstallmentPayment;


