
const { InvoiceItem, Invoice } = require("../models");
const factory = require("./handlerFactory");

exports.getAllInvoiceItems = factory.getAll(InvoiceItem, [{ model: Invoice }]);
exports.getInvoiceItem = factory.getOne(InvoiceItem, [{ model: Invoice }]);
exports.createInvoiceItem = factory.createOne(InvoiceItem);
exports.updateInvoiceItem = factory.updateOne(InvoiceItem);
exports.deleteInvoiceItem = factory.deleteOne(InvoiceItem);


