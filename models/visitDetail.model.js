
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const TechnicalVisit = require("./technicalVisit.model");
const CandleType = require("./candleType.model");
const SparePart = require("./sparePart.model");
const Product = require("./product.model");

const VisitDetail = sequelize.define(
  "VisitDetail",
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
    item_type: {
      type: DataTypes.ENUM("candle", "spare_part", "service", "payment"),
      allowNull: false,
      comment: "نوع العنصر",
    },
    item_id: {
      type: DataTypes.INTEGER,
      comment: "معرف العنصر (شمعة أو قطعة غيار أو قسط)",
    },
    candle_type_id: {
      type: DataTypes.INTEGER,
      comment: "معرف نوع الشمعة",
      references: {
        model: CandleType,
        key: "id",
      },
    },
    spare_part_id: {
      type: DataTypes.INTEGER,
      comment: "معرف قطعة الغيار",
      references: {
        model: SparePart,
        key: "id",
      },
    },
    product_id: {
      type: DataTypes.INTEGER,
      comment: "معرف المنتج",
      references: {
        model: Product,
        key: "id",
      },
    },
    item_name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: "اسم العنصر",
    },
    quantity: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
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
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات",
    },
    is_replaced: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "هل تم تغيير الشمعة/القطعة؟",
    },
  },
  {
    tableName: "visit_details",
    timestamps: false,
    indexes: [
      { fields: ["visit_id"] },
      { fields: ["item_type"] },
    ],
  }
);

VisitDetail.belongsTo(TechnicalVisit, { foreignKey: "visit_id" });

module.exports = VisitDetail;


