
const { VisitDetail, TechnicalVisit, CandleType, SparePart, Product } = require("../models");
const factory = require("./handlerFactory");

exports.getAllVisitDetails = factory.getAll(VisitDetail, [
  { model: TechnicalVisit},
  // { model: TechnicalVisit, attributes: ['id'] },
]);
exports.getVisitDetail = factory.getOne(VisitDetail, [
  { model: TechnicalVisit, attributes: ['id'] },
]);
exports.createVisitDetail = factory.createOne(VisitDetail);
exports.updateVisitDetail = factory.updateOne(VisitDetail);
exports.deleteVisitDetail = factory.deleteOne(VisitDetail);


