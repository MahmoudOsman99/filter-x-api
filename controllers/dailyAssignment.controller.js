
const { DailyAssignment, Technician, Customer, TechnicalVisit, Installment, User } = require("../models");
const factory = require("./handlerFactory");

exports.getAllDailyAssignments = factory.getAll(DailyAssignment, [
  { model: Technician },
  { model: Customer },
  { model: TechnicalVisit },
  { model: Installment },
  { model: User, as: "CreatedBy" },
]);
exports.getDailyAssignment = factory.getOne(DailyAssignment, [
  { model: Technician },
  { model: Customer },
  { model: TechnicalVisit },
  { model: Installment },
  { model: User, as: "CreatedBy" },
]);
exports.createDailyAssignment = factory.createOne(DailyAssignment);
exports.updateDailyAssignment = factory.updateOne(DailyAssignment);
exports.deleteDailyAssignment = factory.deleteOne(DailyAssignment);


