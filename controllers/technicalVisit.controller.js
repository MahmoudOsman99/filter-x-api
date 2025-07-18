
const { TechnicalVisit, Customer, Filter, Technician, User } = require("../models");
const factory = require("./handlerFactory");

exports.getAllTechnicalVisits = factory.getAll(TechnicalVisit, [
  { model: Customer },
  { model: Filter },
  { model: Technician },
  { model: User, as: "ResponsibleEmployee" },
  { model: User, as: "CreatedBy" },
]);
exports.getTechnicalVisit = factory.getOne(TechnicalVisit, [
  { model: Customer },
  { model: Filter },
  { model: Technician },
  { model: User, as: "ResponsibleEmployee" },
  { model: User, as: "CreatedBy" },
]);
exports.createTechnicalVisit = factory.createOne(TechnicalVisit);
exports.updateTechnicalVisit = factory.updateOne(TechnicalVisit);
exports.deleteTechnicalVisit = factory.deleteOne(TechnicalVisit);


