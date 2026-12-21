
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Technician = require("./technician.model");
const TechnicalVisit = require("./technicalVisit.model");
const User = require("./user.model");
const InstallmentPayment = require("./installmentPayment.model");
const VisitDetail = require("./visitDetail.model");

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
    visit_details_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الزيارة",
      allowNull: true,
      references: {
        model: VisitDetail,
        key: "id",
      },
    },
    visit_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "معرف الزيارة الفنية",
      references: {
        model: TechnicalVisit,
        key: "id",
      },
    },
    installment_payment_id: {
      type: DataTypes.INTEGER,
      comment: "معرف زيارة تحصيل القسط",
      references: {
        model: InstallmentPayment,
        key: "id",
      },
    },
    commission_type: {
      type: DataTypes.ENUM("candle_change", 'spare_part_change', "installation", "installment_payment_collection", "visit_bonus", "special_bonus", "manual"),
      allowNull: false,
      comment: "نوع العمولة",
    },
    commission_amount: {
      type: DataTypes.DECIMAL(5, 2),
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
    paid_by: {
      type: DataTypes.INTEGER,
      comment: "تم الدفع بواسطة (معرف المستخدم)",
      references: {
        model: User,
        key: "id",
      },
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
TechnicianCommission.belongsTo(VisitDetail, { foreignKey: "visit_details_id" });
TechnicianCommission.belongsTo(InstallmentPayment, { foreignKey: "installment_payment_id" });
TechnicianCommission.belongsTo(User, { foreignKey: "created_by" });
TechnicianCommission.belongsTo(User, { foreignKey: "paid_by", as: "PaidByUser" });

module.exports = TechnicianCommission;