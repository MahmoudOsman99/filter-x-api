
const { VisitRating, TechnicalVisit, Client, Technician } = require("../models");
const factory = require("./handlerFactory");

exports.getAllVisitRatings = factory.getAll(VisitRating, [
  { model: TechnicalVisit },
  { model: Client },
  { model: Technician },
]);
exports.getVisitRating = factory.getOne(VisitRating, [
  { model: TechnicalVisit },
  { model: Client },
  { model: Technician },
]);
exports.createVisitRating = factory.createOne(VisitRating);
exports.updateVisitRating = factory.updateOne(VisitRating);
exports.deleteVisitRating = factory.deleteOne(VisitRating);


