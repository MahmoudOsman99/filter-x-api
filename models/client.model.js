
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Governorate = require("./governorate.model");

const Client = sequelize.define(
  "Client",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
      card_number: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
  },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: "اسم العميل",
    },
    client_grade: {
      type: DataTypes.STRING(200),
      comment: "Like: VIP, and other",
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
    longitude: {
      type: DataTypes.DECIMAL(10, 7),
      comment: "خط الطول",
    },
    latitude: {
      type: DataTypes.DECIMAL(10, 7),
      comment: "خط العرض",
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
    client_secret_code: {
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
    client_type: {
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
    tableName: "clients",
    timestamps: false,
    indexes: [
      // { fields: ["name"] },
      { fields: ["phone"] },
      // { fields: ["governorate_id"] },
      // { fields: ["is_active_for_visits"] },
    ],
  }
);

Client.belongsTo(Governorate, { foreignKey: "governorate_id" });

module.exports = Client;


