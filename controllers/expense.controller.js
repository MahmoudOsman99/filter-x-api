const { Expense, Technician, TechnicalVisit, User } = require("../models");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { Op } = require("sequelize");

const allowedCategories = [
  "fuel",
  "transport",
  "tools",
  "equipment",
  "salary",
  "rent",
  "inventory_rent",
  "tax",
  "utilities",
  "maintenance",
  "supplies",
  "marketing",
  "other",
];
const allowedStatuses = ["pending", "approved", "rejected", "paid"];

const validateDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : value;
};

const parsePositiveAmount = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(Math.round(amount * 100))) {
    throw new AppError("Expense amount must be a positive value with at most two decimals", 400);
  }
  return (Math.round(amount * 100) / 100).toFixed(2);
};

const validateReferences = async (body) => {
  if (body.technician_id !== undefined) {
    if (body.technician_id == null) {
      // A null reference is valid.
    } else {
    const technicianId = Number(body.technician_id);
    if (!Number.isSafeInteger(technicianId) || technicianId <= 0) {
      throw new AppError("Invalid technician ID", 400);
    }
    if (!(await Technician.findByPk(technicianId))) {
      throw new AppError("Technician not found", 404);
    }
    }
  }
  // if (body.technical_visit_id !== undefined) {
  //   if (body.technical_visit_id == null) {
  //     // A null reference is valid.
  //   } else {
  //   const visitId = Number(body.technical_visit_id);
  //   if (!Number.isSafeInteger(visitId) || visitId <= 0) {
  //     throw new AppError("Invalid technical visit ID", 400);
  //   }
  //   if (!(await TechnicalVisit.findByPk(visitId))) {
  //     throw new AppError("Technical visit not found", 404);
  //   }
  //   }
  // }
};
const ALLOWED_STATUSES = ["pending", "approved", "paid", "rejected"];

exports.createExpense = catchAsync(async (req, res) => {
  const body = req.body || {};
  if (!body.name || !String(body.name).trim()) {
    throw new AppError("Expense name is required", 400);
  }
  if (!body.category || !allowedCategories.includes(body.category)) {
    throw new AppError(
      `Invalid expense category. Allowed: ${allowedCategories.join(", ")}`,
      400
    );
  }

  const expenseDate = validateDate(body.expense_date);
  if (!expenseDate) {
    throw new AppError("Expense date must use YYYY-MM-DD format", 400);
  }

  await validateReferences(body);

  const rawStatus = body.status ? String(body.status).trim().toLowerCase() : "pending";
  const status = ALLOWED_STATUSES.includes(rawStatus) ? rawStatus : "pending";

  const isApprovedOrPaid = status === "approved" || status === "paid";

  const expense = await Expense.create({
    name: String(body.name).trim(),
    category: body.category,
    amount: parsePositiveAmount(body.amount),
    expense_date: expenseDate,
    description: body.description == null ? null : String(body.description),
    technician_id: body.technician_id == null ? null : Number(body.technician_id),
    receipt_url: body.receipt_url == null ? null : String(body.receipt_url),
    status,
    created_by: req.user.id,
    approved_by: isApprovedOrPaid ? req.user.id : null,
    approved_at: isApprovedOrPaid ? new Date() : null,
  });

  res.status(201).json({ status: "success", data: expense });
});
exports.getExpenses = catchAsync(async (req, res) => {
  const where = {};
  if (req.query.category) where.category = req.query.category;
  if (req.query.status) {
    if (!allowedStatuses.includes(req.query.status)) throw new AppError("Invalid expense status", 400);
    where.status = req.query.status;
  }
  if (req.query.technician_id) where.technician_id = Number(req.query.technician_id);
  // if (req.query.technical_visit_id) where.technical_visit_id = Number(req.query.technical_visit_id);
  if (req.query.month) {
    if (!/^\d{4}-\d{2}$/.test(req.query.month)) throw new AppError("Month must use YYYY-MM format", 400);
    const start = `${req.query.month}-01`;
    const endDate = new Date(`${start}T00:00:00.000Z`);
    endDate.setUTCMonth(endDate.getUTCMonth() + 1);
    const end = endDate.toISOString().slice(0, 10);
    where.expense_date = { [Op.gte]: start, [Op.lt]: end };
  } else if (req.query.start_date || req.query.end_date) {
    if (!req.query.start_date || !req.query.end_date) {
      throw new AppError("Both start_date and end_date are required", 400);
    }
    const start = validateDate(req.query.start_date);
    const end = validateDate(req.query.end_date);
    if (!start || !end || start > end) throw new AppError("Invalid expense date range", 400);
    where.expense_date = { [Op.between]: [start, end] };
  }

  const expenses = await Expense.findAll({
    where,
    include: [
      { model: Technician, as: "Technician", attributes: ["id", "name"] },
      // { model: TechnicalVisit, as: "TechnicalVisit", attributes: ["id", "visit_date", "visit_type"] },
      { model: User, as: "CreatedBy", attributes: ["id", "username", "full_name"] },
      { model: User, as: "ApprovedBy", attributes: ["id", "username", "phone", "full_name"] },
    ],
    order: [["expense_date", "DESC"], ["id", "DESC"]],
  });

  res.status(200).json({ status: "success", results: expenses.length, data: expenses });
});

exports.getExpense = catchAsync(async (req, res) => {
  const expense = await Expense.findByPk(req.params.id, {
    include: [
      { model: Technician, as: "Technician", attributes: ["id", "name"] },
      // { model: TechnicalVisit, as: "TechnicalVisit", attributes: ["id", "visit_date", "visit_type"] },
      { model: User, as: "CreatedBy", attributes: ["id", "username", "full_name"] },
      { model: User, as: "ApprovedBy", attributes: ["id", "username", "full_name"] },
    ],
  });
  if (!expense) throw new AppError("Expense not found", 404);
  res.status(200).json({ status: "success", data: expense });
});

exports.updateExpense = catchAsync(async (req, res) => {
  const expense = await Expense.findByPk(req.params.id);
  if (!expense) throw new AppError("Expense not found", 404);
  if (expense.status === "approved" || expense.status === "paid") {
    throw new AppError("Approved or paid expenses cannot be edited", 409);
  }

  const body = req.body || {};
  await validateReferences(body);
  if (body.category !== undefined && !allowedCategories.includes(body.category)) {
    throw new AppError(`Invalid expense category. Allowed: ${allowedCategories.join(", ")}`, 400);
  }
  if (body.expense_date !== undefined) {
    body.expense_date = validateDate(body.expense_date);
    if (!body.expense_date) throw new AppError("Expense date must use YYYY-MM-DD format", 400);
  }
  if (body.amount !== undefined) body.amount = parsePositiveAmount(body.amount);

  const allowedFields = ["name", "category", "amount", "expense_date", "description", "technician_id", "receipt_url"];
  const updates = {};
  allowedFields.forEach((field) => {
    if (body[field] !== undefined) updates[field] = body[field];
  });
  if (updates.name !== undefined && !String(updates.name).trim()) throw new AppError("Expense name is required", 400);
  if (updates.name !== undefined) updates.name = String(updates.name).trim();
  updates.updated_by = req.user.id;

  await expense.update(updates);
  res.status(200).json({ status: "success", data: expense });
});

exports.setExpenseStatus = catchAsync(async (req, res) => {
  const expense = await Expense.findByPk(req.params.id);
  if (!expense) throw new AppError("Expense not found", 404);
  const status = req.body?.status;
  if (!allowedStatuses.includes(status)) throw new AppError("Invalid expense status", 400);

  if (status === "approved" || status === "paid") {
    await expense.update({
      status,
      approved_by: req.user.id,
      approved_at: new Date(),
      updated_by: req.user.id,
    });
  } else {
    await expense.update({
      status,
      approved_by: null,
      approved_at: null,
      updated_by: req.user.id,
    });
  }
  res.status(200).json({ status: "success", data: expense });
});

exports.deleteExpense = catchAsync(async (req, res) => {
  const expense = await Expense.findByPk(req.params.id);
  if (!expense) throw new AppError("Expense not found", 404);
  if (expense.status === "approved" || expense.status === "paid") {
    throw new AppError("Approved or paid expenses cannot be deleted", 409);
  }
  await expense.destroy();
  res.status(204).json({ status: "success", data: null });
});
