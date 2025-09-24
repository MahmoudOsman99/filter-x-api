
const e = require("express");
const { VisitDetail, TechnicalVisit, CandleType, SparePart, Product } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");

// exports.getAllVisitDetails = factory.getAll(VisitDetail, [
//   // { model: TechnicalVisit},
//   // { model: TechnicalVisit, attributes: ['id'] },
// ]);
exports.getAllVisitDetails = catchAsync(async (req, res, next) => {
  let filter = {};
  if (req.body.visit_id) filter.visit_id = req.body.visit_id;
  const visitDetails = await VisitDetail.findAll({
    where: filter,
    include: [
      { model: TechnicalVisit, attributes: ['id', 'status', 'total_cost', 'labor_cost', 'discount_amount', 'paid_amount', 'remaining_amount', 'visit_date'] },
      { model: CandleType, attributes: ['id', 'name', 'selling_price'] },
      { model: SparePart, attributes: ['id', 'name', 'selling_price'] },
      { model: Product, attributes: ['id', 'name', 'selling_price'] },
    ],
  });
  res.status(200).json({
    status: "success",
    results: visitDetails.length,
    data: visitDetails,
  });
});
exports.getVisitDetail = factory.getOne(VisitDetail, [
  { model: TechnicalVisit, attributes: ['id', 'status', 'total_cost', 'labor_cost', 'discount_amount', 'paid_amount', 'remaining_amount', 'visit_date'] },
  { model: CandleType, attributes: ['id', 'name', 'selling_price', 'replacement_months'] },
  { model: SparePart, attributes: ['id', 'name', 'selling_price'] },
  { model: Product, attributes: ['id', 'name', 'selling_price'] },
]);
exports.createVisitDetail = factory.createOne(VisitDetail);
exports.updateVisitDetail = factory.updateOne(VisitDetail);
exports.deleteVisitDetail = factory.deleteOne(VisitDetail);


