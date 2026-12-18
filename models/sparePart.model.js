
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Supplier = require("./supplier.model");

const SparePart = sequelize.define(
  "SparePart",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: "اسم قطعة الغيار",
    },
    imageUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    category: {
      type: DataTypes.ENUM("high_pressure", "low_pressure", "four_way", "pump", "tank", "faucet", "adaptor", "fitting", "other"),
      allowNull: false,
      comment: "فئة قطعة الغيار",
    },
    country_of_origin: {
      type: DataTypes.ENUM('china', 'taiwan', 'india', "turky", "egypt", 'other'),
      comment: "بلد المنشأ",
    },
    specifications: {
      type: DataTypes.TEXT,
      comment: "المواصفات (مثل: 100 جالون، 75 جالون)",
    },
    description: {
      type: DataTypes.TEXT,
      comment: "المواصفات (مثل: 100 جالون، 75 جالون)",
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
      defaultValue: 0,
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
    warranty_months: {
      type: DataTypes.INTEGER,
      defaultValue: 6,
      comment: "فترة الضمان بالأشهر",
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "هل قطعة الغيار نشطة",
    },
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات",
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
    tableName: "spare_parts",
    timestamps: false,
    indexes: [
      { fields: ["name"] },
      { fields: ["category"] },
      { fields: ["country_of_origin"] },
      { fields: ["current_stock"] },
    ],
  }
);

SparePart.belongsTo(Supplier, { foreignKey: "supplier_id" });

module.exports = SparePart;


