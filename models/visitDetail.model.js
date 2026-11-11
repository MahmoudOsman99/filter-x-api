
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database").default;
const TechnicalVisit = require("./technicalVisit.model");
const CandleType = require("./candleType.model");
const SparePart = require("./sparePart.model");
const Product = require("./product.model");
const Client = require("./client.model");
const Filter = require("./filter.model");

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
     client_id: {
      type: DataTypes.INTEGER,
      comment: "معرف العميل",
      allowNull: false,
      references: {
        model: Client,
        key: "id",
      },
    },
     filter_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الفلتر",
      references: {
        model: Filter,
        key: "id",
      },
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
    last_changed_date: {
      type: DataTypes.DATE,
    },
    next_replace_date: {
      type: DataTypes.DATE,
    },
    quantity: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      comment: "الكمية",
    },
    unit_price: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      comment: "سعر الوحدة",
    },
    total_price: {
      type: DataTypes.DECIMAL(6, 2),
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
    tableName: "visit_details",
    timestamps: false,
    indexes: [
      { fields: ["visit_id"] },
      // { fields: ["candle_type_id"] },
      // { fields: ["spare_part_id"] },
      // { fields: ["product_id"] },
      // { fields: ["item_type"] },
    ],
  }
);

VisitDetail.belongsTo(TechnicalVisit, { foreignKey: "visit_id" });
VisitDetail.belongsTo(CandleType, { foreignKey: "candle_type_id",});
VisitDetail.belongsTo(SparePart, { foreignKey: "spare_part_id" });
// VisitDetail.belongsTo(Product, { foreignKey: "product_id" });

VisitDetail.belongsTo(Filter, { foreignKey: "filter_id" });
VisitDetail.belongsTo(Client, { foreignKey: "client_id" });
// console.log("TechnicalVisit type:", typeof TechnicalVisit, TechnicalVisit.name, TechnicalVisit.prototype instanceof require("sequelize").Model);
// كرر هذا لكل نموذج مستورد

module.exports = VisitDetail;


