
const { Customer, Governorate, Filter } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

exports.getAllCustomers = factory.getAll(Customer, [{ model: Governorate }, { model: Filter }]);
exports.getCustomer = factory.getOne(Customer, [{ model: Governorate }, { model: Filter }]);
exports.createCustomer = factory.createOne(Customer);
exports.updateCustomer = factory.updateOne(Customer);
exports.deleteCustomer = factory.deleteOne(Customer);


