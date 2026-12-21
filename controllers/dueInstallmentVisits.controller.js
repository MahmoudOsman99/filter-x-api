'use strict';

const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const dueInstallmentVisitsService = require('../services/dueInstallmentVisits.service');

function parseOptionalInt(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const num = Number(value);
  return Number.isInteger(num) ? num : undefined;
}

function parseBoolean(value) {
  return value === true || value === 'true' || value === 1 || value === '1';
}

// الحصول على الأقساط المستحقة (مع دعم التجميع حسب العميل)
exports.getDueInstallments = catchAsync(async (req, res) => {
  const params = { ...req.query, ...req.body };
  const clientId = parseOptionalInt(params.client_id ?? params.Client_id);
  const installmentId = parseOptionalInt(params.installment_id);
  const governorateId = parseOptionalInt(params.governorate_id);
  const daysAhead = Number.isFinite(Number(params.days_ahead)) ? Number(params.days_ahead) : 0;
  const groupByClient = parseBoolean(params.group_by_client);

  const result = await dueInstallmentVisitsService.getDueInstallments({
    client_id: clientId,
    installment_id: installmentId,
    governorate_id: governorateId,
    days_ahead: daysAhead,
    group_by_client: groupByClient,
  });

  res.status(200).json({
    status: 'success',
    message: 'تم الحصول على الأقساط المستحقة بنجاح',
    ...result,
    filters_applied: {
      client_id: clientId ?? null,
      installment_id: installmentId ?? null,
      governorate_id: governorateId ?? null,
      days_ahead: daysAhead,
      group_by_client: groupByClient,
    },
  });
});

// الحصول على سجل الأقساط المُحصلة
exports.getCollectedInstallments = catchAsync(async (req, res) => {
  const params = { ...req.query, ...req.body };
  const clientId = parseOptionalInt(params.client_id ?? params.Client_id);
  const installmentId = parseOptionalInt(params.installment_id);
  const governorateId = parseOptionalInt(params.governorate_id);
  const limit = parseOptionalInt(params.limit) ?? 100;

  const result = await dueInstallmentVisitsService.getCollectedInstallments({
    client_id: clientId,
    installment_id: installmentId,
    governorate_id: governorateId,
    limit,
  });

  res.status(200).json({
    status: 'success',
    message: 'تم الحصول على سجل الأقساط المُحصلة بنجاح',
    ...result,
  });
});

// الحصول على ملخص شامل للزيارات والأقساط المستحقة
exports.getDueSummary = catchAsync(async (req, res) => {
  const params = { ...req.query, ...req.body };
  const clientId = parseOptionalInt(params.client_id ?? params.Client_id);
  const governorateId = parseOptionalInt(params.governorate_id);
  const daysAhead = Number.isFinite(Number(params.days_ahead)) ? Number(params.days_ahead) : 0;

  const summary = await dueInstallmentVisitsService.getDueSummary({
    client_id: clientId,
    governorate_id: governorateId,
    days_ahead: daysAhead,
  });

  res.status(200).json({
    status: 'success',
    message: 'تم الحصول على الملخص الشامل بنجاح',
    data: {
      summary: summary.summary,
      due_candle_visits: {
        count: summary.due_candle_visits.length,
        visits: summary.due_candle_visits,
      },
      due_installments: {
        count: summary.due_installments.length,
        installments: summary.due_installments,
      },
      filters_applied: {
        client_id: clientId ?? null,
        days_ahead: daysAhead,
        governorate_id: governorateId ?? null,
      },
    },
  });
});

// إنشاء تذكير للقسط المستحق
exports.createInstallmentReminder = catchAsync(async (req, res, next) => {
  const params = { ...req.query, ...req.body };
  const installmentId = Number(params.installment_id);

  if (!params.installment_id) {
    return next(new AppError('installment_id مطلوب', 400));
  }
  if (!Number.isInteger(installmentId) || installmentId <= 0) {
    return next(new AppError('installment_id يجب أن يكون رقم صحيح موجب', 400));
  }

  const reminder = await dueInstallmentVisitsService.createInstallmentReminder({
    installment_id: installmentId,
  });

  res.status(201).json({
    status: 'success',
    message: 'تم إنشاء التذكير بنجاح',
    data: { reminder },
  });
});

// إحصائيات سريعة
exports.getQuickStats = catchAsync(async (req, res) => {
  const params = { ...req.query, ...req.body };
  const daysAhead = Number.isFinite(Number(params.days_ahead)) ? Number(params.days_ahead) : 7;

  const [candleVisits, installments] = await Promise.all([
    dueInstallmentVisitsService.getDueCandleVisits({ days_ahead: daysAhead }),
    dueInstallmentVisitsService.getDueInstallments({ days_ahead: daysAhead, group_by_client: false }),
  ]);

  const stats = {
    candle_visits: {
      total_clients: candleVisits.total_clients,
      overdue: candleVisits.summary.overdue,
      due_this_week: candleVisits.summary.due_this_week,
    },
    installments: {
      total_clients: installments.total_clients,
      overdue: installments.summary.overdue,
      total_overdue_amount: installments.total_overdue_amount,
      due_this_week: installments.summary.due_this_week,
    },
    generated_at: new Date().toISOString(),
  };

  res.status(200).json({
    status: 'success',
    message: 'تم الحصول على الإحصائيات السريعة بنجاح',
    data: stats,
  });
});