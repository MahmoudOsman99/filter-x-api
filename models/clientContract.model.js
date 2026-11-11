
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database").default;
const Client = require('./client.model');
const Product = require('./product.model');
const Filter = require("./filter.model");

const ClientContractDetails = sequelize.define(
  "ClientContractDetails",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    client_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "This for client id",
      references: {
        model: Client,
        key: "id",
      },
    },
    product_id: {
      type: DataTypes.INTEGER,
      comment: "This for every product that client is contracted for",
      references: {
        model: Product,
        key: "id",
      },
    },
    filter_id: {
      type: DataTypes.INTEGER,
      comment: "This for every filter that client is registered for technical visit",
      references: {
        model: Filter,
        key: "id",
      },
    },
    is_internal: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "هل العميل داخلي",
    },
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات",
    },
    registration_date: {
      type: DataTypes.DATEONLY,
      defaultValue: DataTypes.NOW,
      comment: "تاريخ التسجيل",
    },
    last_visit_date: {
      type: DataTypes.DATEONLY,
      comment: "تاريخ آخر زيارة",
    },
    next_maintenance_date: {
      type: DataTypes.DATEONLY,
      comment: "تاريخ الصيانة القادمة",
    },
    total_purchases: {
      type: DataTypes.DECIMAL(6, 2),
      defaultValue: 0,
      comment: "إجمالي المشتريات",
    },
    client_type: {
      type: DataTypes.ENUM("individual", "company"),
      defaultValue: "individual",
      comment: "نوع العميل",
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
    created_by: {
      type: DataTypes.INTEGER,
      comment: "ID of the user who created this record",
    },
    updated_by: {
      type: DataTypes.INTEGER,
      comment: "ID of the user who last updated this record",
    },
  },
  {
    tableName: "client_contract_details",
    timestamps: false,
    indexes: [
      { fields: ["client_id"] },
      { fields: ["filter_id"] },
      { fields: ["product_id"] },
    ],
  }
);

ClientContractDetails.belongsTo(Client, { foreignKey: "client_id" });
ClientContractDetails.belongsTo(Product, { foreignKey: "product_id" });
// ClientContractDetails.hasMany(Product, { foreignKey: "product_id" });
ClientContractDetails.belongsTo(Filter, { foreignKey: "filter_id" });
// ClientContractDetails.hasMany(Filter, { foreignKey: "filter_id" });

ClientContractDetails.sync(); // تأكد من إنشاء الجدول في قاعدة البيانات

module.exports = ClientContractDetails;

