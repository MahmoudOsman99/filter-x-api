
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const Client = require("./client.model");
const Filter = require("./filter.model");
const Product = require("./product.model");
const User = require("./user.model");
const TechnicalVisit = require("./technicalVisit.model");
const SparePart = require("./sparePart.model");

const Installment = sequelize.define(
  "Installment",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    client_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "معرف العميل",
      references: {
        model: Client,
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
    filter_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الفلتر",
      references: {
        model: Filter,
        key: "id",
      },
    },
    spare_part_id: {
      type: DataTypes.INTEGER,
      comment: "معرف قطعة الغيار المقسط",
      references: {
        model: SparePart,
        key: "id",
      },
    },
    technical_visit_id: {
      type: DataTypes.INTEGER,
      comment: "معرف الزيارة الفنية المرتبطة بالقسط",
      references: {
        model: TechnicalVisit,
        key: "id",
      },
    },
    installment_type: {
      type: DataTypes.ENUM(
        "filter",
        "product",
        "spare_part",
        "maintenance_remaining"
      ),
      defaultValue: "filter",
      comment: "نوع القسط / او نوع المنتج المقسط",
    },
    selling_price: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: true,
      comment: "المبلغ الاصلي",
    },
    total_amount: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      comment: "المبلغ الإجمالي",
    },
    down_payment: {
      type: DataTypes.DECIMAL(6, 2),
      defaultValue: 0,
      comment: "المقدم",
    },
    financed_amount: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      comment: "المبلغ المقسط",
    },
    interest_rate: {
      type: DataTypes.DECIMAL(6, 2),
      defaultValue: 0,
      comment: "معدل الفائدة %",
    },
    total_interest: {
      type: DataTypes.DECIMAL(6, 2),
      defaultValue: 0,
      comment: "إجمالي الفائدة",
    },
    monthly_payment: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      comment: "القسط الشهري",
    },
    installment_months: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: "عدد الأقساط",
    },
    remaining_amount: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      comment: "المبلغ المتبقي",
    },
    paid_amount: {
      type: DataTypes.DECIMAL(6, 2),
      defaultValue: 0,
      comment: "المبلغ المدفوع",
    },
    start_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: "تاريخ بداية الأقساط",
    },
    end_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: "تاريخ انتهاء الأقساط",
    },
    status: {
      type: DataTypes.ENUM("active", "completed", "cancelled", "overdue"),
      defaultValue: "active",
      comment: "حالة القسط",
    },
    is_insured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "هل القسط مؤمن عليه",
    },
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات",
    },
    created_by: {
      type: DataTypes.INTEGER,
      comment: "منشئ القسط",
      references: {
        model: User,
        key: "id",
      },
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
    tableName: "installments",
    timestamps: false,
    indexes: [
      { fields: ["client_id"] },
      { fields: ["status"] },
      { fields: ["is_insured"] },
      { fields: ["start_date"] },
      { fields: ["end_date"] },
    ],
  }
);

Installment.belongsTo(Client, { foreignKey: "client_id" });
Installment.belongsTo(Product, { foreignKey: "product_id" });
Installment.belongsTo(Filter, { foreignKey: "filter_id" });
Installment.belongsTo(SparePart, { foreignKey: "spare_part_id" });
Installment.belongsTo(User, { foreignKey: "created_by" });
Installment.belongsTo(TechnicalVisit, { foreignKey: "technical_visit_id" });

module.exports = Installment;


