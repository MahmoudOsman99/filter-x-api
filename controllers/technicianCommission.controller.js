
const { TechnicianCommission, Technician, VisitDetail, User } = require("../models");
const factory = require("./handlerFactory");

exports.getAllTechnicianCommissions = factory.getAll(TechnicianCommission, [
  { model: Technician,  attributes: {exclude: ['salary']} },
  { model: VisitDetail },
  { model: User, attributes: ['id', 'full_name', 'role', 'is_active'] },
]);
exports.getTechnicianCommission = factory.getOne(TechnicianCommission, [
  { model: Technician, attributes: {exclude: ['salary']} },
  { model: VisitDetail },
  { model: User, attributes: ['id', 'full_name', 'role', 'is_active']},
]);
exports.createTechnicianCommission = factory.createOne(TechnicianCommission);
exports.updateTechnicianCommission = factory.updateOne(TechnicianCommission);
exports.deleteTechnicianCommission = factory.deleteOne(TechnicianCommission);


