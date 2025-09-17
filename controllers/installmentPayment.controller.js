const { InstallmentPayment, Installment, User, Technician } = require("../models");
const pasymentServices = require("../services/payment.service");
const factory = require("./handlerFactory");

exports.getAllInstallmentPayments = factory.getAll(InstallmentPayment, [
  { model: Installment },
  { model: Technician, attributes: ['id', 'name', 'phone', 'is_active'] },
  { model: User, attributes: ['id', 'full_name', 'phone', 'role', 'is_active'] },
]);
exports.getInstallmentPayment = factory.getOne(InstallmentPayment, [
  { model: Installment },
  { model: Technician, attributes: ['id', 'name', 'phone', 'is_active'] },
  { model: User, attributes: ['id', 'full_name', 'phone', 'role', 'is_active'] },
]);
exports.createInstallmentPayment = pasymentServices.recordInstallmentPayment;
// exports.createInstallmentPayment = factory.createOne(InstallmentPayment);
exports.updateInstallmentPayment = factory.updateOne(InstallmentPayment);
exports.deleteInstallmentPayment = factory.deleteOne(InstallmentPayment);
