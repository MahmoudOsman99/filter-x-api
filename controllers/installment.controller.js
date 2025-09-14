const { Installment, Client, Product, User, InstallmentPayment } = require("../models");
const factory = require("./handlerFactory");

exports.getAllInstallments = factory.getAll(Installment, [
  {
    model: Client,
    attributes: ["id", "cardNumber", "name", "phone", "phone2", "address"],
  },
  {
    model: Product,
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
  },
  {
    model: User,
    attributes: ["id", "full_name", "phone", "role", "is_active"],
  },
]);

exports.getOneInstallment = factory.getOne(Installment, [
  {
    model: Client,
    attributes: ["id", "cardNumber", "name", "phone", "phone2", "address"],
  },
  {
    model: InstallmentPayment,
  },
  {
    model: Product,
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
    attributes: ["id", "full_name", "phone", "role", "is_active"],
  },
]);

exports.createInstallment = factory.createOne(Installment);

exports.updateInstallment = factory.updateOne(Installment);

exports.deleteInstallment = factory.deleteOne(Installment);
