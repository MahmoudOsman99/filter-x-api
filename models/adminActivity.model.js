const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const User = require("./user.model");

const AdminActivity = sequelize.define(
  "AdminActivity",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    admin_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: User,
        key: "id",
      },
    },
    action_type: {
      type: DataTypes.ENUM(
        "login", "logout", "dashboard_access", "report_generated",
        "emergency_stop", "system_restart", "maintenance_mode_on",
        "maintenance_mode_off", "user_created", "user_updated",
        "user_deleted", "system_backup", "security_scan",
        "rate_limit_exceeded", "unauthorized_access", "session_timeout",
        "suspicious_user_agent", "malicious_request", "blocked_ip_access",
        "ip_blocked", "security_dashboard_access"
      ),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    ip_address: {
      type: DataTypes.STRING(45),
      allowNull: true,
    },
    user_agent: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    risk_level: {
      type: DataTypes.ENUM("low", "medium", "high", "critical"),
      defaultValue: "low",
    },
    additional_data: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "admin_activities",
    timestamps: false,
    indexes: [
      { fields: ["admin_id"] },
      { fields: ["action_type"] },
      { fields: ["created_at"] },
      { fields: ["risk_level"] },
    ],
  }
);

AdminActivity.belongsTo(User, { foreignKey: "admin_id" });

module.exports = AdminActivity;