
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database").default;
const Governorate = require("./governorate.model");

const Supplier = sequelize.define(
  "Supplier",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: "اسم المورد",
    },
    company_name: {
      type: DataTypes.STRING(200),
      comment: "اسم الشركة",
    },
    contact_person: {
      type: DataTypes.STRING(150),
      comment: "الشخص المسؤول",
    },
    phone: {
      type: DataTypes.STRING(20),
      comment: "رقم الهاتف",
    },
    phone2: {
      type: DataTypes.STRING(20),
      comment: "رقم هاتف إضافي",
    },
    email: {
      type: DataTypes.STRING(150),
      comment: "البريد الإلكتروني",
    },
    address: {
      type: DataTypes.TEXT,
      comment: "العنوان",
    },
    governorate_id: {
      type: DataTypes.INTEGER,
      comment: "المحافظة",
      references: {
        model: Governorate,
        key: "id",
      },
    },
    tax_number: {
      type: DataTypes.STRING(50),
      comment: "الرقم الضريبي",
    },
    commercial_register: {
      type: DataTypes.STRING(50),
      comment: "السجل التجاري",
    },
    payment_terms: {
      type: DataTypes.STRING(100),
      comment: "شروط الدفع",
    },
    credit_limit: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      comment: "حد الائتمان",
    },
    current_balance: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      comment: "الرصيد الحالي",
    },
    supplier_type: {
      type: DataTypes.ENUM("local", "international"),
      defaultValue: "local",
      comment: "نوع المورد",
    },
    rating: {
      type: DataTypes.TINYINT,
      defaultValue: 5,
      comment: "تقييم المورد من 1-10",
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "هل المورد نشط",
    },
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات",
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
    tableName: "suppliers",
    timestamps: false,
    indexes: [
      { fields: ["name"] },
      { fields: ["phone"] },
      { fields: ["is_active"] },
      { fields: ["supplier_type"] },
    ],
  }
);

Supplier.belongsTo(Governorate, { foreignKey: "governorate_id" });

module.exports = Supplier;


