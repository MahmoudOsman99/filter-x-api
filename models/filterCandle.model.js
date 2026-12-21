const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const FilterCandle = sequelize.define(
  "FilterCandle",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    client_filter_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "client_filters",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    candle_type_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "candle_types",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    stage_number: {
      type: DataTypes.SMALLINT,
      allowNull: true,
    },
    installed_at: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    last_replaced_at: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    next_change_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    custom_replacement_months: {
      type: DataTypes.DECIMAL(4, 1),
      allowNull: true,
    },
    custom_replacement_days: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    interval_override_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    replacement_interval_source: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: "candle_default",
    },
    supply_source: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: "company_stock",
    },
    gift_delivery_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: "delivered",
    },
    last_visit_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "technical_visits",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    last_visit_detail_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "visit_details",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    replaced_by_type: {
      type: DataTypes.ENUM("technician", "client", "admin", "system"),
      allowNull: true,
    },
    replaced_by_user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "users",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    change_reason: {
      type: DataTypes.ENUM(
        "scheduled",
        "early",
        "overdue",
        "customer_self",
        "quality_issue",
        "other"
      ),
      allowNull: true,
    },
    is_early_replacement: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    is_early_replacement: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    replacement_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    status: {
      type: DataTypes.ENUM("active", "due_soon", "overdue", "replaced"),
      allowNull: false,
      defaultValue: "active",
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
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
    tableName: "filter_candles",
    timestamps: false,
    indexes: [
      { fields: ["client_filter_id"], name: "filter_candles_client_filter_id_idx" },
      { fields: ["candle_type_id"], name: "filter_candles_candle_type_id_idx" },
      { fields: ["next_change_date"], name: "filter_candles_next_change_date_idx" },
      { fields: ["status", "next_change_date"], name: "filter_candles_status_next_change_idx" },
      { fields: ["change_reason"], name: "filter_candles_change_reason_idx" },
      { fields: ["last_visit_detail_id"], name: "filter_candles_last_visit_detail_id_idx" },
    ],
  }
);

module.exports = FilterCandle;