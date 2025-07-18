
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Customer = require("./customer.model");
const Technician = require("./technician.model");
const TechnicalVisit = require("./technicalVisit.model");

const CustomerRequest = sequelize.define(
  "CustomerRequest",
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
      onDelete: "CASCADE",
    },
    request_type: {
      type: DataTypes.ENUM(
        "technical_visit",
        "maintenance",
        "complaint",
        "periodic_visit"
      ),
      allowNull: false,
      comment: "نوع الطلب",
    },
    priority: {
      type: DataTypes.ENUM("urgent", "high", "medium", "low"),
      defaultValue: "medium",
      comment: "الأولوية",
    },
    status: {
      type: DataTypes.ENUM(
        "pending",
        "approved",
        "rejected",
        "in_progress",
        "completed",
        "cancelled"
      ),
      defaultValue: "pending",
      comment: "حالة الطلب",
    },
    subject: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: "موضوع الطلب",
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: "وصف المشكلة أو الطلب",
    },
    preferred_date: {
      type: DataTypes.DATEONLY,
      comment: "التاريخ المفضل للزيارة",
    },
    preferred_time_from: {
      type: DataTypes.TIME,
      comment: "الوقت المفضل من",
    },
    preferred_time_to: {
      type: DataTypes.TIME,
      comment: "الوقت المفضل إلى",
    },
    assigned_technician_id: {
      type: DataTypes.INTEGER,
      comment: "الفني المكلف",
      references: {
        model: Technician,
        key: "id",
      },
      onDelete: "SET NULL",
    },
    assigned_date: {
      type: DataTypes.DATEONLY,
      comment: "تاريخ التكليف",
    },
    visit_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الزيارة المنشأة",
      references: {
        model: TechnicalVisit,
        key: "id",
      },
      onDelete: "SET NULL",
    },
    admin_notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات الإدارة",
    },
    customer_phone: {
      type: DataTypes.STRING(20),
      comment: "رقم هاتف العميل للتواصل",
    },
    is_emergency: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "هل هو طلب طارئ",
    },
    estimated_cost: {
      type: DataTypes.DECIMAL(10, 2),
      comment: "التكلفة المقدرة",
    },
    actual_cost: {
      type: DataTypes.DECIMAL(10, 2),
      comment: "التكلفة الفعلية",
    },
    completion_date: {
      type: DataTypes.DATE,
      comment: "تاريخ الإنجاز",
    },
    customer_satisfaction: {
      type: DataTypes.TINYINT,
      validate: {
        min: 1,
        max: 5,
      },
      comment: "رضا العميل (1-5)",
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
    tableName: "customer_requests",
    timestamps: false,
    indexes: [
      { fields: ["customer_id"] },
      { fields: ["request_type"] },
      { fields: ["status"] },
      { fields: ["priority"] },
      { fields: ["assigned_technician_id"] },
      { fields: ["preferred_date"] },
      { fields: ["is_emergency"] },
    ],
  }
);

CustomerRequest.belongsTo(Customer, { foreignKey: "customer_id" });
CustomerRequest.belongsTo(Technician, { foreignKey: "assigned_technician_id" });
CustomerRequest.belongsTo(TechnicalVisit, { foreignKey: "visit_id" });

module.exports = CustomerRequest;


