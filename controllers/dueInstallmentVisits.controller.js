const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
// const dueInstallmentVisitsService = require("../services/dueInstallmentVisits.service");
const { Installment, Customer, Filter, InstallmentPayment } = require("../models");

// الحصول على الأقساط المستحقة باستخدام Sequelize
exports.getDueInstallments = catchAsync(async (req, res, next) => {
  const { customer_id, installment_id } = req.body;

  let customerInclude = {
    model: Customer,
    as: "Customer",
    required: false,
  };
  if (customer_id) {
    customerInclude.where = { id: customer_id };
    customerInclude.required = true;
  }

  const dueInstallments = await Installment.findAll({
    where: {
      status: "active",
      remaining_amount: { [Op.gt]: 0 },
    },
    // include: [
    //   {
    //     model: InstallmentPayment,
    //     as: "TechnicalVisit", // يجب أن يتطابق هذا مع الـ alias في VisitDetail.belongsTo(TechnicalVisit, { foreignKey: "visit_id", as: "TechnicalVisit" });
    //     attributes: ["id", "visit_date", "visit_notes"],
    //     required: true,
    //     include: [customerInclude],
    //   },
      // {
      //   model: CandleType,
      //   as: "CandleType", // يجب أن يتطابق هذا مع الـ alias في VisitDetail.belongsTo(CandleType, { foreignKey: "candle_type_id", as: "CandleType" });
      //   attributes: [
      //     "id",
      //     "name",
      //     "position",
      //     "origin_country",
      //     "replacement_months",
      //     "selling_price",
      //     "description",
      //     "current_stock",
      //   ],
      // },
    // ],
    // attributes: [
    //   "id",
    //   "visit_id",
    //   "item_type",
    //   "candle_type_id",
    //   "item_name",
    //   "last_changed_date",
    //   "next_replace_date",
    //   "quantity",
    //   "unit_price",
    //   "total_price",
    //   "notes",
    //   "is_replaced",
    //   "updated_at",
    // ],
    // order: [["next_replace_date", "ASC"]],
  });

  res.status(200).json({
    status: "success",
    message: "تم الحصول على الأقساط المستحقة بنجاح",
    data: dueInstallments,
    // results: dueInstallments.total_customers,
    // data: {
      // due_installments: dueInstallments.due_installments,
      // summary: dueInstallments.summary,
      // total_overdue_amount: dueInstallments.total_overdue_amount,
      // filters_applied: {
      //   customer_id: customer_id || null,
      //   days_ahead: parseInt(days_ahead),
      //   governorate_id: governorate_id || null
      // }
    // },
  });
});

// // الحصول على الأقساط المستحقة باستخدام Sequelize
// exports.getCollectedInstallments = catchAsync(async (req, res, next) => {
//   const { customer_id, installment_id, } = req.query;

//   const dueInstallments = await dueInstallmentVisitsService.getCollectedInstallments({
//     customer_id: customer_id ? parseInt(customer_id) : undefined,
//     installment_id: parseInt(installment_id),
//   });

//   res.status(200).json({
//     status: 'success',
//     message: 'تم الحصول على سجل الأقساط المُحصلة بنجاح',
//     results: dueInstallments.total_customers,
//     data: {
//       // due_installments: dueInstallments.due_installments,
//       // summary: dueInstallments.summary,
//       // total_overdue_amount: dueInstallments.total_overdue_amount,
//       // filters_applied: {
//       //   customer_id: customer_id || null,
//       //   days_ahead: parseInt(days_ahead),
//       //   governorate_id: governorate_id || null
//       // }
//     }
//   });
// });

exports.getCollectedInstallments = catchAsync(async (req, res, net) => {
  const { customer_id, installment_id, governorate_id } = req.body;

  try {
    // بناء شروط العميل
    let customerInclude = {
      model: Customer,
      as: "Customer",
      attributes: ["id", "name", "cardNumber"],
      required: false,
    };
    // بناء شروط المحافظة
    let governorateInclude = {
      model: Governorate,
      as: "Governorate",
      attributes: ["name"],
      required: false,
    };
    // Build installment condition
    let installmentInclude = {
      model: Installment,
      as: "Installment",
      // attributes: ['name'],
      required: false,
    };

    if (customer_id) {
      customerInclude.where = { id: customer_id };
      customerInclude.required = true;
    }

    if (installment_id) {
      installmentInclude.where = { id: installment_id };
      installmentInclude.required = true;
    }

    // الاستعلام باستخدام Sequelize
    const installments = await Installment.findAll({
      where: {
        status: "active",
        remaining_amount: { [Op.gt]: 0 },
      },
      include: [
        {
          model: Customer,
          as: "Customer",
          attributes: ["id", "name", "phone", "address"],
          where: customerWhere,
          required: true,
          include: [governorateInclude],
        },
        {
          model: InstallmentPayment,
          as: "InstallmentPayments",
          attributes: ["payment_date"],
          required: false,
        },
      ],
      attributes: [
        "id",
        "customer_id",
        "total_amount",
        "monthly_payment",
        "remaining_amount",
        "start_date",
      ],
      order: [["start_date", "ASC"]],
    });

    res.status(200).json({
      count: installments.length,
      data: installments,
    });
  } catch (error) {
    logger.error("Error in getDueInstallments (Sequelize):", error);
    throw new AppError("خطأ في الحصول على الأقساط المستحقة", 500);
  }
});

// exports.getDueInstallments = catchAsync(async (req, res, next) => {
//   // الحصول على الأقساط المستحقة باستخدام Sequelize
//   const { customer_id, installment_id } = req.body;

//   try {
//     // بناء شروط العميل
//     let customerInclude = {
//       model: Customer,
//       as: "Customer",
//       required: false,
//     };
//     if (customer_id) {
//      customerInclude.where = { id: customer_id } ;
//      customerInclude.required = true;
//     }
//     // let filterInclude = {
//     //   model: Filter,
//     //   as: "Filter",
//     //   required: false,
//     // };
//     // if (filter_id) {
//     //   filterInclude.where = { id: customer_id } ;
//     //   filterInclude.required = true;
//     // }

//     // بناء شروط المحافظة
//     let governorateInclude = {
//       model: Governorate,
//       as: "Governorate",
//       attributes: ["name"],
//       required: false,
//     };

//     if (governorate_id) {
//       governorateInclude.where = { id: governorate_id };
//       governorateInclude.required = true;
//     }

//  res.status(200).json({
//       status: 'success',
//       message: 'تم الحصول على الملخص الشامل بنجاح',
//       data: {
//         "Ok modification": true,
//       }
//     });
// الاستعلام باستخدام Sequelize
// const installments = await Installment.findAll({
//   where: {
//     status: "active",
//     remaining_amount: { [Op.gt]: 0 },
//   },
//   include: [
//     {
//       model: Customer,
//       as: "Customer",
//       attributes: ["id", "name", "phone", "address"],
//       where: customerWhere,
//       required: true,
//       include: [governorateInclude],
//     },
//     {
//       model: InstallmentPayment,
//       as: "InstallmentPayments",
//       attributes: ["payment_date"],
//       required: false,
//     },
//   ],
//   attributes: [
//     "id",
//     "customer_id",
//     "total_amount",
//     "monthly_payment",
//     "remaining_amount",
//     "start_date",
//   ],
//   order: [["start_date", "ASC"]],
// });
// res.status(200).json({
//   status: 'success',
//   message: 'تم الحصول على الملخص الشامل بنجاح',
//   data: {
//     "Ok modification": true,
//   }
// });
// // معالجة النتائج لحساب التواريخ المستحقة
// const processedResults = installments
//   .map((installment) => {
//     const payments = installment.InstallmentPayments || [];
//     const lastPaymentDate =
//       payments.length > 0
//         ? new Date(
//             Math.max(...payments.map((p) => new Date(p.payment_date)))
//           )
//         : new Date(installment.start_date);

//     // حساب تاريخ القسط التالي
//     const nextDueDate = new Date(lastPaymentDate);
//     nextDueDate.setMonth(nextDueDate.getMonth() + 1);

//     // حساب الأيام المتأخرة
//     const today = new Date();
//     const daysOverdue = Math.floor(
//       (today - nextDueDate) / (1000 * 60 * 60 * 24)
//     );

//     // التحقق من أن القسط ضمن النطاق المطلوب
//     const maxDueDate = new Date();
//     maxDueDate.setDate(maxDueDate.getDate() + days_ahead);

//     if (nextDueDate <= maxDueDate) {
//       return {
//         installment_id: installment.id,
//         customer_id: installment.customer_id,
//         customer_name: installment.Customer.name,
//         customer_phone: installment.Customer.phone,
//         customer_address: installment.Customer.address,
//         governorate_name: installment.Customer.Governorate?.name || null,
//         total_amount: parseFloat(installment.total_amount),
//         monthly_payment: parseFloat(installment.monthly_payment),
//         remaining_amount: parseFloat(installment.remaining_amount),
//         start_date: installment.start_date,
//         last_payment_date: lastPaymentDate.toISOString().split("T")[0],
//         next_due_date: nextDueDate.toISOString().split("T")[0],
//         days_overdue: daysOverdue,
//         overdue_amount:
//           daysOverdue > 0 ? parseFloat(installment.monthly_payment) : 0,
//       };
//     }
//     return null;
//   })
//   .filter(Boolean);

// return this._processInstallmentsResults(processedResults);

//   } catch (error) {
//     logger.error("Error in getDueInstallments (Sequelize):", error);
//     throw new AppError("خطأ في الحصول على الأقساط المستحقة", 500);
//   }
// });

// الحصول على ملخص شامل للزيارات والأقساط المستحقة
exports.getDueSummary = catchAsync(async (req, res, next) => {
  const { customer_id, days_ahead = 0, governorate_id } = req.query;
  console.log(customer_id);

  const summary = await dueInstallmentVisitsService.getDueSummary({
    customer_id: customer_id ? parseInt(customer_id) : undefined,
    days_ahead: parseInt(days_ahead),
    governorate_id: governorate_id ? parseInt(governorate_id) : undefined,
  });

  res.status(200).json({
    status: "success",
    message: "تم الحصول على الملخص الشامل بنجاح",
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
        customer_id: customer_id || null,
        days_ahead: parseInt(days_ahead),
        governorate_id: governorate_id || null,
      },
    },
  });
});

// إنشاء تذكير للقسط المستحق
exports.createInstallmentReminder = catchAsync(async (req, res, next) => {
  const { installment_id } = req.body;

  // التحقق من صحة البيانات
  if (!installment_id) {
    return next(new AppError("installment_id مطلوب", 400));
  }

  if (!Number.isInteger(installment_id)) {
    return next(new AppError("installment_id يجب أن يكون رقم صحيح", 400));
  }

  const reminder = await dueInstallmentVisitsService.createInstallmentReminder({
    installment_id: parseInt(installment_id),
  });

  res.status(201).json({
    status: "success",
    message: "تم إنشاء التذكير بنجاح",
    data: {
      reminder: {
        installment_id: reminder.installment_id,
        customer_id: reminder.customer_id,
        reminder_date: reminder.reminder_date,
        type: reminder.type,
        message: reminder.message,
        status: reminder.status,
      },
    },
  });
});

// دالة مساعدة للحصول على إحصائيات سريعة
exports.getQuickStats = catchAsync(async (req, res, next) => {
  try {
    // الحصول على إحصائيات سريعة بدون فلاتر
    const [candleVisits, installments] = await Promise.all([
      dueInstallmentVisitsService.getDueCandleVisits({ days_ahead: 7 }),
      dueInstallmentVisitsService.getDueInstallments({ days_ahead: 7 }),
    ]);

    const stats = {
      candle_visits: {
        total_customers: candleVisits.total_customers,
        overdue: candleVisits.summary.overdue,
        due_this_week: candleVisits.summary.due_this_week,
      },
      installments: {
        total_customers: installments.total_customers,
        overdue: installments.summary.overdue,
        total_overdue_amount: installments.total_overdue_amount,
        due_this_week: installments.summary.due_this_week,
      },
      generated_at: new Date().toISOString(),
    };

    res.status(200).json({
      status: "success",
      message: "تم الحصول على الإحصائيات السريعة بنجاح",
      data: stats,
    });
  } catch (error) {
    return next(new AppError("خطأ في الحصول على الإحصائيات السريعة", 500));
  }
});
