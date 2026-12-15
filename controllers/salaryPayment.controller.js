const { SalaryPayment, User } = require("../models");
const salaryPaymentService = require("../services/salaryPayment.service");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

exports.createSalaryPayment = catchAsync(async (req, res) => {
  if (!req.user || !req.user.id) {
    throw new AppError("Authentication is required", 401);
  }

  const body = req.body || {};
  const payment = await salaryPaymentService.recordSalaryPayment({
    userId: body.user_id,
    salaryPeriod: body.salary_period,
    amount: body.amount,
    paidAt: body.paid_at,
    paidBy: req.user,
    notes: body.notes,
  });

  res.status(201).json({
    status: "success",
    data: payment,
  });
});

exports.getSalaryPayments = catchAsync(async (req, res) => {
  const where = {};
  if (req.query.user_id !== undefined) {
    const userId = Number(req.query.user_id);
    if (!Number.isSafeInteger(userId) || userId <= 0) {
      throw new AppError("Invalid user ID", 400);
    }
    where.user_id = userId;
  }
  if (req.query.salary_period !== undefined) {
    const period = String(req.query.salary_period);
    const month = Number(period.slice(5, 7));
    if (!/^\d{4}-\d{2}$/.test(period) || month < 1 || month > 12) {
      throw new AppError("Salary period must use YYYY-MM format", 400);
    }
    where.salary_period = `${period}-01`;
  }

  const payments = await SalaryPayment.findAll({
    where,
    include: [
      { model: User, as: "Employee", attributes: ["id", "username", "full_name", "role"] },
      { model: User, as: "PaidBy", attributes: ["id", "username", "full_name"] },
    ],
    order: [["paid_at", "DESC"]],
    limit: 100,
  });

  res.status(200).json({
    status: "success",
    results: payments.length,
    data: payments,
  });
});
