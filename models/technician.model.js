const { DataTypes } = require("sequelize");
const sequelize = require("../config/database").default;
const Governorate = require("./governorate.model");
const User = require("./user.model");

const Technician = sequelize.define(
  "Technician",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: User,
        key: "id",
      },
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: "اسم الفني",
    },
    phone: {
      type: DataTypes.STRING(20),
      comment: "رقم الهاتف",
    },
    phone2: {
      type: DataTypes.STRING(20),
      comment: "رقم هاتف إضافي",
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
    national_id: {
      type: DataTypes.STRING(20),
      comment: "الرقم القومي",
    },
    hire_date: {
      type: DataTypes.DATEONLY,
      comment: "تاريخ التوظيف",
    },
    salary: {
      type: DataTypes.DECIMAL(8, 2),
      comment: "الراتب الأساسي",
    },
    total_commission: {
      type: DataTypes.DECIMAL(8, 2),
      defaultValue: 0,
      comment: "إجمالي العمولات",
    },
    paid_commission: {
      type: DataTypes.DECIMAL(8, 2),
      defaultValue: 0,
      comment: "العمولات المدفوعة",
    },
    specialization: {
      type: DataTypes.TEXT,
      comment: "التخصص",
    },
    experience_years: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: "سنوات الخبرة",
    },
    rating: {
      type: DataTypes.DECIMAL(3, 2),
      defaultValue: 5.0,
      comment: "التقييم",
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "هل الفني نشط",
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
    tableName: "technicians",
    timestamps: false,
    indexes: [
      { fields: ["name"] },
      { fields: ["phone"] },
      { fields: ["is_active"] },
    ],
  }
);

Technician.belongsTo(Governorate, { foreignKey: "governorate_id" });
Technician.belongsTo(User, { foreignKey: "user_id" });

module.exports = Technician;


