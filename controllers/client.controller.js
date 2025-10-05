
const { Client, Governorate, Filter, Product } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const ClientContractDetails = require("../models/clientContract.model");

exports.getAllClients = factory.getAll(Client, [{ model: Governorate }, { model: ClientContractDetails, include: [{ model: Filter, exclude: ['purchase_price'] }, { model: Product }] }]);
exports.getClient = factory.getOne(Client, [{ model: Governorate }, { model: ClientContractDetails, include: [{ model: Filter, exclude: ['purchase_price'] }, { model: Product }] }]);
exports.createClient = factory.createOne(Client);
exports.updateClient = factory.updateOne(Client);
exports.deleteClient = factory.deleteOne(Client);