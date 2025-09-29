
const { TechnicianCommission, Technician, VisitDetail, User } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const e = require("express");
const AppError = require("../utils/appError");
const technicianCommissionsService = require("../services/commission.service");
const { Op, literal } = require("sequelize");
// const { fn, col, literal } = require('sequelize');

exports.getAllTechnicianCommissions = catchAsync(async (req, res, next) => {
  let filter = {};
  if (req.body.technician_id) filter.technician_id = req.body.technician_id;
  if (req.body.is_paid !== undefined) filter.is_paid = req.body.is_paid;
  // create filter for all or any field send in the model and make it dynamic
  // Object.keys(TechnicianCommission.rawAttributes).forEach((key) => {
  //   if (req.body[key] !== undefined) filter[key] = req.body[key];
  // });
  Object.keys(TechnicianCommission.getAttributes()).forEach((key) => {
    if (req.body[key] !== undefined) filter[key] = req.body[key];
  });

  const commissions = await TechnicianCommission.findAll({
    where: filter,
    include: [
      { model: Technician, attributes: { exclude: ['salary', 'total_commission', 'paid_commission', 'national_id'] } },
      { model: VisitDetail },
      { model: User, attributes: ['id', 'full_name', 'role', 'is_active'] },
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
  if (!filter.commission_amount) {
    return next(new AppError("Commission amount is required", 400));
  }
  if (!filter.commission_date) {
    filter.commission_date = new Date();
  }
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

  // if the filter has no fields to update, return error
  if (Object.keys(filter).length === 0) {
    return next(new AppError("No valid fields provided for update", 400));
  }

  Object.keys(TechnicianCommission.getAttributes()).forEach((key) => {
    if (req.body[key] !== undefined) filter[key] = req.body[key];
  });
  // Prevent updating is_paid, paid_date, paid_amount, paid_by through this route
  if (filter.is_paid !== undefined) delete filter.is_paid;
  if (filter.paid_date !== undefined) delete filter.paid_date;
  if (filter.paid_amount !== undefined) delete filter.paid_amount;
  if (filter.paid_by !== undefined) delete filter.paid_by;

  //

  // if user tries to update technician_id, check if the technician exists
  if (filter.technician_id) {
    const technician = await Technician.findByPk(filter.technician_id);
    if (!technician) {
      return next(new AppError("Technician not found", 404));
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
  let filter = {};
  // make the filter for variable fields
  Object.keys(TechnicianCommission.getAttributes()).forEach((key) => {
    if (req.body[key] !== undefined) filter[key] = req.body[key];
  });
  // Validate commission ID
  if (!req.params.id || isNaN(req.params.id)) {
    return next(new AppError("Invalid commission ID", 400));
  }
  // Validate paidByUserId
  if (!req.user || !req.user.id) {
    return next(new AppError("Invalid paid by user ID", 400));
  }
  const paidByUserId = req.user.id;
  // check if paidByUserId exists
  const paidByUser = await User.findByPk(paidByUserId);
  if (!paidByUser) {
    return next(new AppError("Paid by user not found", 404));
  }
  // check if commission exists
  const commission = await TechnicianCommission.findByPk(req.params.id);
  if (!commission) {
    return next(new AppError("No commission found with that ID", 404));
  }
  // check if the filter has any other fields to update except is_paid, paid_date, paid_amount, paid_by
  // if (filter.is_paid !== undefined) delete filter.is_paid;
  // if (filter.paid_date !== undefined) delete filter.paid_date;
  // if (filter.paid_amount !== undefined) delete filter.paid_amount;
  // if (filter.paid_by !== undefined) delete filter.paid_by;

  // if (commission.is_paid) {
  //   return next(new AppError("Commission is already marked as paid", 400));
  // }
  // using the service to mark as paid
  // await technicianCommissionsService.markCommissionAsPaid(commission.id, req.user.id);

  // make is_paid true if paid_amount is equal to commission_amount
  if (commission.paid_amount && parseFloat(commission.paid_amount) >= parseFloat(commission.commission_amount)) {
    commission.is_paid = true;
  }
  // Mark as paid
  // commission.is_paid = true;
  commission.paid_date = filter.paid_date || new Date();
  commission.paid_amount = filter.paid_amount || commission.commission_amount;
  commission.paid_by = paidByUserId;

  // check if filter has any other fields to update
  if (Object.keys(filter).length > 0) {
    await commission.update(filter);
  }

  // Save the updated commission
  await commission.save();

  res.status(200).json({
    status: "success",
    data: commission,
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
  let techniciansCommissions = await TechnicianCommission.findAll({
    attributes: [
      'technician_id',
      [TechnicianCommission.sequelize.fn('SUM', TechnicianCommission.sequelize.col('commission_amount')), 'total_commission_amount'],
      [TechnicianCommission.sequelize.fn('SUM', TechnicianCommission.sequelize.col('paid_amount')), 'total_paid_amount'],
      // total unpaid amount is total commission - total paid amount
      [literal('SUM(commission_amount) - SUM(paid_amount)'), 'total_unpaid_amount'],
      // [TechnicianCommission.sequelize.fn('SUM', TechnicianCommission.sequelize.col('commission_amount')), 'total_unpaid_amount'],
      // [TechnicianCommission.sequelize.fn('COUNT', TechnicianCommission.sequelize.col('id')), 'total_commission_records'],
    ],
    group: ['technician_id'],
    include: [
      { model: Technician, attributes: { exclude: ['salary'] } },
    ],
  });

  if (!techniciansCommissions || techniciansCommissions.length === 0) {
    return res.status(200).json({
      status: "success",
      data: {
        message: "No commissions found",
        total_technicians: 0,
      },
    });
  }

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