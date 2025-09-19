const {
  TechnicalVisit,
  Client,
  Filter,
  Technician,
  User,
  VisitDetail,
} = require("../models");
const factory = require("./handlerFactory");
const technicalServices = require("../services/technicalVisitDetails.service");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");


exports.getAllTechnicalVisits = factory.getAll(TechnicalVisit, [
  { model: Client },
  { model: Filter, attributes: { exclude: ["purchase_price"] } },
  { model: Technician, attributes: ["id", "name", "phone"] },
  { model: VisitDetail },
  {
    model: User,
    as: "ResponsibleEmployee",
    attributes: ["id", "full_name", "phone"],
  },
  // { model: User, as: "ResponsibleEmployee", attributes:{ exclude: ["password_hash"] }},
  { model: User, as: "CreatedBy", attributes: ["id", "full_name", "phone"] },
]);
exports.getTechnicalVisit = factory.getOne(TechnicalVisit, [
  { model: Client, attributes: ['name', 'cardNumber', 'phone', 'address',] },
  { model: Filter, attributes: { exclude: ["purchase_price"] } },
  { model: Technician, attributes: ["id", "name", "phone",] },
  { model: VisitDetail },
  {
    model: User,
    as: "ResponsibleEmployee",
    attributes: ["id", "full_name", "phone"],
  },
  { model: User, as: "CreatedBy", attributes: ["id", "full_name", "phone"] },
]);
// exports.createTechnicalVisit = factory.createOne(TechnicalVisit);
exports.createTechnicalVisit = catchAsync(async (req, res, next) => {
  const { client_id, filter_id, technician_id, visit_date, visit_type, status, tds, ph, total_cost, amount_paid, remaining_amount, notes } = req.body;

  // Basic validation
  if (!client_id || !filter_id || !technician_id || !visit_date || !visit_type) {
    return next(new AppError("Missing required fields", 400));
  }
  if (!["installation", "maintenance", "repair"].includes(visit_type)) {
    return next(new AppError("Invalid visit type", 400));
  }
  if (status && !["scheduled", "completed", "canceled"].includes(status)) {
    return next(new AppError("Invalid status value", 400));
  }
  if (tds && (isNaN(tds) || tds < 0)) {
    return next(new AppError("Invalid TDS value", 400));
  }
  if (ph && (isNaN(ph) || ph < 0 || ph > 14)) {
    return next(new AppError("Invalid pH value", 400));
  }
  if (total_cost && (isNaN(total_cost) || total_cost < 0)) {
    return next(new AppError("Invalid total cost", 400));
  }
  if (amount_paid && (isNaN(amount_paid) || amount_paid < 0)) {
    return next(new AppError("Invalid amount paid", 400));
  }
  if (remaining_amount && (isNaN(remaining_amount) || remaining_amount < 0)) {
    return next(new AppError("Invalid remaining amount", 400));
  }
  // Additional validations can be added here (e.g., check if client, filter, technician exist) 
  if (isNaN(Date.parse(visit_date))) {
    return next(new AppError("Invalid date format", 400));
  }

  // If the user is logged in, set the created_by field to the user's ID
  if (req.user) {
    req.body.created_by = req.user.id;
  }
  var totalVisitCost = 0;
  (req.body.visitDetails || []).forEach(detail => {
    if (!detail.description || !detail.total_price || isNaN(detail.total_price) || detail.total_price < 0) {
      return next(new AppError("Invalid visit detail entry", 400));
    }
    totalVisitCost += parseFloat(detail.total_price);
  });
  req.body.total_cost = totalVisitCost;
  req.body.remaining_amount = totalVisitCost - (req.body.amount_paid || 0);
  const newVisit = await TechnicalVisit.create(req.body);
  // If there are visit details, create them and associate with the visit
  if (req.body.visitDetails && req.body.visitDetails.length > 0) {
    await technicalServices.createVisitDetail(newVisit.id, req.body.visitDetails || []);
  }

  res.status(201).json({
    status: "success",
    data: newVisit,
  });
});
exports.updateTechnicalVisit = factory.updateOne(TechnicalVisit);
exports.deleteTechnicalVisit = factory.deleteOne(TechnicalVisit);
