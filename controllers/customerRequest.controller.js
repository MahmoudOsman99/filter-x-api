
const { CustomerRequest, Customer, Technician, TechnicalVisit } = require("../models");
const factory = require("./handlerFactory");

exports.getAllCustomerRequests = factory.getAll(CustomerRequest, [
  { model: Customer },
  { model: Technician },
  { model: TechnicalVisit },
]);
exports.getCustomerRequest = factory.getOne(CustomerRequest, [
  { model: Customer },
  { model: Technician },
  { model: TechnicalVisit },
]);
exports.createCustomerRequest = factory.createOne(CustomerRequest);
exports.updateCustomerRequest = factory.updateOne(CustomerRequest);
exports.deleteCustomerRequest = factory.deleteOne(CustomerRequest);


