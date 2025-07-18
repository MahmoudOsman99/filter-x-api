
const { Invoice, Customer, TechnicalVisit, User } = require("../models");
const factory = require("./handlerFactory");

exports.getAllInvoices = factory.getAll(Invoice, [{ model: Customer }, { model: TechnicalVisit }, { model: User, as: 'CreatedBy' }]);
exports.getInvoice = factory.getOne(Invoice, [{ model: Customer }, { model: TechnicalVisit }, { model: User, as: 'CreatedBy' }]);
exports.createInvoice = factory.createOne(Invoice);
exports.updateInvoice = factory.updateOne(Invoice);
exports.deleteInvoice = factory.deleteOne(Invoice);


