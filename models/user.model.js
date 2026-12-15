
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Governorate = require("./governorate.model");

const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    username: {
      type: DataTypes.STRING(50),
      allowNull: false,
      // unique: true,
      comment: "اسم المستخدم",
    },
    email: {
      type: DataTypes.STRING(150),
      // unique: true,
      comment: "البريد الإلكتروني",
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: "كلمة المرور المشفرة",
    },
    full_name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: "الاسم الكامل",
    },
    phone: {
      type: DataTypes.STRING(20),
      comment: "رقم الهاتف",
    },
    salary: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: "الراتب الأساسي للموظف غير الفني",
    },
    role: {
      type: DataTypes.ENUM("admin", "manager", "employee", "technician", "client"),
      allowNull: false,
      comment: "الدور",
    },
    governorate_id: {
      type: DataTypes.INTEGER,
      comment: "المحافظة",
      references: {
        model: Governorate,
        key: "id",
      },
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "هل المستخدم نشط",
    },
    last_login: {
      type: DataTypes.DATE,
      comment: "آخر تسجيل دخول",
    },
    failed_login_attempts: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: "محاولات تسجيل الدخول الفاشلة",
    },
    password_reset_token: {
      type: DataTypes.STRING(255),
      comment: "رمز إعادة تعيين كلمة المرور",
    },
    password_reset_expires: {
      type: DataTypes.DATE,
      comment: "انتهاء صلاحية رمز إعادة التعيين",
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
    tableName: "users",
    timestamps: false,
    // indexes: [
      // { fields: ["username"] },
      // { fields: ["email"] },
      // { fields: ["role"] },
      // { fields: ["is_active"] },
    // ], 
  }
);

User.belongsTo(Governorate, { foreignKey: "governorate_id" });

module.exports = User;


