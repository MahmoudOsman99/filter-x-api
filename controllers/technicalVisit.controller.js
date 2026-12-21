const { Op } = require("sequelize");
const db = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const visitQueryService = require("../services/technicalVisits/visitQuery.service");
const visitCrudService = require("../services/technicalVisits/visitCrud.service");
const { buildDueCandlesGrouped } = require("../services/candleSchedule.service");

const {
  TechnicalVisit,
  Client,
  Filter,
  Technician,
  User,
  VisitDetail,
  CandleType,
  SparePart,
} = db;

const visitIncludes = [
  { model: Client, attributes: ["id", "name", "card_number", "phone", "phone2", "address"] },
  { model: Filter, attributes: { exclude: ["purchase_price"] } },
  { model: Technician, attributes: ["id", "name", "phone"] },
  { model: VisitDetail, include: [{ model: CandleType }, { model: SparePart }] },
  { model: User, as: "ResponsibleEmployee", attributes: ["id", "full_name"] },
  { model: User, as: "CreatedBy", attributes: ["id", "full_name"] },
  { model: User, as: "ReviewedBy", attributes: ["id", "full_name"] },
];

const baseGetAllVisits = factory.getAll(TechnicalVisit, visitIncludes);
const OPEN_VISIT_STATUSES = [
  "scheduled",
  "on_the_way",
  "in_progress",
  "rescheduled",
];

const getVisitsByStatus = (status) =>
  catchAsync(async (req, res) => {
    const result = await visitQueryService.getVisitsByStatus({
      status,
      query: req.query || {},
      user: req.user,
      TechnicalVisit,
      includes: visitIncludes,
    });

    res.status(200).json({
      status: "success",
      results: result.rows.length,
      page: result.page,
      limit: result.limit,
      total: result.count,
      totalPages: Math.ceil(result.count / result.limit),
      data: result.rows,
    });
  });

exports.getCompletedTechnicalVisits = getVisitsByStatus("completed");
exports.getPendingReviewTechnicalVisits = getVisitsByStatus("pending_review");

exports.getDueCandlesGrouped = catchAsync(async (req, res) => {
  const groups = await buildDueCandlesGrouped(db, {
    fromDate: req.query.from_date || req.query.from,
    toDate: req.query.to_date || req.query.to,
    asOf: req.query.as_of || req.query.asOf,
    daysAhead: req.query.days_ahead || req.query.daysAhead,
    includeFuture:
      req.query.include_future === "true" ||
      req.query.includeFuture === "true",
    status: req.query.status || "due_and_overdue",
  });

  res.status(200).json({
    status: "success",
    results: groups.length,
    data: groups,
  });
});

exports.getAllTechnicalVisits = catchAsync(async (req, res, next) => {
  const query = { ...req.query };
  const scope = typeof query.scope === "string" ? query.scope.toLowerCase().trim() : "";
  delete query.scope;

  if (scope === "mine") {
    const techId = req.user?.technician_id ?? query.technician_id;
    if (techId && !query.technician_id) query.technician_id = techId;
    req.query = query;
    return baseGetAllVisits(req, res, next);
  }

  if (scope === "open" || scope === "active") {
    const where = {
      status: query.status ? query.status : { [Op.in]: OPEN_VISIT_STATUSES },
    };
    if (query.technician_id) where.technician_id = Number(query.technician_id);
    if (query.client_id) where.client_id = Number(query.client_id);
    if (query.visit_type) where.visit_type = query.visit_type;

    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const offset = (page - 1) * limit;

    const { count, rows } = await TechnicalVisit.findAndCountAll({
      where,
      include: visitIncludes,
      order: [["visit_date", "DESC"], ["id", "DESC"]],
      limit,
      offset,
      distinct: true,
    });

    return res.status(200).json({
      status: "success",
      results: rows.length,
      total: count,
      data: rows,
    });
  }

  if (scope === "completed" && !query.status) query.status = "completed";
  req.query = query;
  return baseGetAllVisits(req, res, next);
});

exports.getOneTechnicalVisitById = factory.getOne(TechnicalVisit, visitIncludes);

exports.getClientVisitHistory = catchAsync(async (req, res) => {
  const clientId = Number(req.params.clientId);
  if (!Number.isInteger(clientId) || clientId <= 0) {
    throw new AppError("Invalid client_id", 400);
  }

  const filterId = req.query.filter_id ? Number(req.query.filter_id) : null;
  const excludedVisitId = req.query.exclude_visit_id
    ? Number(req.query.exclude_visit_id)
    : null;
  const limit = Math.min(10, Math.max(1, Number(req.query.limit) || 2));
  const where = {
    client_id: clientId,
    status: "completed",
  };

  if (filterId && Number.isInteger(filterId) && filterId > 0) {
    where.filter_id = filterId;
  }
  if (
    excludedVisitId &&
    Number.isInteger(excludedVisitId) &&
    excludedVisitId > 0
  ) {
    where.id = { [Op.ne]: excludedVisitId };
  }

  const visits = await TechnicalVisit.findAll({
    where,
    include: [
      { model: Filter, attributes: ["id", "name", "model"] },
      { model: Technician, attributes: ["id", "name", "phone"] },
      { model: VisitDetail, include: [{ model: CandleType }, { model: SparePart }] },
      { model: User, as: "ResponsibleEmployee", attributes: ["id", "full_name"] },
    ],
    order: [["visit_date", "DESC"], ["id", "DESC"]],
    limit,
  });

  res.status(200).json({ status: "success", results: visits.length, data: visits });
});

exports.createTechnicalVisit = catchAsync(async (req, res, next) => {
  if (!req.user) throw new AppError("Authentication is required", 401);
  const visit = await visitCrudService.createTechnicalVisit({
    payload: req.body,
    userId: req.user.id,
  });
  const createdVisit = await TechnicalVisit.findByPk(visit.id, {
    include: visitIncludes,
  });
  res.status(201).json({ status: "success", data: createdVisit });
});

exports.updateTechnicalVisit = catchAsync(async (req, res, next) => {
  if (!req.user) throw new AppError("Authentication is required", 401);
  const visit = await visitCrudService.updateTechnicalVisit({
    visitId: Number(req.params.id),
    payload: req.body,
    userId: req.user.id,
  });
  const updated = await TechnicalVisit.findByPk(visit.id, {
    include: visitIncludes,
  });
  res.status(200).json({ status: "success", data: updated });
});

exports.deleteTechnicalVisit = factory.deleteOne(TechnicalVisit);