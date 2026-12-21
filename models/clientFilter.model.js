const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const ClientFilter = sequelize.define(
  "ClientFilter",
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
        model: "clients",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    filter_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف الفلتر",
      references: {
        model: "filters",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    ownership_type: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: "purchased",
    },
    label: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    received_at: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    installation_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      comment: "تاريخ التركيب",
    },
    next_maintenance_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      comment: "تاريخ الصيانة القادمة",
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: "هل الفلتر نشط",
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "ملاحظات",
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
    tableName: "client_filters",
    timestamps: false,
    indexes: [
      { fields: ["client_id"], name: "client_filters_client_id_idx" },
      { fields: ["filter_id"], name: "client_filters_filter_id_idx" },
      { fields: ["next_maintenance_date"], name: "client_filters_next_maintenance_idx" },
    ],
  }
);

module.exports = ClientFilter;