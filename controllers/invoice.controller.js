
const e = require("express");
const { Invoice, Client, TechnicalVisit, User } = require("../models");
const factory = require("./handlerFactory");
const invoiceService = require("../services/invoice.service");
const catchAsync = require("../utils/catchAsync");

// exports.getAllInvoices = factory.getAll(Invoice, [{ model: Client }, { model: TechnicalVisit }, { model: User, attributes: ['full_name', 'role', 'is_active'] }]);
exports.getAllInvoices = catchAsync(async (req, res, next) => {
    invoiceService.generateInvoiceNumber(); // just to test the function
  let filter = {};
  if (req.query.client_id) filter.client_id = req.query.client_id;
  if (req.query.technical_visit_id) filter.technical_visit_id = req.query.technical_visit_id;

  const invoices = await Invoice.findAll({
    where: filter,
    include: [{ model: Client }, { model: TechnicalVisit }, { model: User, attributes: ['full_name', 'role', 'is_active'] }],
  });

  res.status(200).json({
    status: 'success',
    results: invoices.length,
    data: {
      invoices,
    },
  });
});

exports.getInvoice = factory.getOne(Invoice, [{ model: Client }, { model: TechnicalVisit }, { model: User, attributes: ['full_name', 'role', 'is_active'] }]);
exports.createInvoice = factory.createOne(Invoice);
exports.updateInvoice = factory.updateOne(Invoice);
exports.deleteInvoice = factory.deleteOne(Invoice);


