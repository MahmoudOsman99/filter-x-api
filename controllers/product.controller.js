
const { Product, Supplier } = require("../models");
const factory = require("./handlerFactory");

exports.getAllProducts = factory.getAll(Product, [{ model: Supplier }]);
exports.getProduct = factory.getOne(Product, [{ model: Supplier }]);
exports.createProduct = factory.createOne(Product);
exports.updateProduct = factory.updateOne(Product);
exports.deleteProduct = factory.deleteOne(Product);


