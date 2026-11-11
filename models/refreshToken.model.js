const { DataTypes } = require("sequelize");
const sequelize = require("../config/database").default;
const User = require("./user.model");

const RefreshToken = sequelize.define(
  "RefreshToken",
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
        model: User,
        key: "id",
      },
      comment: "معرف المستخدم",
    },
    token: {
      type: DataTypes.STRING(512),
      allowNull: false,
    //   unique: true,
      comment: "رمز التحديث المشفر",
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: "تاريخ انتهاء الصلاحية",
    },
    is_revoked: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "هل تم إلغاء الرمز",
    },
    device_info: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: "معلومات الجهاز للتتبع",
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
    tableName: "refresh_tokens",
    timestamps: false,
    indexes: [
      { fields: ["user_id"] },
      { fields: ["token"] },
      { fields: ["expires_at"] },
      { fields: ["is_revoked"] },
    ],
  }
);

// Instance methods
RefreshToken.prototype.isExpired = function() {
  return this.expires_at < new Date();
};

RefreshToken.prototype.isValid = function() {
  return !this.is_revoked && !this.isExpired();
};

// Static methods
RefreshToken.cleanupExpired = async function() {
  return await RefreshToken.destroy({
    where: {
      expires_at: {
        [sequelize.Sequelize.Op.lt]: new Date()
      }
    }
  });
};

RefreshToken.revokeAllForUser = async function(userId) {
  return await RefreshToken.update(
    { is_revoked: true },
    { where: { user_id: userId } }
  );
};

// Associations
RefreshToken.belongsTo(User, { foreignKey: "user_id" });

module.exports = RefreshToken;