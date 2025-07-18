
const { TechnicianCommission, Technician, TechnicalVisit, User } = require("../models");
const factory = require("./handlerFactory");

exports.getAllTechnicianCommissions = factory.getAll(TechnicianCommission, [
  { model: Technician },
  { model: TechnicalVisit },
  { model: User, as: "CreatedBy" },
]);
exports.getTechnicianCommission = factory.getOne(TechnicianCommission, [
  { model: Technician },
  { model: TechnicalVisit },
  { model: User, as: "CreatedBy" },
]);
exports.createTechnicianCommission = factory.createOne(TechnicianCommission);
exports.updateTechnicianCommission = factory.updateOne(TechnicianCommission);
exports.deleteTechnicianCommission = factory.deleteOne(TechnicianCommission);


