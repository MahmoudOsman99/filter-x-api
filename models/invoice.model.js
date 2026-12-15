
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Client = require("./client.model");
const TechnicalVisit = require("./technicalVisit.model");
const User = require("./user.model");

const Invoice = sequelize.define(
  "Invoice",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    // invoice_number: {
    //   // type: DataTypes.STRING(50),
    //   type: DataTypes.INTEGER,
    //   // unique: true,
    //   autoIncrement: true,
    //   allowNull: false,
    //   comment: "رقم الفاتورة",
    // },
    client_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف العميل",
      references: {
        model: Client,
        key: "id",
      },
    },
    technical_visit_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الزيارة الفنية",
      references: {
        model: TechnicalVisit,
        key: "id",
      },
    },
    invoice_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: "تاريخ الفاتورة",
    },
    due_date: {
      type: DataTypes.DATEONLY,
      comment: "تاريخ الاستحقاق",
    },
    subtotal: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "المجموع الفرعي",
    },
    tax_rate: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      comment: "معدل الضريبة %",
    },
    tax_amount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "مبلغ الضريبة",
    },
    discount_rate: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      comment: "معدل الخصم %",
    },
    discount_amount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "مبلغ الخصم",
    },
    total_amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "إجمالي المبلغ",
    },
    paid_amount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "المبلغ المدفوع",
    },
    remaining_amount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "المبلغ المتبقي",
    },
    status: {
      type: DataTypes.ENUM("draft", "sent", "paid", "overdue", "cancelled"),
      defaultValue: "draft",
      comment: "حالة الفاتورة",
    },
    payment_terms: {
      type: DataTypes.STRING(200),
      comment: "شروط الدفع",
    },
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات",
    },
    created_by: {
      type: DataTypes.INTEGER,
      comment: "منشئ الفاتورة",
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
    tableName: "invoices",
    timestamps: false,
    indexes: [
      // { fields: ["invoice_number"] },
      { fields: ["client_id"] },
      { fields: ["invoice_date"] },
      { fields: ["status"] },
    ],
  }
);

Invoice.belongsTo(Client, { foreignKey: "client_id" });
Invoice.belongsTo(TechnicalVisit, { foreignKey: "technical_visit_id" });
Invoice.belongsTo(User, { foreignKey: "created_by" });

module.exports = Invoice;


