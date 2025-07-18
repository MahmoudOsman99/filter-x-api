
const { Installment, Customer, Product, User } = require("../models");
const factory = require("./handlerFactory");

exports.getAllInstallments = factory.getAll(Installment, [{ model: Customer }, { model: Product }, { model: User, as: 'CreatedBy' }]);
exports.getInstallment = factory.getOne(Installment, [{ model: Customer }, { model: Product }, { model: User, as: 'CreatedBy' }]);
exports.createInstallment = factory.createOne(Installment);
exports.updateInstallment = factory.updateOne(Installment);
exports.deleteInstallment = factory.deleteOne(Installment);


