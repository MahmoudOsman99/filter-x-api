const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Technician = require("./technician.model");

const TechnicianDailySummary = sequelize.define(
  "TechnicianDailySummary",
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
    summary_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: "تاريخ الملخص",
    },
    total_assignments: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: "إجمالي المهام",
    },
    completed_assignments: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: "المهام المكتملة",
    },
    postponed_assignments: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: "المهام المؤجلة",
    },
    cancelled_assignments: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: "المهام الملغية",
    },
    total_collected: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0,
      comment: "إجمالي المبلغ المحصل",
    },
    total_commission: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0,
      comment: "إجمالي العمولات",
    },
    installment_collections: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: "عدد تحصيلات الأقساط",
    },
    technical_visits: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: "عدد الزيارات الفنية",
    },
    average_rating: {
      type: DataTypes.DECIMAL(3, 2),
      comment: "متوسط التقييم",
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "technician_daily_summaries",
    timestamps: false,
    indexes: [
      { fields: ["summary_date"] },
      { fields: ["technician_id"] },
    ],
    uniqueKeys: {
      unique_technician_date: {
        fields: ["technician_id", "summary_date"],
      },
    },
  }
);

TechnicianDailySummary.belongsTo(Technician, { foreignKey: "technician_id" });

module.exports = TechnicianDailySummary;