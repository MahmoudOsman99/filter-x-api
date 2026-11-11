
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database").default;
const Supplier = require("./supplier.model");

const Product = sequelize.define(
  "Product",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: "اسم المنتج",
    },
    category: {
      type: DataTypes.ENUM(
        "filter",
        "candle",
        "dispenser",
        "spare_part",
        "accessory",
        "chemical"
      ),
      allowNull: false,
      comment: "فئة المنتج",
    },
    sku: {
      type: DataTypes.STRING(100),
      // unique: true,
      comment: "كود المنتج الداخلي",
    },
    barcode: {
      type: DataTypes.STRING(100),
      comment: "الباركود",
    },
    supplier_id: {
      type: DataTypes.INTEGER,
      comment: "المورد",
      references: {
        model: Supplier,
        key: "id",
      },
    },
    supplier_product_code: {
      type: DataTypes.STRING(100),
      comment: "كود المنتج عند المورد",
    },
    purchase_price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "سعر الشراء",
    },
    selling_price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "سعر البيع",
    },
    current_stock: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: "المخزون الحالي",
    },
    minimum_stock: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      comment: "الحد الأدنى للمخزون",
    },
    maximum_stock: {
      type: DataTypes.INTEGER,
      defaultValue: 100,
      comment: "الحد الأقصى للمخزون",
    },
    unit: {
      type: DataTypes.STRING(50),
      defaultValue: "قطعة",
      comment: "وحدة القياس",
    },
    weight: {
      type: DataTypes.DECIMAL(8, 3),
      comment: "الوزن بالكيلو",
    },
    dimensions: {
      type: DataTypes.STRING(100),
      comment: "الأبعاد",
    },
    description: {
      type: DataTypes.TEXT,
      comment: "وصف المنتج",
    },
    specifications: {
      type: DataTypes.TEXT,
      comment: "المواصفات التقنية",
    },
    warranty_months: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: "فترة الضمان بالأشهر",
    },
    country_of_origin: {
      type: DataTypes.STRING(100),
      comment: "بلد المنشأ",
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "هل المنتج نشط",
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
    tableName: "products",
    timestamps: false,
    indexes: [
      { fields: ["name"] },
      { fields: ["category"] },
      { fields: ["sku"] },
      { fields: ["supplier_id"] },
      { fields: ["current_stock"] },
    ],
  }
);

Product.belongsTo(Supplier, { foreignKey: "supplier_id" });

module.exports = Product;


