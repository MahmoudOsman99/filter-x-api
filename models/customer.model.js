
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Governorate = require("./governorate.model");

const Customer = sequelize.define(
  "Customer",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    cardNumber: {
      type: DataTypes.INTEGER,
      
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: "اسم العميل",
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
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
    location: {
      type: DataTypes.TEXT,
      comment: "الموقع الجغرافي أو تفاصيل الموقع",
    },
    governorate_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      comment: "المحافظة (افتراضي: السويس)",
      references: {
        model: Governorate,
        key: "id",
      },
    },
    is_internal: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "هل العميل داخلي",
    },
    user_id: {
      type: DataTypes.INTEGER,
      comment: "معرف المستخدم المرتبط",
      references: {
        model: "users",
        key: "id",
      },
    },
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات",
    },
    customer_secret_code: {
      type: DataTypes.STRING(10),
      comment: "الكود السري للعميل",
    },
    is_active_for_visits: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "نشط للزيارات الفنية",
    },
    registration_date: {
      type: DataTypes.DATEONLY,
      defaultValue: DataTypes.NOW,
      comment: "تاريخ التسجيل",
    },
    last_visit_date: {
      type: DataTypes.DATEONLY,
      comment: "تاريخ آخر زيارة",
    },
    next_maintenance_date: {
      type: DataTypes.DATEONLY,
      comment: "تاريخ الصيانة القادمة",
    },
    total_purchases: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      comment: "إجمالي المشتريات",
    },
    customer_type: {
      type: DataTypes.ENUM("individual", "company"),
      defaultValue: "individual",
      comment: "نوع العميل",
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
    tableName: "customers",
    timestamps: false,
    indexes: [
      { fields: ["name"] },
      { fields: ["phone"] },
      { fields: ["governorate_id"] },
      { fields: ["is_active_for_visits"] },
    ],
  }
);

Customer.belongsTo(Governorate, { foreignKey: "governorate_id" });

module.exports = Customer;


