
const { Client, Governorate, Filter } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

exports.getAllClients = factory.getAll(Client, [{ model: Governorate }, { model: Filter }]);
exports.getClient = factory.getOne(Client, [{ model: Governorate }, { model: Filter }]);
exports.createClient = factory.createOne(Client);
exports.updateClient = factory.updateOne(Client);
exports.deleteClient = factory.deleteOne(Client);


