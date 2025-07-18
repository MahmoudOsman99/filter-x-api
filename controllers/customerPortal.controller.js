const { Customer, Filter, Installment, TechnicalVisit, CustomerRequest, VisitRating, User } = require("../models");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

exports.getCustomerProfile = catchAsync(async (req, res, next) => {
  const customer = await Customer.findOne({
    where: { user_id: req.user.id },
    include: [{ model: Filter }],
  });

  if (!customer) {
    return next(new AppError("Customer profile not found.", 404));
  }

  res.status(200).json({
    status: "success",
    data: {
      customer,
    },
  });
});

exports.getCustomerFilters = catchAsync(async (req, res, next) => {
  const customer = await Customer.findOne({
    where: { user_id: req.user.id },
  });

  if (!customer) {
    return next(new AppError("Customer profile not found.", 404));
  }

  const filters = await Filter.findAll({
    where: { customer_id: customer.id },
  });

  res.status(200).json({
    status: "success",
    results: filters.length,
    data: {
      filters,
    },
  });
});

exports.getCustomerInstallments = catchAsync(async (req, res, next) => {
  const customer = await Customer.findOne({
    where: { user_id: req.user.id },
  });

  if (!customer) {
    return next(new AppError("Customer profile not found.", 404));
  }

  const installments = await Installment.findAll({
    where: { customer_id: customer.id },
  });

  res.status(200).json({
    status: "success",
    results: installments.length,
    data: {
      installments,
    },
  });
});

exports.getCustomerTechnicalVisits = catchAsync(async (req, res, next) => {
  const customer = await Customer.findOne({
    where: { user_id: req.user.id },
  });

  if (!customer) {
    return next(new AppError("Customer profile not found.", 404));
  }

  const visits = await TechnicalVisit.findAll({
    where: { customer_id: customer.id },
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

exports.createCustomerRequest = catchAsync(async (req, res, next) => {
  const customer = await Customer.findOne({
    where: { user_id: req.user.id },
  });

  if (!customer) {
    return next(new AppError("Customer profile not found.", 404));
  }

  const { request_type, subject, description, preferred_date, preferred_time_from, preferred_time_to, is_emergency } = req.body;

  if (!request_type || !subject || !description) {
    return next(new AppError("Please provide all required fields for the request.", 400));
  }

  const newRequest = await CustomerRequest.create({
    customer_id: customer.id,
    request_type,
    subject,
    description,
    preferred_date,
    preferred_time_from,
    preferred_time_to,
    is_emergency,
    customer_phone: customer.phone, // Auto-fill customer phone
  });

  res.status(201).json({
    status: "success",
    data: {
      request: newRequest,
    },
  });
});

exports.getCustomerRequests = catchAsync(async (req, res, next) => {
  const customer = await Customer.findOne({
    where: { user_id: req.user.id },
  });

  if (!customer) {
    return next(new AppError("Customer profile not found.", 404));
  }

  const requests = await CustomerRequest.findAll({
    where: { customer_id: customer.id },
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
  const { overall_rating, punctuality_rating, professionalism_rating, work_quality_rating, communication_rating, customer_comments, would_recommend, is_anonymous } = req.body;

  const customer = await Customer.findOne({
    where: { user_id: req.user.id },
  });

  if (!customer) {
    return next(new AppError("Customer profile not found.", 404));
  }

  const visit = await TechnicalVisit.findByPk(visitId);

  if (!visit || visit.customer_id !== customer.id) {
    return next(new AppError("Technical visit not found or does not belong to this customer.", 404));
  }

  const existingRating = await VisitRating.findOne({ where: { visit_id: visitId } });
  if (existingRating) {
    return next(new AppError("This visit has already been rated.", 400));
  }

  const newRating = await VisitRating.create({
    visit_id: visit.id,
    customer_id: customer.id,
    technician_id: visit.technician_id,
    overall_rating,
    punctuality_rating,
    professionalism_rating,
    work_quality_rating,
    communication_rating,
    customer_comments,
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


