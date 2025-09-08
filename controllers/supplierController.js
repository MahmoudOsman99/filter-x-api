const { Supplier } = require("../models");
const factory = require("./handlerFactory");

// الحصول على جميع الموردين
exports.getAllSuppliers = factory.getAll(Supplier);

// الحصول على مورد واحد
exports.getSupplier = factory.getOne(Supplier);

// إنشاء مورد جديد
exports.createSupplier = factory.createOne(Supplier);

// تحديث مورد
exports.updateSupplier = factory.updateOne(Supplier);

// حذف مورد
exports.deleteSupplier = factory.deleteOne(Supplier);

