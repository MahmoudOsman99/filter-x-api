const { InstallmentPayment, Installment, User, Technician } = require("../models");
const pasymentServices = require("../services/payment.service");
const factory = require("./handlerFactory");

exports.getAllInstallmentPayments = factory.getAll(InstallmentPayment, [
  { model: Installment },
  { model: Technician, attributes: ['id', 'name', 'is_active'] },
  { model: User, attributes: ['id', 'full_name', 'role', 'is_active'] },
]);
exports.getInstallmentPayment = factory.getOne(InstallmentPayment, [
  { model: Installment },
  { model: Technician, attributes: ['id', 'name', 'is_active'] },
  { model: User, attributes: ['id', 'full_name', 'role', 'is_active'] },
]);

// Create a new installment payment through the service to handle the business logic
exports.createInstallmentPayment = pasymentServices.recordInstallmentPayment;
// exports.createInstallmentPayment = factory.createOne(InstallmentPayment);
exports.updateInstallmentPayment = factory.updateOne(InstallmentPayment);
exports.deleteInstallmentPayment = factory.deleteOne(InstallmentPayment);
