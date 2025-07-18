
const { Filter, Supplier } = require("../models");
const factory = require("./handlerFactory");

exports.getAllFilters = factory.getAll(Filter, [{ model: Supplier }]);
exports.getFilter = factory.getOne(Filter, [{ model: Supplier }]);
exports.createFilter = factory.createOne(Filter);
exports.updateFilter = factory.updateOne(Filter);
exports.deleteFilter = factory.deleteOne(Filter);


