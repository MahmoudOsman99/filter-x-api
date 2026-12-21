const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Notification = sequelize.define(
  "Notification",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "id",
      },
    },
    type: {
      type: DataTypes.ENUM(
        "system_alert", "pending_action", "security_alert",
        "new_assignment", "visit_reminder", "commission_update",
        "payment_overdue", "payment_reminder", "visit_confirmation",
        "promotion", "system_maintenance", "user_message"
      ),
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    priority: {
      type: DataTypes.ENUM("low", "medium", "high", "critical"),
      defaultValue: "medium",
    },
    category: {
      type: DataTypes.ENUM(
        "system", "business", "security", "assignment",
        "visit", "payment", "promotion", "maintenance"
      ),
      allowNull: false,
    },
    is_read: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    action_type: {
      type: DataTypes.ENUM("navigate", "call", "email", "none"),
      defaultValue: "none",
    },
    action_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    icon: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Additional data for mobile app integration",
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "Auto-delete after this date",
    },
    sent_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "When push notification was sent",
    },
    related_entity_type: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: "e.g., assignment, visit, payment",
    },
    related_entity_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "ID of related entity",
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
    tableName: "notifications",
    timestamps: false,
    indexes: [
      { fields: ["user_id"] },
      { fields: ["type"] },
      { fields: ["priority"] },
      { fields: ["is_read"] },
      { fields: ["created_at"] },
      { fields: ["expires_at"] },
      { fields: ["related_entity_type", "related_entity_id"] },
      { fields: ["user_id", "is_read", "created_at"], name: "user_unread_notifications" },
    ],
  }
);

module.exports = Notification;