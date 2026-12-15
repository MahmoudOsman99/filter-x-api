
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Technician = require("./technician.model");
const Client = require("./client.model");
const TechnicalVisit = require("./technicalVisit.model");
const Installment = require("./installment.model");
const User = require("./user.model");
const Filter = require("./filter.model");

const DailyAssignment = sequelize.define(
  "DailyAssignment",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    technician_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف الفني",
      references: {
        model: Technician,
        key: "id",
      },
      onDelete: "CASCADE",
    },
    assignment_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: "تاريخ المهمة",
    },
    assignment_time: {
      type: DataTypes.TIME,
      allowNull: true,
      comment: "وقت المهمة (إن وجد)",
    },
    assignment_type: {
      type: DataTypes.ENUM(
        "installment_collection",
        "technical_visit",
        "maintenance",
        "complaint"
      ),
      allowNull: false,
      comment: "نوع المهمة",
    },
    client_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف العميل",
      references: {
        model: Client,
        key: "id",
      },
      onDelete: "CASCADE",
    },
    filter_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف الفلتر",
      references: {
        model: Filter,
        key: "id",
      },
      onDelete: "CASCADE",
    },
    visit_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الزيارة (إن وجد)",
      references: {
        model: TechnicalVisit,
        key: "id",
      },
      onDelete: "SET NULL",
    },
    visit_detail_id: {
      type: DataTypes.INTEGER,
      comment: "معرف تفاصيل الزيارة (إن وجد)",
      references: {
        model: "visit_details",
        key: "id",
      },
      onDelete: "SET NULL",
    },
    installment_id: {
      type: DataTypes.INTEGER,
      comment: "معرف القسط (إن وجد)",
      references: {
        model: Installment,
        key: "id",
      },
      onDelete: "SET NULL",
    },
    priority: {
      type: DataTypes.ENUM("urgent", "high", "medium", "low"),
      defaultValue: "medium",
      comment: "الأولوية",
    },
    status: {
      type: DataTypes.ENUM(
        "pending",
        "in_progress",
        "completed",
        "postponed",
        "cancelled"
      ),
      defaultValue: "pending",
      comment: "الحالة",
    },
    expected_amount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "المبلغ المتوقع",
    },
    collected_amount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "المبلغ المحصل",
    },
    commission_amount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "مبلغ العمولة",
    },
    required_candles: {
      type: DataTypes.JSON,
      comment: "قائمة الشموع المطلوبة",
    },
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات المهمة",
    },
    completion_notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات الإنجاز",
    },
    needs_additional_items: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      comment: "هل احتاجت الزيارة إلى قطع أو شمع إضافي",
    },
    review_status: {
      type: DataTypes.ENUM("pending", "approved", "rejected"),
      allowNull: true,
      comment: "حالة مراجعة الموظف للزيارة المبدئية",
    },
    reviewed_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: User,
        key: "id",
      },
    },
    reviewed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    review_notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    started_at: {
      type: DataTypes.DATE,
      comment: "وقت البدء",
    },
    completed_at: {
      type: DataTypes.DATE,
      comment: "وقت الإنجاز",
    },
    created_by: {
      type: DataTypes.INTEGER,
      comment: "من أنشأ المهمة",
      references: {
        model: User,
        key: "id",
      },
      onDelete: "SET NULL",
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
    tableName: "daily_assignments",
    timestamps: false,
    indexes: [
      { fields: ["technician_id", "assignment_date"] },
      { fields: ["assignment_type"] },
      { fields: ["status"] },
      { fields: ["priority"] },
      { fields: ["client_id"] },
    ],
  }
);

DailyAssignment.belongsTo(Technician, { foreignKey: "technician_id" });
DailyAssignment.belongsTo(Client, { foreignKey: "client_id" });
DailyAssignment.belongsTo(Filter, { foreignKey: "filter_id" });
DailyAssignment.belongsTo(TechnicalVisit, { foreignKey: "visit_id" });
DailyAssignment.belongsTo(Installment, { foreignKey: "installment_id" });
DailyAssignment.belongsTo(User, { foreignKey: "created_by" });

module.exports = DailyAssignment;


