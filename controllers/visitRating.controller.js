
const { VisitRating, TechnicalVisit, Customer, Technician } = require("../models");
const factory = require("./handlerFactory");

exports.getAllVisitRatings = factory.getAll(VisitRating, [
  { model: TechnicalVisit },
  { model: Customer },
  { model: Technician },
]);
exports.getVisitRating = factory.getOne(VisitRating, [
  { model: TechnicalVisit },
  { model: Customer },
  { model: Technician },
]);
exports.createVisitRating = factory.createOne(VisitRating);
exports.updateVisitRating = factory.updateOne(VisitRating);
exports.deleteVisitRating = factory.deleteOne(VisitRating);


