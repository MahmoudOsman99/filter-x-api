
const { SparePart, Supplier } = require("../models");
const factory = require("./handlerFactory");

exports.getAllSpareParts = factory.getAll(SparePart, [{ model: Supplier }]);
exports.getSparePart = factory.getOne(SparePart, [{ model: Supplier }]);
exports.createSparePart = factory.createOne(SparePart);
exports.updateSparePart = factory.updateOne(SparePart);
exports.deleteSparePart = factory.deleteOne(SparePart);


