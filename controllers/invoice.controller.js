
const { Invoice, Client, TechnicalVisit, User } = require("../models");
const factory = require("./handlerFactory");

exports.getAllInvoices = factory.getAll(Invoice, [{ model: Client }, { model: TechnicalVisit }, { model: User, as: 'CreatedBy' }]);
exports.getInvoice = factory.getOne(Invoice, [{ model: Client }, { model: TechnicalVisit }, { model: User, as: 'CreatedBy' }]);
exports.createInvoice = factory.createOne(Invoice);
exports.updateInvoice = factory.updateOne(Invoice);
exports.deleteInvoice = factory.deleteOne(Invoice);


