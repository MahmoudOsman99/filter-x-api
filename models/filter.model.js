const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Supplier = require("./supplier.model");
const Clients = require("./client.model");

const Filter = sequelize.define(
  "Filter",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    // client_id: {
    //   type: DataTypes.INTEGER,
    //   allowNull: false,
    //   comment: "معرف العميل",
    //   references: {
    //     model: Clients,
    //     key: "id",
    //   },
    // },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: "اسم الفلتر",
    },
    stages_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "عدد المراحل (5 أو 7)",
    },
    is_ro: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      comment: "هل هو RO (7 مراحل) أم لا (5 مراحل)",
    },
    warranty_in_months: {
      type: DataTypes.INTEGER,
      defaultValue: 12,
      comment: "فترة الضمان بالأشهر",
    },
    installation_date: {
      type: DataTypes.DATEONLY,
      comment: "تاريخ التركيب",
    },
    purchase_price: {
      type: DataTypes.DECIMAL(10, 2),
      comment: "سعر الشراء",
    },
    selling_price: {
      type: DataTypes.DECIMAL(10, 2),
      comment: "سعر البيع",
    },
    supplier_id: {
      type: DataTypes.INTEGER,
      comment: "المورد",
      references: {
        model: Supplier,
        key: "id",
      },
    },
    serial_number: {
      type: DataTypes.STRING(100),
      comment: "الرقم التسلسلي",
    },
    model: {
      type: DataTypes.STRING(100),
      comment: "الموديل",
    },

    country_of_origin: {
      type: DataTypes.STRING(100),
      comment: "بلد المنشأ",
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "هل الفلتر نشط",
    },
    description: {
      type: DataTypes.TEXT,
      comment: "وصف الفلتر",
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
    tableName: "filters",
    timestamps: false,
    indexes: [
      { fields: ["name"] },
      { fields: ["stages_count"] },
      { fields: ["is_ro"] },
      { fields: ["installation_date"] },
      { fields: ["supplier_id"] },
    ],
  }
);

Filter.belongsTo(Supplier, { foreignKey: "supplier_id" });
// Filter.belongsTo(Clients, { foreignKey: "client_id" });

module.exports = Filter;


