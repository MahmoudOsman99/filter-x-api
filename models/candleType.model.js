
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Supplier = require("./supplier.model");

const CandleType = sequelize.define(
  "CandleType",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: "اسم الشمعة",
    },
     imageUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "رابط الصورة",
    },
    position: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "موضع الشمعة (1-7)",
    },
    origin_country: {
      type: DataTypes.ENUM(
        "egypt",
        "china",
        "europ",
        "taiwan",
        "turky",
        "thailand"
      ),
      allowNull: false,
      comment: "بلد المنشأ",
    },
    replacement_months: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "فترة التغيير بالأشهر",
    },
   
    is_for_ro_only: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "خاصة بـ RO فقط",
    },
    tds_threshold: {
      type: DataTypes.INTEGER,
      comment: "حد الأملاح للتغيير (للممبرين)",
    },
    purchase_price: {
      type: DataTypes.DECIMAL(8, 2),
      comment: "سعر الشراء",
    },
    selling_price: {
      type: DataTypes.DECIMAL(8, 2),
      comment: "سعر البيع",
    },
    current_stock: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      comment: "المخزون الحالي",
    },
    minimum_stock: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      comment: "الحد الأدنى للمخزون",
    },
    supplier_id: {
      type: DataTypes.INTEGER,
      comment: "المورد",
      references: {
        model: Supplier,
        key: "id",
      },
    },
    // supplier_product_code: {
    //   type: DataTypes.STRING(100),
    //   comment: "كود المنتج عند المورد",
    // },
    description: {
      type: DataTypes.TEXT,
      comment: "وصف الشمعة",
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "هل النوع نشط",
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
    tableName: "candle_types",
    timestamps: false,
    indexes: [
      { fields: ["name"] },
      { fields: ["position"] },
      { fields: ["origin_country"] },
      { fields: ["is_for_ro_only"] },
    ],
  }
);

CandleType.belongsTo(Supplier, { foreignKey: "supplier_id" });

module.exports = CandleType;


