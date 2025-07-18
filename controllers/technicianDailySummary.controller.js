
const { TechnicianDailySummary, Technician } = require("../models");
const factory = require("./handlerFactory");

exports.getAllTechnicianDailySummaries = factory.getAll(TechnicianDailySummary, [{ model: Technician }]);
exports.getTechnicianDailySummary = factory.getOne(TechnicianDailySummary, [{ model: Technician }]);
exports.createTechnicianDailySummary = factory.createOne(TechnicianDailySummary);
exports.updateTechnicianDailySummary = factory.updateOne(TechnicianDailySummary);
exports.deleteTechnicianDailySummary = factory.deleteOne(TechnicianDailySummary);


