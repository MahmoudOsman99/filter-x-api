const { Op, literal } = require("sequelize");
const { sequelize } = require("../models");
const { 
  TechnicalVisit, 
  VisitDetail, 
  Customer, 
  CandleType, 
  Installment, 
  InstallmentPayment,
  Governorate 
} = require("../models");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const dueVisitsService = require("../services/dueVisits.service");

// الحصول على الزيارات المستحقة للشمعات
exports.getDueCandleVisits = catchAsync(async (req, res, next) => {
  const { customer_id, days_ahead = 0, governorate_id } = req.query;

  const dueVisits = await dueVisitsService.getDueCandleVisits({
    customer_id,
    days_ahead: parseInt(days_ahead),
    governorate_id
  });

  res.status(200).json({
    success: true,
    data: dueVisits
  });
});

// الحصول على الأقساط المستحقة
exports.getDueInstallments = catchAsync(async (req, res, next) => {
  const { customer_id, days_ahead = 0, governorate_id } = req.query;

  const dueInstallments = await dueVisitsService.getDueInstallments({
    customer_id,
    days_ahead: parseInt(days_ahead),
    governorate_id
  });

  res.status(200).json({
    success: true,
    data: dueInstallments
  });
});

// الحصول على ملخص شامل للزيارات والأقساط المستحقة
exports.getDueSummary = catchAsync(async (req, res, next) => {
  const { customer_id, days_ahead = 0, governorate_id } = req.query;

  const summary = await dueVisitsService.getDueSummary({
    customer_id,
    days_ahead: parseInt(days_ahead),
    governorate_id
  });

  res.status(200).json({
    success: true,
    data: summary
  });
});

// إنشاء زيارة فنية تلقائية للشمعات المستحقة
exports.createAutomaticCandleVisit = catchAsync(async (req, res, next) => {
  const { customer_id, candle_type_id } = req.body;

  if (!customer_id || !candle_type_id) {
    return next(new AppError('customer_id و candle_type_id مطلوبان', 400));
  }

  const visit = await dueVisitsService.createAutomaticCandleVisit({
    customer_id,
    candle_type_id
  });

  res.status(201).json({
    success: true,
    data: {
      visit
    }
  });
});

// إنشاء تذكير للقسط المستحق
exports.createInstallmentReminder = catchAsync(async (req, res, next) => {
  const { installment_id } = req.body;

  if (!installment_id) {
    return next(new AppError('installment_id مطلوب', 400));
  }

  const reminder = await dueVisitsService.createInstallmentReminder({
    installment_id
  });

  res.status(201).json({
    success: true,
    data: {
      reminder
    }
  });
});

