
const { CandleType, Supplier } = require("../models");
const factory = require("./handlerFactory");

exports.getAllCandleTypes = factory.getAll(CandleType, [{ model: Supplier }]);
exports.getCandleType = factory.getOne(CandleType, [{ model: Supplier }]);
exports.createCandleType = factory.createOne(CandleType);
exports.updateCandleType = factory.updateOne(CandleType);
exports.deleteCandleType = factory.deleteOne(CandleType);


