const { sequelize, SalaryPayment, User, Technician } = require("../models");
const AppError = require("../utils/appError");
const { roles } = require("../config/roles");

const moneyToCents = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(Math.round(amount * 100))
    || Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-7) {
    throw new AppError("Payment amount must be a positive value with at most two decimals", 400);
  }
  return Math.round(amount * 100);
};

const normalizeSalaryPeriod = (value) => {
  const match = /^(\d{4})-(\d{2})$/.exec(String(value || ""));
  if (!match || Number(match[2]) < 1 || Number(match[2]) > 12) {
    throw new AppError("Salary period must use YYYY-MM format", 400);
  }
  return `${match[1]}-${match[2]}-01`;
};

const getBaseSalary = async (user, transaction) => {
  if (user.role === roles.TECHNICIAN) {
    const technician = await Technician.findOne({
      where: { user_id: user.id },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!technician) throw new AppError("Technician profile not found", 404);
    return Number(technician.salary);
  }
  return Number(user.salary);
};

exports.recordSalaryPayment = async ({ userId, salaryPeriod, amount, paidAt, paidBy, notes }) => {
  const parsedUserId = Number(userId);
  if (!Number.isSafeInteger(parsedUserId) || parsedUserId <= 0) {
    throw new AppError("A valid staff user ID is required", 400);
  }
  const period = normalizeSalaryPeriod(salaryPeriod);
  const paymentCents = moneyToCents(amount);
  const paymentDate = paidAt ? new Date(paidAt) : new Date();
  if (Number.isNaN(paymentDate.getTime())) {
    throw new AppError("Invalid payment date", 400);
  }
  if (notes != null && typeof notes !== "string") {
    throw new AppError("Payment notes must be a string", 400);
  }

  return sequelize.transaction(async (transaction) => {
    const user = await User.findByPk(parsedUserId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!user) throw new AppError("Staff member not found", 404);
    if (![roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN].includes(user.role)) {
      throw new AppError("Salary payments are only available for staff accounts", 400);
    }

    const salaryCents = Math.round((await getBaseSalary(user, transaction)) * 100);
    if (!Number.isSafeInteger(salaryCents) || salaryCents <= 0) {
      throw new AppError("A positive base salary must be configured before recording payment", 400);
    }

    const alreadyPaid = await SalaryPayment.sum("amount", {
      where: { user_id: user.id, salary_period: period },
      transaction,
    });
    const alreadyPaidCents = Math.round(Number(alreadyPaid || 0) * 100);
    if (alreadyPaidCents + paymentCents > salaryCents) {
      throw new AppError("Payment exceeds the remaining salary for this period", 400);
    }

    return SalaryPayment.create(
      {
        user_id: user.id,
        user_name: user.full_name,
        user_role: user.role,
        salary_period: period,
        amount: (paymentCents / 100).toFixed(2),
        paid_at: paymentDate,
        paid_by: paidBy.id,
        paid_by_name: paidBy.full_name || paidBy.username || String(paidBy.id),
        notes: notes || null,
      },
      { transaction }
    );
  });
};
