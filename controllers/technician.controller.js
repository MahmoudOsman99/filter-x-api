
const { Technician, Governorate } = require("../models");
const factory = require("./handlerFactory");

exports.getAllTechnicians = factory.getAll(Technician, [{ model: Governorate }]);
exports.getTechnician = factory.getOne(Technician, [{ model: Governorate }]);
exports.createTechnician = factory.createOne(Technician);
exports.updateTechnician = factory.updateOne(Technician);
exports.deleteTechnician = factory.deleteOne(Technician);


