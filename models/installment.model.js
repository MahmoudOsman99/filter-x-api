
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Customer = require("./customer.model");
const Product = require("./product.model");
const User = require("./user.model");

const Installment = sequelize.define(
  "Installment",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    customer_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف العميل",
      references: {
        model: Customer,
        key: "id",
      },
    },
    product_id: {
      type: DataTypes.INTEGER,
      comment: "معرف المنتج",
      references: {
        model: Product,
        key: "id",
      },
    },
    installment_type: {
      type: DataTypes.ENUM("filter", "maintenance_remaining"),
      defaultValue: "filter",
      comment: "نوع القسط",
    },
    total_amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "المبلغ الإجمالي",
    },
    down_payment: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "المقدم",
    },
    financed_amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "المبلغ المقسط",
    },
    interest_rate: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      comment: "معدل الفائدة %",
    },
    total_interest: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "إجمالي الفائدة",
    },
    monthly_payment: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "القسط الشهري",
    },
    installment_months: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "عدد الأقساط",
    },
    remaining_amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "المبلغ المتبقي",
    },
    paid_amount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "المبلغ المدفوع",
    },
    start_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: "تاريخ بداية الأقساط",
    },
    end_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: "تاريخ انتهاء الأقساط",
    },
    status: {
      type: DataTypes.ENUM("active", "completed", "cancelled", "overdue"),
      defaultValue: "active",
      comment: "حالة القسط",
    },
    is_insured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "هل القسط مؤمن عليه",
    },
    insurance_amount: {
      type: DataTypes.DECIMAL(8, 2),
      defaultValue: 0,
      comment: "مبلغ التأمين",
    },
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات",
    },
    created_by: {
      type: DataTypes.INTEGER,
      comment: "منشئ القسط",
      references: {
        model: User,
        key: "id",
      },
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
    tableName: "installments",
    timestamps: false,
    indexes: [
      { fields: ["customer_id"] },
      { fields: ["status"] },
      { fields: ["is_insured"] },
      { fields: ["start_date"] },
      { fields: ["end_date"] },
    ],
  }
);

Installment.belongsTo(Customer, { foreignKey: "customer_id" });
Installment.belongsTo(Product, { foreignKey: "product_id" });
Installment.belongsTo(User, { foreignKey: "created_by" });

module.exports = Installment;


