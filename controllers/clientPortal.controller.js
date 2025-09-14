const { Client, Filter, Installment, TechnicalVisit, ClientRequest, VisitRating, User } = require("../models");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

exports.getClientProfile = catchAsync(async (req, res, next) => {
  const client = await Client.findOne({
    where: { user_id: req.user.id },
    include: [{ model: Filter }],
  });

  if (!client) {
    return next(new AppError("Client profile not found.", 404));
  }

  res.status(200).json({
    status: "success",
    data: {
      client: client,
    },
  });
});

exports.getClientFilters = catchAsync(async (req, res, next) => {
  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });

  if (!client) {
    return next(new AppError("Client profile not found.", 404));
  }

  const filters = await Filter.findAll({
    where: { client_id: client.id },
  });

  res.status(200).json({
    status: "success",
    results: filters.length,
    data: {
      filters,
    },
  });
});

exports.getClientInstallments = catchAsync(async (req, res, next) => {
  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });

  if (!client) {
    return next(new AppError("Client profile not found.", 404));
  }

  const installments = await Installment.findAll({
    where: { client_id: client.id },
  });

  res.status(200).json({
    status: "success",
    results: installments.length,
    data: {
      installments,
    },
  });
});

exports.getClientTechnicalVisits = catchAsync(async (req, res, next) => {
  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });

  if (!client) {
    return next(new AppError("Client profile not found.", 404));
  }

  const visits = await TechnicalVisit.findAll({
    where: { client_id: client.id },
    include: [{ model: User, as: "ResponsibleEmployee" }],
  });

  res.status(200).json({
    status: "success",
    results: visits.length,
    data: {
      visits,
    },
  });
});

exports.createClientRequest = catchAsync(async (req, res, next) => {
  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });

  if (!client) {
    return next(new AppError("client profile not found.", 404));
  }

  const { request_type, subject, description, preferred_date, preferred_time_from, preferred_time_to, is_emergency } = req.body;

  if (!request_type || !subject || !description) {
    return next(new AppError("Please provide all required fields for the request.", 400));
  }

  const newRequest = await ClientRequest.create({
    client_id: client.id,
    request_type,
    subject,
    description,
    preferred_date,
    preferred_time_from,
    preferred_time_to,
    is_emergency,
    client_phone: client.phone, // Auto-fill client phone
  });

  res.status(201).json({
    status: "success",
    data: {
      request: newRequest,
    },
  });
});

exports.getClientRequests = catchAsync(async (req, res, next) => {
  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });

  if (!client) {
    return next(new AppError("client profile not found.", 404));
  }

  const requests = await ClientRequest.findAll({
    where: { client_id: client.id },
  });

  res.status(200).json({
    status: "success",
    results: requests.length,
    data: {
      requests,
    },
  });
});

exports.rateTechnicalVisit = catchAsync(async (req, res, next) => {
  const { visitId } = req.params;
  const { overall_rating, punctuality_rating, professionalism_rating, work_quality_rating, communication_rating, client_comments, would_recommend, is_anonymous } = req.body;

  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });

  if (!client) {
    return next(new AppError("client profile not found.", 404));
  }

  const visit = await TechnicalVisit.findByPk(visitId);

  if (!visit || visit.client_id !== client.id) {
    return next(new AppError("Technical visit not found or does not belong to this client.", 404));
  }

  const existingRating = await VisitRating.findOne({ where: { visit_id: visitId } });
  if (existingRating) {
    return next(new AppError("This visit has already been rated.", 400));
  }

  const newRating = await VisitRating.create({
    visit_id: visit.id,
    client_id: client.id,
    technician_id: visit.technician_id,
    overall_rating,
    punctuality_rating,
    professionalism_rating,
    work_quality_rating,
    communication_rating,
    client_comments,
    would_recommend,
    is_anonymous,
  });

  res.status(201).json({
    status: "success",
    data: {
      rating: newRating,
    },
  });
});


