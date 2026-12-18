const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Technician = require("./technician.model");
const TechnicalVisit = require("./technicalVisit.model");
const User = require("./user.model");

const Expense = sequelize.define(
  "Expense",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    category: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "other",
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    expense_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    technician_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Technician,
        key: "id",
      },
    },
    // technical_visit_id: {
    //   type: DataTypes.INTEGER,
    //   allowNull: true,
    //   references: {
    //     model: TechnicalVisit,
    //     key: "id",
    //   },
    // },
    receipt_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "pending",
    },
    approved_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: User,
        key: "id",
      },
    },
    approved_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    created_by: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: User,
        key: "id",
      },
    },
    updated_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: User,
        key: "id",
      },
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "expenses",
    timestamps: false,
    indexes: [
      { fields: ["expense_date"] },
      { fields: ["category"] },
      { fields: ["status"] },
      { fields: ["technician_id"] },
      // { fields: ["technical_visit_id"] },
      { fields: ["created_by"] },
    ],
  }
);

Expense.belongsTo(Technician, { foreignKey: "technician_id", as: "Technician" });
// Expense.belongsTo(TechnicalVisit, { foreignKey: "technical_visit_id", as: "TechnicalVisit" });
Expense.belongsTo(User, { foreignKey: "created_by", as: "CreatedBy" });
Expense.belongsTo(User, { foreignKey: "updated_by", as: "UpdatedBy" });
Expense.belongsTo(User, { foreignKey: "approved_by", as: "ApprovedBy" });

module.exports = Expense;
