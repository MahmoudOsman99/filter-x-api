
const { TechnicianCommission, Technician, VisitDetail, User, CommissionPayment } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const e = require("express");
const AppError = require("../utils/appError");
const technicianCommissionsService = require("../services/commission.service");
const { Op, literal } = require("sequelize");
// const { fn, col, literal } = require('sequelize');

exports.getAllTechnicianCommissions = catchAsync(async (req, res, next) => {
  let filter = {};
  const filters = req.body || {};
  if (filters.technician_id) filter.technician_id = filters.technician_id;
  if (filters.is_paid !== undefined) filter.is_paid = filters.is_paid;
  // create filter for all or any field send in the model and make it dynamic
  // Object.keys(TechnicianCommission.rawAttributes).forEach((key) => {
  //   if (req.body[key] !== undefined) filter[key] = req.body[key];
  // });
  Object.keys(TechnicianCommission.getAttributes()).forEach((key) => {
    if (filters[key] !== undefined) filter[key] = filters[key];
  });

  const commissions = await TechnicianCommission.findAll({
    where: filter,
    include: [
      { model: Technician, attributes: { exclude: ['salary', 'total_commission', 'paid_commission', 'national_id'] } },
      { model: VisitDetail },
      { model: User, attributes: ['id', 'full_name', 'role', 'is_active'] },
      { model: CommissionPayment, as: "Payments" },
    ],
  });
  res.status(200).json({
    status: "success",
    results: commissions.length,
    data: commissions,
  });
});

//   { model: VisitDetail },
//   { model: User, attributes: ['id', 'full_name', 'role', 'is_active'] },
// ]);['salary', 'total_commission', 'paid_commission', ]
exports.getTechnicianCommissionById = factory.getOne(TechnicianCommission, [
  { model: Technician, attributes: { exclude: ['salary', 'national_id'] } },
  { model: VisitDetail },
  { model: User, attributes: ['id', 'full_name', 'role', 'is_active'] },
  { model: CommissionPayment, as: "Payments" },
]);

// Create commission

exports.createTechnicianCommission = catchAsync(async (req, res, next) => {
  let filter = {};
  // make the filter for variable fields
  Object.keys(TechnicianCommission.getAttributes()).forEach((key) => {
    if (req.body[key] !== undefined) filter[key] = req.body[key];
  });
  // check if the request body is empty
  if (!req.body || Object.keys(req.body).length === 0) {
    return next(new AppError("No data provided to create", 400));
  }
  // check if the user is logged in
  if (!req.user || !req.user.id) {
    return next(new AppError("Invalid user ID, please log in to continue.", 400));
  }
  // if the filter has no fields to create, return error
  if (Object.keys(filter).length === 0) {
    return next(new AppError("No valid fields provided for creation", 400));
  }
  // Validate required fields
  if (!filter.technician_id) {
    return next(new AppError("Technician ID is required", 400));
  }
  const commissionAmount = Number(filter.commission_amount);
  if (!Number.isFinite(commissionAmount) || commissionAmount <= 0) {
    return next(new AppError("Commission amount must be a positive number", 400));
  }
  filter.commission_amount = commissionAmount;
  if (!filter.commission_date) {
    filter.commission_date = new Date();
  }
  delete filter.is_paid;
  delete filter.paid_date;
  delete filter.paid_amount;
  delete filter.paid_by;
  filter.is_paid = false;
  filter.paid_amount = 0;
  filter.paid_date = null;
  filter.paid_by = null;
  // if user tries to create with technician_id, check if the technician exists
  const technician = await Technician.findByPk(filter.technician_id);
  if (!technician) {
    return next(new AppError("Technician not found", 404));
  }
  // set created_by to the logged in user
  filter.created_by = req.user.id;

  const newCommission = await TechnicianCommission.create(filter);
  res.status(201).json({
    status: "success",
    data: newCommission,
  });
});



// Update commission
exports.updateTechnicianCommission = catchAsync(async (req, res, next) => {
  // Validate commission ID
  if (!req.params.id || isNaN(req.params.id)) {
    return next(new AppError("Invalid commission ID", 400));
  }

  // check if the request body is empty
  if (!req.body || Object.keys(req.body).length === 0) {
    return next(new AppError("No data provided to update", 400));
  }

  // check if the user is logged in
  if (!req.user || !req.user.id) {
    return next(new AppError("Invalid user ID, please log in to continue.", 400));
  }

  // check if commission exists
  const commission = await TechnicianCommission.findByPk(req.params.id);
  if (!commission) {
    return next(new AppError("No commission found with that ID", 404));
  }

  // make the filter for variable fields
  let filter = {};

  Object.keys(TechnicianCommission.getAttributes()).forEach((key) => {
    if (req.body[key] !== undefined) filter[key] = req.body[key];
  });
  // Prevent updating is_paid, paid_date, paid_amount, paid_by through this route
  if (filter.is_paid !== undefined) delete filter.is_paid;
  if (filter.paid_date !== undefined) delete filter.paid_date;
  if (filter.paid_amount !== undefined) delete filter.paid_amount;
  if (filter.paid_by !== undefined) delete filter.paid_by;

  if (Object.keys(filter).length === 0) {
    return next(new AppError("No valid fields provided for update", 400));
  }

  // if user tries to update technician_id, check if the technician exists
  if (filter.technician_id) {
    const technician = await Technician.findByPk(filter.technician_id);
    if (!technician) {
      return next(new AppError("Technician not found", 404));
    }
    if (Number(filter.technician_id) !== Number(commission.technician_id)
      && Number(commission.paid_amount || 0) > 0) {
      return next(new AppError("A commission with recorded payments cannot be reassigned", 409));
    }
  }

  if (filter.commission_amount !== undefined) {
    const amount = Number(filter.commission_amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return next(new AppError("Commission amount must be a positive number", 400));
    }
    if (amount < Number(commission.paid_amount || 0)) {
      return next(new AppError("Commission amount cannot be lower than the amount already paid", 400));
    }
  }


  // Update the commission
  const updatedCommission = await commission.update(filter);
  res.status(200).json({
    status: "success",
    data: updatedCommission,
  });
});


exports.markCommissionAsPaid = catchAsync(async (req, res, next) => {
  const body = req.body || {};
  const { commission, payment } = await technicianCommissionsService.recordCommissionPayment({
    commissionId: req.params.id,
    paidByUserId: req.user.id,
    amount: body.paid_amount,
    paidAt: body.paid_date,
    notes: body.notes,
  });
  res.status(200).json({
    status: "success",
    data: { commission, payment },
  });
});

exports.createCommissionPayment = catchAsync(async (req, res) => {
  const body = req.body || {};
  const { commission, payment } = await technicianCommissionsService.recordCommissionPayment({
    commissionId: req.params.id,
    paidByUserId: req.user.id,
    amount: body.amount,
    paidAt: body.paid_at,
    notes: body.notes,
  });
  res.status(201).json({
    status: "success",
    data: { commission, payment },
  });
});

exports.getCommissionPayments = catchAsync(async (req, res) => {
  const commissionId = Number(req.params.id);
  if (!Number.isSafeInteger(commissionId) || commissionId <= 0) {
    throw new AppError("Invalid commission ID", 400);
  }
  if (!(await TechnicianCommission.findByPk(commissionId))) {
    throw new AppError("Commission record not found", 404);
  }
  const payments = await CommissionPayment.findAll({
    where: { commission_id: commissionId },
    include: [{ model: User, as: "PaidBy", attributes: ["id", "username", "full_name"] }],
    order: [["paid_at", "DESC"]],
  });
  res.status(200).json({
    status: "success",
    results: payments.length,
    data: payments,
  });
});

// create a route to get total commission with Pagination for total technicians without date range
exports.getSummaryTechnicianCommissions = catchAsync(async (req, res, next) => {
  // check if user is logged in
  if (!req.user || !req.user.id) {
    return next(new AppError("Invalid user ID, please log in to continue.", 400));
  }

  // Pagination
  let page = parseInt(req.query.page) || 1;
  let limit = parseInt(req.query.limit) || 10;
  let offset = (page - 1) * limit;
  // get total commission for each technician with their details
  const commissionRows = await TechnicianCommission.findAll({
    include: [
      { model: Technician, attributes: { exclude: ['salary'] } },
    ],
  });

  if (!commissionRows || commissionRows.length === 0) {
    return res.status(200).json({
      status: "success",
      data: {
        message: "No commissions found",
        total_technicians: 0,
      },
    });
  }

  const summaries = new Map();
  for (const row of commissionRows) {
    const technicianId = row.technician_id;
    if (!summaries.has(technicianId)) {
      summaries.set(technicianId, {
        technician_id: technicianId,
        total_commission_amount: 0,
        total_paid_amount: 0,
        total_unpaid_amount: 0,
        Technician: row.Technician || null,
      });
    }
    const summary = summaries.get(technicianId);
    const commissionAmount = Number(row.commission_amount || 0);
    const paidAmount = Number(row.paid_amount || 0);
    summary.total_commission_amount += commissionAmount;
    summary.total_paid_amount += paidAmount;
    summary.total_unpaid_amount += commissionAmount - paidAmount;
  }

  let techniciansCommissions = Array.from(summaries.values()).map((summary) => ({
    ...summary,
    total_commission_amount: summary.total_commission_amount.toFixed(2),
    total_paid_amount: summary.total_paid_amount.toFixed(2),
    total_unpaid_amount: summary.total_unpaid_amount.toFixed(2),
  }));

  // // Calculate total commissions
  // const totalCommissions = techniciansCommissions.reduce((acc, curr) => {
  //   return acc + parseFloat(curr.total_commission_amount);
  // }, 0);
  // const totalPaid = techniciansCommissions.reduce((acc, curr) => {
  //   return acc + parseFloat(curr.total_paid_amount);
  // }, 0);
  // const totalUnpaid = techniciansCommissions.reduce((acc, curr) => {
  //   return acc + (parseFloat(curr.total_commission_amount) - parseFloat(curr.total_paid_amount));
  // }, 0);

  // Add summary object at the beginning of the array
  // techniciansCommissions.unshift({
  //   technician_id: null,
  //   total_commission_amount: totalCommissions.toFixed(2),
  //   total_paid_amount: totalPaid.toFixed(2),
  //   total_unpaid_amount: totalUnpaid.toFixed(2),
  //   total_commission_records: techniciansCommissions.length,
  //   Technician: null,
  // });

  // Send the response with pagination
  techniciansCommissions = techniciansCommissions.slice(offset, offset + limit);
  res.status(200).json({
    status: "success",
    results: techniciansCommissions.length,
    data: techniciansCommissions,
  });
});

// Get total commission for a technician within a date range
exports.getAllTotalTechnicianCommissionAmountForOneTechnician = catchAsync(async (req, res, next) => {
  let { technician_id, start_date, end_date } = req.body;

  // make the filter for variable fields
  const filter = {};
  Object.keys(TechnicianCommission.getAttributes()).forEach((key) => {
    if (req.body[key] !== undefined) filter[key] = req.body[key];
  });

  if (Object.keys(filter).length === 0) {
    return next(new AppError("No valid filters provided", 400));
  }
  // Validate technician_id
  if (!technician_id || isNaN(technician_id)) {
    return next(new AppError("Invalid technician ID", 400));
  }
  // check if technician exists
  const technician = await Technician.findByPk(technician_id);
  if (!technician) {
    return next(new AppError("Technician not found", 404));
  }
  // if both dates are provided, validate them
  if (filter.start_date && filter.end_date) {
    start_date = filter.start_date;
    end_date = filter.end_date;
    delete filter.start_date;
    delete filter.end_date;
  }
  if (filter.start_date || filter.end_date) {
    return next(new AppError("Both start_date and end_date are required for date range filtering", 400));
  }
  // If both dates are provided, validate them
  if (start_date && end_date) {
    // Check if they are valid dates
    if (isNaN(Date.parse(start_date)) || isNaN(Date.parse(end_date))) {
      return next(new AppError("Invalid date format. Use YYYY-MM-DD", 400));
    }
    start_date = new Date(start_date);
    end_date = new Date(end_date);
  } else {
    // If either date is missing, set default values to get all records
    start_date = new Date("2022-01-01");
    end_date = new Date();
  }
  // check if start_date is before end_date

  if (new Date(start_date) > new Date(end_date)) {
    return next(new AppError("Start date must be before end date", 400));
  }

  const totalCommission = await TechnicianCommission.findAll({
    where: {
      ...filter,
      commission_date: {
        [Op.between]: [start_date, end_date],
      },
      // technician_id: technician_id,
    },
  });

  // If no records found, return 0
  if (!totalCommission || totalCommission.length === 0) {
    return res.status(200).json({
      status: "success",
      data: {
        technician: technician,
        message: "No commissions found for the given technician and date range",
        total_commission_records: 0,
      },
    });
  }
  // sum up the commission amounts
  const totalAmount = totalCommission.reduce((sum, record) => sum + parseFloat(record.commission_amount), 0);
  // Send the response
  res.status(200).json({
    status: "success",
    data: {
      technician: technician,
      start_date: start_date,
      end_date: end_date,
      total_commission_records: totalCommission.length,
      total_commission_amount: totalAmount.toFixed(2), // return as string with 2 decimal places
      commissions: totalCommission, // return the records as well
    },
  });
});




exports.deleteTechnicianCommission = factory.deleteOne(TechnicianCommission);