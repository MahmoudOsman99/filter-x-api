const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const dueVisitsSequelizeService = require("../services/dueVisits.sequelize.service");

// الحصول على الزيارات المستحقة للشمعات باستخدام Sequelize
exports.getDueCandleVisits = catchAsync(async (req, res, next) => {
  const { customer_id, days_ahead = 0, governorate_id } = req.body;

  const dueVisits = await dueVisitsSequelizeService.getDueCandleVisits({
    customer_id: customer_id ? parseInt(customer_id) : undefined,
    days_ahead: parseInt(days_ahead),
    governorate_id: governorate_id ? parseInt(governorate_id) : undefined
  });

  res.status(200).json({
    status: 'success',
    message: 'تم الحصول على الزيارات المستحقة للشمعات بنجاح',
    results: dueVisits.total_customers,
    data: {
      due_visits: dueVisits.due_visits,
      summary: dueVisits.summary,
      filters_applied: {
        customer_id: customer_id || null,
        days_ahead: parseInt(days_ahead),
        governorate_id: governorate_id || null
      }
    }
  });
});

// الحصول على الأقساط المستحقة باستخدام Sequelize
exports.getDueInstallments = catchAsync(async (req, res, next) => {
  const { customer_id, days_ahead = 0, governorate_id } = req.query;

  const dueInstallments = await dueVisitsSequelizeService.getDueInstallments({
    customer_id: customer_id ? parseInt(customer_id) : undefined,
    days_ahead: parseInt(days_ahead),
    governorate_id: governorate_id ? parseInt(governorate_id) : undefined
  });

  res.status(200).json({
    status: 'success',
    message: 'تم الحصول على الأقساط المستحقة بنجاح',
    results: dueInstallments.total_customers,
    data: {
      due_installments: dueInstallments.due_installments,
      summary: dueInstallments.summary,
      total_overdue_amount: dueInstallments.total_overdue_amount,
      filters_applied: {
        customer_id: customer_id || null,
        days_ahead: parseInt(days_ahead),
        governorate_id: governorate_id || null
      }
    }
  });
});

// الحصول على ملخص شامل للزيارات والأقساط المستحقة
exports.getDueSummary = catchAsync(async (req, res, next) => {
  // const { customer_id, days_ahead = 0, governorate_id } = req.query;
  const { customer_id, days_ahead = 0, governorate_id } = req.body;
  console.log(customer_id);

  const summary = await dueVisitsSequelizeService.getDueSummary({
    customer_id: customer_id ? parseInt(customer_id) : undefined,
    days_ahead: parseInt(days_ahead),
    governorate_id: governorate_id ? parseInt(governorate_id) : undefined
  });

  res.status(200).json({
    status: 'success',
    message: 'تم الحصول على الملخص الشامل بنجاح',
    data: {
      summary: summary.summary,
      due_candle_visits: {
        count: summary.due_candle_visits.length,
        visits: summary.due_candle_visits
      },
      due_installments: {
        count: summary.due_installments.length,
        installments: summary.due_installments
      },
      filters_applied: {
        customer_id: customer_id || null,
        days_ahead: parseInt(days_ahead),
        governorate_id: governorate_id || null
      }
    }
  });
});

// إنشاء زيارة فنية تلقائية للشمعات المستحقة
exports.createAutomaticCandleVisit = catchAsync(async (req, res, next) => {
  const { customer_id, candle_type_id } = req.body;

  // التحقق من صحة البيانات
  if (!customer_id || !candle_type_id) {
    return next(new AppError('customer_id و candle_type_id مطلوبان', 400));
  }

  if (!Number.isInteger(customer_id) || !Number.isInteger(candle_type_id)) {
    return next(new AppError('customer_id و candle_type_id يجب أن يكونا أرقام صحيحة', 400));
  }

  const visit = await dueVisitsSequelizeService.createAutomaticCandleVisit({
    customer_id: parseInt(customer_id),
    candle_type_id: parseInt(candle_type_id)
  });

  res.status(201).json({
    status: 'success',
    message: 'تم إنشاء الزيارة التلقائية بنجاح',
    data: {
      visit: {
        id: visit.id,
        customer_id: visit.customer_id,
        visit_date: visit.visit_date,
        status: visit.status,
        visit_type: visit.visit_type,
        notes: visit.notes
      }
    }
  });
});

// إنشاء تذكير للقسط المستحق
exports.createInstallmentReminder = catchAsync(async (req, res, next) => {
  const { installment_id } = req.body;

  // التحقق من صحة البيانات
  if (!installment_id) {
    return next(new AppError('installment_id مطلوب', 400));
  }

  if (!Number.isInteger(installment_id)) {
    return next(new AppError('installment_id يجب أن يكون رقم صحيح', 400));
  }

  const reminder = await dueVisitsSequelizeService.createInstallmentReminder({
    installment_id: parseInt(installment_id)
  });

  res.status(201).json({
    status: 'success',
    message: 'تم إنشاء التذكير بنجاح',
    data: {
      reminder: {
        installment_id: reminder.installment_id,
        customer_id: reminder.customer_id,
        reminder_date: reminder.reminder_date,
        type: reminder.type,
        message: reminder.message,
        status: reminder.status
      }
    }
  });
});

// دالة مساعدة للحصول على إحصائيات سريعة
exports.getQuickStats = catchAsync(async (req, res, next) => {
  try {
    // الحصول على إحصائيات سريعة بدون فلاتر
    const [candleVisits, installments] = await Promise.all([
      dueVisitsSequelizeService.getDueCandleVisits({ days_ahead: 7 }),
      dueVisitsSequelizeService.getDueInstallments({ days_ahead: 7 })
    ]);

    const stats = {
      candle_visits: {
        total_customers: candleVisits.total_customers,
        overdue: candleVisits.summary.overdue,
        due_this_week: candleVisits.summary.due_this_week
      },
      installments: {
        total_customers: installments.total_customers,
        overdue: installments.summary.overdue,
        total_overdue_amount: installments.total_overdue_amount,
        due_this_week: installments.summary.due_this_week
      },
      generated_at: new Date().toISOString()
    };

    res.status(200).json({
      status: 'success',
      message: 'تم الحصول على الإحصائيات السريعة بنجاح',
      data: stats
    });
  } catch (error) {
    return next(new AppError('خطأ في الحصول على الإحصائيات السريعة', 500));
  }
});

