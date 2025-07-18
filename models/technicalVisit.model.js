
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Customer = require("./customer.model");
const Filter = require("./filter.model");
const Technician = require("./technician.model");
const User = require("./user.model");

const TechnicalVisit = sequelize.define(
  "TechnicalVisit",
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
    filter_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الفلتر",
      references: {
        model: Filter,
        key: "id",
      },
    },
    technician_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الفني المسند إليه الزيارة",
      references: {
        model: Technician,
        key: "id",
      },
    },
    responsible_employee_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الموظف المسؤول عن إنشاء الزيارة",
      references: {
        model: User,
        key: "id",
      },
    },
    visit_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: "تاريخ الزيارة المجدولة",
    },
    scheduled_time: {
      type: DataTypes.TIME,
      comment: "الوقت المجدول للزيارة",
    },
    visit_type: {
      type: DataTypes.ENUM(
        "maintenance",
        "repair",
        "installation",
        "inspection",
        "installment_collection"
      ),
      defaultValue: "maintenance",
      comment: "نوع الزيارة",
    },
    tds_before: {
      type: DataTypes.DECIMAL(6, 2),
      comment: "نسبة الأملاح قبل الصيانة",
    },
    tds_after: {
      type: DataTypes.DECIMAL(6, 2),
      comment: "نسبة الأملاح بعد الصيانة",
    },
    ph_before: {
      type: DataTypes.DECIMAL(4, 2),
      comment: "نسبة الحموضة قبل الصيانة",
    },
    ph_after: {
      type: DataTypes.DECIMAL(4, 2),
      comment: "نسبة الحموضة بعد الصيانة",
    },
    total_cost: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "إجمالي التكلفة",
    },
    amount_paid: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "المبلغ المدفوع",
    },
    remaining_amount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "المبلغ المتبقي",
    },
    visit_notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات الزيارة",
    },
    customer_feedback: {
      type: DataTypes.TEXT,
      comment: "تقييم العميل",
    },
    customer_rating: {
      type: DataTypes.TINYINT,
      comment: "تقييم العميل من 1-5",
    },
    status: {
      type: DataTypes.ENUM(
        "scheduled",
        "in_progress",
        "completed",
        "cancelled",
        "rescheduled"
      ),
      defaultValue: "scheduled",
      comment: "حالة الزيارة",
    },
    created_by: {
      type: DataTypes.INTEGER,
      comment: "منشئ الزيارة",
      references: {
        model: User,
        key: "id",
      },
    },
    completed_at: {
      type: DataTypes.DATE,
      comment: "وقت إتمام الزيارة",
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
    tableName: "technical_visits",
    timestamps: false,
    indexes: [
      { fields: ["customer_id"] },
      { fields: ["technician_id"] },
      { fields: ["visit_date"] },
      { fields: ["status"] },
    ],
  }
);

TechnicalVisit.belongsTo(Customer, { foreignKey: "customer_id" });
TechnicalVisit.belongsTo(Filter, { foreignKey: "filter_id" });
TechnicalVisit.belongsTo(Technician, { foreignKey: "technician_id" });
TechnicalVisit.belongsTo(User, { foreignKey: "responsible_employee_id", as: "ResponsibleEmployee" });
TechnicalVisit.belongsTo(User, { foreignKey: "created_by", as: "CreatedBy" });

module.exports = TechnicalVisit;


