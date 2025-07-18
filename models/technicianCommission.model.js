
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Technician = require("./technician.model");
const TechnicalVisit = require("./technicalVisit.model");
const User = require("./user.model");

const TechnicianCommission = sequelize.define(
  "TechnicianCommission",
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
    },
    visit_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الزيارة",
      references: {
        model: TechnicalVisit,
        key: "id",
      },
    },
    commission_type: {
      type: DataTypes.ENUM("candle_change", "visit_bonus", "special_bonus", "manual"),
      allowNull: false,
      comment: "نوع العمولة",
    },
    commission_amount: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: false,
      comment: "مبلغ العمولة",
    },
    commission_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: "تاريخ العمولة",
    },
    description: {
      type: DataTypes.TEXT,
      comment: "وصف العمولة",
    },
    is_paid: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "هل تم دفع العمولة",
    },
    paid_date: {
      type: DataTypes.DATEONLY,
      comment: "تاريخ الدفع",
    },
    paid_amount: {
      type: DataTypes.DECIMAL(8, 2),
      comment: "المبلغ المدفوع",
    },
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات",
    },
    created_by: {
      type: DataTypes.INTEGER,
      comment: "منشئ العمولة",
      references: {
        model: User,
        key: "id",
      },
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "technician_commissions",
    timestamps: false,
    indexes: [
      { fields: ["technician_id"] },
      { fields: ["commission_date"] },
      { fields: ["is_paid"] },
    ],
  }
);

TechnicianCommission.belongsTo(Technician, { foreignKey: "technician_id" });
TechnicianCommission.belongsTo(TechnicalVisit, { foreignKey: "visit_id" });
TechnicianCommission.belongsTo(User, { foreignKey: "created_by" });

module.exports = TechnicianCommission;


