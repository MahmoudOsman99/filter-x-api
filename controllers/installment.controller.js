const {
  Installment,
  Client,
  Product,
  User,
  InstallmentPayment,
  Filter,
  TechnicalVisit,
  sequelize,
} = require("../models");
const factory = require("./handlerFactory");
const installmentService = require("../services/installment.service");

exports.getAllInstallments = factory.getAll(Installment, [
  {
    model: Client,
    as: "Client",
    attributes: ["id", "card_number", "name", "phone", "phone2", "address"],
  },
  {
    model: Filter,
    as: "Filter",
    attributes: [
      "id",
      "name",
      "stages_count",
      "is_ro",
      "warranty_in_months",
      "selling_price",
      "country_of_origin",
      "notes",
      "is_active",
    ],
  },
  {
    model: Product,
    as: "Product",
    attributes: [
      "id",
      "name",
      "category",
      "selling_price",
      "description",
      "country_of_origin",
      "is_active",
    ],
  },
  {
    model: InstallmentPayment,
    as: "InstallmentPayments",
  },
  {
    model: TechnicalVisit,
    as: "TechnicalVisit",
    attributes: ["id", "visit_date", "status"],
  },
  {
    model: User,
    as: "User",
    attributes: ["id", "full_name", "phone", "role", "is_active"],
  },
]);

exports.getOneInstallment = factory.getOne(Installment, [
  {
    model: Client,
    as: "Client",
    attributes: ["id", "card_number", "name", "phone", "phone2", "address"],
  },
  {
    model: InstallmentPayment,
    as: "InstallmentPayments",
  },
  {
    model: Filter,
    as: "Filter",
    attributes: [
      "id",
      "name",
      "stages_count",
      "is_ro",
      "warranty_in_months",
      "selling_price",
      "country_of_origin",
      "notes",
      "is_active",
    ],
  },
  {
    model: Product,
    as: "Product",
    attributes: [
      "id",
      "name",
      "category",
      "selling_price",
      "description",
      "country_of_origin",
      "is_active",
    ],
  },
  {
    model: User,
    as: "User",
    attributes: ["id", "full_name", "phone", "role", "is_active"],
  },
]);

exports.createInstallment = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const result = await installmentService.createInstallment(req.body, t);
    await t.commit();
    res.status(201).json(result);
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.log("Error in createInstallment controller:", error);
    next(error);
  }
};

exports.updateInstallment = factory.updateOne(Installment);
exports.deleteInstallment = factory.deleteOne(Installment);