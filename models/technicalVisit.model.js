
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Client = require("./client.model");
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
    client_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف العميل",
      references: {
        model: Client,
        key: "id",
      },
    },
    filter_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الفلتر",
      allowNull: false,
      references: {
        model: Filter,
        key: "id",
      },
    },
    client_filter_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الفلتر الخاص بالعميل",
      references: {
        model: "client_filters",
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
    tds: {
      type: DataTypes.INTEGER,
      comment: "نسبة الأملاح بعد الصيانة",
    },
    ph: {
      type: DataTypes.DECIMAL(2, 1),
      comment: "نسبة الحموضة بعد الصيانة",
      min: 5.0,
      max: 15.0,
    },
    total_cost: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "إجمالي التكلفة",
    },
    total_cost_for_changed_items: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "إجمالي تكلفة قطع الغيار الشمع التي تم تغييرهم",
    },
    labor_cost: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "تكلفة المصنعية او الخدمة",
    },
    other_cost: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "تكاليف أخرى",
    },
     discount_amount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "Discount on the total cost",
    },
    remaining_after_discount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "المبلغ المتبقي بعد الخصم",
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
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات الزيارة",
    },
    client_feedback: {
      type: DataTypes.TEXT,
      comment: "تقييم العميل",
    },
    client_rating: {
      type: DataTypes.TINYINT,
      comment: "تقييم العميل من 1-5",
    },
    status: {
      type: DataTypes.ENUM(
        "scheduled",
        "on_the_way",
        "in_progress",
        "completed",
        "pending_review",
        "needs_revision",
        "rescheduled",
        "cancelled",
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
    reviewer_notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات المراجع",
    },
    reviewed_by: {
      type: DataTypes.INTEGER,
      comment: "معرف الموظف الذي راجع الزيارة",
      references: {
        model: User,
        key: "id",
      },
    },
    reviewed_at: {
      type: DataTypes.DATE,
      comment: "تاريخ مراجعة الزيارة",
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
      { fields: ["client_id"] },
      { fields: ["technician_id"] },
      { fields: ["visit_date"] },
      { fields: ["status"] },
    ],
  }
);

TechnicalVisit.belongsTo(Client, { foreignKey: "client_id" });
TechnicalVisit.belongsTo(Filter, { foreignKey: "filter_id" });
TechnicalVisit.belongsTo(Technician, { foreignKey: "technician_id" });
TechnicalVisit.belongsTo(User, { foreignKey: "responsible_employee_id", as: "ResponsibleEmployee" });
TechnicalVisit.belongsTo(User, { foreignKey: "created_by", as: "CreatedBy" });
TechnicalVisit.belongsTo(User, { foreignKey: "reviewed_by", as: "ReviewedBy" });

module.exports = TechnicalVisit;


