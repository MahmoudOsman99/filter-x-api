
const { InstallmentPayment, Installment, User } = require("../models");
const factory = require("./handlerFactory");

exports.getAllInstallmentPayments = factory.getAll(InstallmentPayment, [{ model: Installment }, { model: User, as: 'ReceivedBy' }]);
exports.getInstallmentPayment = factory.getOne(InstallmentPayment, [{ model: Installment }, { model: User, as: 'ReceivedBy' }]);
exports.createInstallmentPayment = factory.createOne(InstallmentPayment);
exports.updateInstallmentPayment = factory.updateOne(InstallmentPayment);
exports.deleteInstallmentPayment = factory.deleteOne(InstallmentPayment);


