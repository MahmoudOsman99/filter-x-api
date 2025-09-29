
const { VisitDetail, TechnicalVisit, CandleType, SparePart, Product } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");

// exports.getAllVisitDetails = factory.getAll(VisitDetail, [
//   // { model: TechnicalVisit},
//   // { model: TechnicalVisit, attributes: ['id'] },
// ]);
const AppError = require('../utils/appError');

/**
 * GET /api/v1/visit-details
 * Query params:
 *   - page (default: 1)
 *   - limit (default: 10)
 *   - any VisitDetail attribute in req.body for filtering
 */
exports.getAllVisitDetails = catchAsync(async (req, res, next) => {
  console.log('limit', req.query.limit);
  console.log('page', req.query.page);
  console.log('mimiimmimmimimimimimimimi');

  // Build dynamic filter based on VisitDetail model attributes
  const filter = {};
  // Use the recommended getAttributes() instead of deprecated rawAttributes
  Object.keys(VisitDetail.getAttributes()).forEach((key) => {
    if (req.body[key] !== undefined) filter[key] = req.body[key];
  });
  
  // Pagination
  const page = parseInt(req.query.page) > 0 ? parseInt(req.query.page) : 1;
  const limit = parseInt(req.query.limit) > 0 ? parseInt(req.query.limit) : 10;
  const offset = (page - 1) * limit;

  // Retrieve paginated visit details with associations
  const { count, rows } = await VisitDetail.findAndCountAll({
    where: filter,
    include: [
      {
        model: TechnicalVisit,
        attributes: [
          'id', 'status', 'total_cost', 'labor_cost',
          'discount_amount', 'paid_amount', 'remaining_amount', 'visit_date'
        ],
      },
      { model: CandleType, attributes: ['id', 'name', 'selling_price'] },
      { model: SparePart, attributes: ['id', 'name', 'selling_price'] },
      { model: Product, attributes: ['id', 'name', 'selling_price'] },
    ],
    offset,
    limit,
    order: [['id', 'DESC']],
  });

  res.status(200).json({
    status: "success",
    page,
    limit,
    total: count,
    totalPages: Math.ceil(count / limit),
    results: rows.length,
    data: rows,
  });
});


// get all visit details with pagination and filtering by visit_id
// exports.getAllVisitDetails = catchAsync(async (req, res, next) => {
//   let filter = {};
//   if (req.body.visit_id) filter.visit_id = req.body.visit_id;

//   // Pagination
//   let page = parseInt(req.query.page) || 1;
//   let limit = parseInt(req.query.limit) || 10;
//   let offset = (page - 1) * limit;

//   const visitDetails = await VisitDetail.findAll({
//     where: filter,
//     include: [
//       { model: TechnicalVisit, attributes: ['id', 'status', 'total_cost', 'labor_cost', 'discount_amount', 'paid_amount', 'remaining_amount', 'visit_date'] },
//       { model: CandleType, attributes: ['id', 'name', 'selling_price'] },
//       { model: SparePart, attributes: ['id', 'name', 'selling_price'] },
//       { model: Product, attributes: ['id', 'name', 'selling_price'] },
//     ],
//     offset: offset,
//     limit: limit,
//   });
//   res.status(200).json({
//     status: "success",
//     results: visitDetails.length,
//     data: visitDetails,
//   });
// });
exports.getVisitDetail = factory.getOne(VisitDetail, [
  { model: TechnicalVisit, attributes: ['id', 'status', 'total_cost', 'labor_cost', 'discount_amount', 'paid_amount', 'remaining_amount', 'visit_date'] },
  { model: CandleType, attributes: ['id', 'name', 'selling_price', 'replacement_months'] },
  { model: SparePart, attributes: ['id', 'name', 'selling_price'] },
  { model: Product, attributes: ['id', 'name', 'selling_price'] },
]);
exports.createVisitDetail = factory.createOne(VisitDetail);
exports.updateVisitDetail = factory.updateOne(VisitDetail);
exports.deleteVisitDetail = factory.deleteOne(VisitDetail);


