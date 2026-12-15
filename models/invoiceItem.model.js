
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Invoice = require("./invoice.model");

const InvoiceItem = sequelize.define(
  "InvoiceItem",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    invoice_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف الفاتورة",
      references: {
        model: Invoice,
        key: "id",
      },
      onDelete: "CASCADE",
    },
    item_type: {
      type: DataTypes.ENUM("candle", "spare_part", "service", "product"),
      allowNull: false,
      comment: "نوع العنصر",
    },
    item_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف العنصر",
    },
    item_name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: "اسم العنصر",
    },
    description: {
      type: DataTypes.TEXT,
      comment: "وصف العنصر",
    },
    quantity: {
      type: DataTypes.DECIMAL(8, 3),
      allowNull: false,
      comment: "الكمية",
    },
    unit_price: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: false,
      comment: "سعر الوحدة",
    },
    total_price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "إجمالي السعر",
    },
  },
  {
    tableName: "invoice_items",
    timestamps: false,
    indexes: [
      { fields: ["invoice_id"] },
    ],
  }
);

InvoiceItem.belongsTo(Invoice, { foreignKey: "invoice_id" });

module.exports = InvoiceItem;


