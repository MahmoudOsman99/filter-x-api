
const { DailyAssignment, Technician, Client, TechnicalVisit, Installment, User } = require("../models");
const factory = require("./handlerFactory");

exports.getAllDailyAssignments = factory.getAll(DailyAssignment, [
  { model: Technician },
  { model: Client },
  { model: TechnicalVisit },
  { model: Installment },
  { model: User, attributes: ['full_name', 'role'] },
]);
exports.getDailyAssignment = factory.getOne(DailyAssignment, [
  { model: Technician },
  { model: Client },
  { model: TechnicalVisit },
  { model: Installment },
  { model: User, attributes: ['full_name', 'role']},
]);
exports.createDailyAssignment = factory.createOne(DailyAssignment);
exports.updateDailyAssignment = factory.updateOne(DailyAssignment);
exports.deleteDailyAssignment = factory.deleteOne(DailyAssignment);


