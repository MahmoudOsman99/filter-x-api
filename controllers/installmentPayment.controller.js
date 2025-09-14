const { InstallmentPayment, Installment, User, Technician } = require("../models");
const pasymentServices = require("../services/payment.service");
const factory = require("./handlerFactory");

exports.getAllInstallmentPayments = factory.getAll(InstallmentPayment, [
  { model: Installment },
  { model: Technician, attributes: ['id', 'name', 'phone'] },
  { model: User, attributes: ['id', 'full_name', 'phone', 'role'] },
]);
exports.getInstallmentPayment = factory.getOne(InstallmentPayment, [
  { model: Installment },
  { model: Technician, attributes: ['id', 'name', 'phone'] },
  { model: User, attributes: ['id', 'full_name', 'phone', 'role'] },
]);
exports.createInstallmentPayment = pasymentServices.recordInstallmentPayment;
// exports.createInstallmentPayment = factory.createOne(InstallmentPayment);
exports.updateInstallmentPayment = factory.updateOne(InstallmentPayment);
exports.deleteInstallmentPayment = factory.deleteOne(InstallmentPayment);
