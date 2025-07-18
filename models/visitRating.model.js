
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const TechnicalVisit = require("./technicalVisit.model");
const Customer = require("./customer.model");
const Technician = require("./technician.model");

const VisitRating = sequelize.define(
  "VisitRating",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    visit_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف الزيارة",
      references: {
        model: TechnicalVisit,
        key: "id",
      },
      onDelete: "CASCADE",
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
    overall_rating: {
      type: DataTypes.TINYINT,
      allowNull: false,
      validate: {
        min: 1,
        max: 5,
      },
      comment: "التقييم العام (1-5)",
    },
    punctuality_rating: {
      type: DataTypes.TINYINT,
      validate: {
        min: 1,
        max: 5,
      },
      comment: "تقييم الالتزام بالمواعيد",
    },
    professionalism_rating: {
      type: DataTypes.TINYINT,
      validate: {
        min: 1,
        max: 5,
      },
      comment: "تقييم الاحترافية",
    },
    work_quality_rating: {
      type: DataTypes.TINYINT,
      validate: {
        min: 1,
        max: 5,
      },
      comment: "تقييم جودة العمل",
    },
    communication_rating: {
      type: DataTypes.TINYINT,
      validate: {
        min: 1,
        max: 5,
      },
      comment: "تقييم التواصل",
    },
    customer_comments: {
      type: DataTypes.TEXT,
      comment: "تعليقات العميل",
    },
    would_recommend: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "هل يوصي بالفني",
    },
    rating_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      comment: "تاريخ التقييم",
    },
    is_anonymous: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "هل التقييم مجهول",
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
    tableName: "visit_ratings",
    timestamps: false,
    indexes: [
      { fields: ["technician_id", "overall_rating"] },
      { fields: ["customer_id"] },
      { fields: ["rating_date"] },
    ],
    uniqueKeys: {
      unique_visit_rating: {
        fields: ["visit_id"],
      },
    },
  }
);

VisitRating.belongsTo(TechnicalVisit, { foreignKey: "visit_id" });
VisitRating.belongsTo(Customer, { foreignKey: "customer_id" });
VisitRating.belongsTo(Technician, { foreignKey: "technician_id" });

module.exports = VisitRating;


