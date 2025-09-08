// const { Op, literal } = require("sequelize");
// const { sequelize } = require("../models");
// const { 
//   TechnicalVisit, 
//   VisitDetail, 
//   Customer, 
//   CandleType, 
//   Installment, 
//   InstallmentPayment,
//   Governorate 
// } = require("../models");
// const catchAsync = require("../utils/catchAsync");
// const AppError = require("../utils/appError");
// const dueVisitsService = require("../services/dueVisits.service");

// // الحصول على الزيارات المستحقة للشمعات
// exports.getDueCandleVisits = catchAsync(async (req, res, next) => {
//   const { customer_id, days_ahead = 0, governorate_id } = req.query;

//   const dueVisits = await dueVisitsService.getDueCandleVisits({
//     customer_id,
//     days_ahead: parseInt(days_ahead),
//     governorate_id
//   });

//   res.status(200).json({
//     success: true,
//     data: dueVisits
//   });
// });

// // الحصول على الأقساط المستحقة
// exports.getDueInstallments = catchAsync(async (req, res, next) => {
//   const { customer_id, days_ahead = 0, governorate_id } = req.query;

//   const dueInstallments = await dueVisitsService.getDueInstallments({
//     customer_id,
//     days_ahead: parseInt(days_ahead),
//     governorate_id
//   });

//   res.status(200).json({
//     success: true,
//     data: dueInstallments
//   });
// });

// // الحصول على ملخص شامل للزيارات والأقساط المستحقة
// exports.getDueSummary = catchAsync(async (req, res, next) => {
//   const { customer_id, days_ahead = 0, governorate_id } = req.query;

//   const summary = await dueVisitsService.getDueSummary({
//     customer_id,
//     days_ahead: parseInt(days_ahead),
//     governorate_id
//   });

//   res.status(200).json({
//     success: true,
//     data: summary
//   });
// });

// // إنشاء زيارة فنية تلقائية للشمعات المستحقة
// exports.createAutomaticCandleVisit = catchAsync(async (req, res, next) => {
//   const { customer_id, candle_type_id } = req.body;

//   if (!customer_id || !candle_type_id) {
//     return next(new AppError('customer_id و candle_type_id مطلوبان', 400));
//   }

//   const visit = await dueVisitsService.createAutomaticCandleVisit({
//     customer_id,
//     candle_type_id
//   });

//   res.status(201).json({
//     success: true,
//     data: {
//       visit
//     }
//   });
// });

// // إنشاء تذكير للقسط المستحق
// exports.createInstallmentReminder = catchAsync(async (req, res, next) => {
//   const { installment_id } = req.body;

//   if (!installment_id) {
//     return next(new AppError('installment_id مطلوب', 400));
//   }

//   const reminder = await dueVisitsService.createInstallmentReminder({
//     installment_id
//   });

//   res.status(201).json({
//     success: true,
//     data: {
//       reminder
//     }
//   });
// });



const { Op } = require("sequelize");
const {
  TechnicalVisit,
  VisitDetail,
  Customer,
  CandleType,
  Governorate, // تأكد من استيراد Governorate إذا لم يكن مستوردًا بالفعل
} = require("../models"); // تأكد من أن المسار صحيح لاستيراد النماذج الخاصة بك
const catchAsync = require("../utils/catchAsync");

exports.getDueCandleVisits = catchAsync(async (req, res, next) => {
  const { customer_id, days_ahead = 0, governorate_id } = req.body;

  var today = new Date();
  today.setHours(23, 59, 59, 999); // لضمان المقارنة بالتاريخ فقط (بداية اليوم)

  try {
    let customerInclude = {
      model: Customer,
      as: "Customer",
      attributes: ["id", "name", "phone", "address"],
      required: true,
      include: {
        model: Governorate,
        as: "Governorate",
        attributes: ["name"],
        required: false,
      },
    };

    if (customer_id) {
      customerInclude.where = { id: customer_id };
    }

    if (governorate_id) {
      customerInclude.include.where = { id: governorate_id };
      customerInclude.include.required = true;
    }
    if (days_ahead || days_ahead != 0) {
      // console.log(days_ahead);
      const futureDate = new Date(today);
      futureDate.setDate(today.getDate() + days_ahead);
      today = futureDate;
      // console.log(futureDate);
    }

    const results = await VisitDetail.findAll({
      where: {
        item_type: "candle", // للتأكد من أننا نبحث عن الشمعات فقط
        is_replaced: false,
        next_replace_date: {
          [Op.lte]: today,
        },
      },
      include: [
        {
          model: TechnicalVisit,
          as: "TechnicalVisit", // يجب أن يتطابق هذا مع الـ alias في VisitDetail.belongsTo(TechnicalVisit, { foreignKey: "visit_id", as: "TechnicalVisit" });
          attributes: ["id", "visit_date", "visit_notes"],
          required: true,
          include: [customerInclude],
        },
        {
          model: CandleType,
          as: "CandleType", // يجب أن يتطابق هذا مع الـ alias في VisitDetail.belongsTo(CandleType, { foreignKey: "candle_type_id", as: "CandleType" });
          attributes: [
            "id",
            "name",
            "position",
            "origin_country",
            "replacement_months",
            "selling_price",
            "description",
            "current_stock",
          ],
        },
      ],
      attributes: [
        "id",
        "visit_id",
        "item_type",
        "candle_type_id",
        "item_name",
        "last_changed_date",
        "next_replace_date",
        "quantity",
        "unit_price",
        "total_price",
        "notes",
        "is_replaced",
        "updated_at",
      ],
      order: [["next_replace_date", "ASC"]],
      raw: true, // احتفظ بها false إذا كنت تريد الوصول إلى البيانات المتضمنة ككائنات Sequelize
      nest: true, // احتفظ بها true لتنظيم البيانات المتضمنة في كائنات متداخلة
    });
    console.log(results);
    res.status(200).json({
      count: results.length,
      data: results,
    });
  } catch (error) {
    console.error("Error in getDueCandleVisits (Sequelize):", error);
    throw new AppError("خطأ في الحصول على الزيارات المستحقة للشمعات", 500);
  }
});

exports.getDoneCandleVisits = catchAsync(async (req, res, next) => {
  const { customer_id, days_ahead = 0, governorate_id } = req.body;

  var today = new Date();
  today.setHours(23, 59, 59, 999); // لضمان المقارنة بالتاريخ فقط (بداية اليوم)

  try {
    let customerInclude = {
      model: Customer,
      as: "Customer",
      attributes: ["id", "name", "phone", "address"],
      required: true,
      include: {
        model: Governorate,
        as: "Governorate",
        attributes: ["name"],
        required: false,
      },
    };

    if (customer_id) {
      customerInclude.where = { id: customer_id };
    }

    if (governorate_id) {
      customerInclude.include.where = { id: governorate_id };
      customerInclude.include.required = true;
    }
    if (days_ahead || days_ahead != 0) {
      // console.log(days_ahead);
      const futureDate = new Date(today);
      futureDate.setDate(today.getDate() + days_ahead);
      today = futureDate;
      // console.log(futureDate);
    }

    const results = await VisitDetail.findAll({
      where: {
        item_type: "candle", // للتأكد من أننا نبحث عن الشمعات فقط
        is_replaced: true,
        next_replace_date: {
          [Op.lte]: today,
        },
      },
      include: [
        {
          model: TechnicalVisit,
          as: "TechnicalVisit", // يجب أن يتطابق هذا مع الـ alias في VisitDetail.belongsTo(TechnicalVisit, { foreignKey: "visit_id", as: "TechnicalVisit" });
          attributes: ["id", "visit_date", "visit_notes"],
          required: true,
          include: [customerInclude],
        },
        {
          model: CandleType,
          as: "CandleType", // يجب أن يتطابق هذا مع الـ alias في VisitDetail.belongsTo(CandleType, { foreignKey: "candle_type_id", as: "CandleType" });
          attributes: [
            "id",
            "name",
            "position",
            "origin_country",
            "replacement_months",
            "selling_price",
            "description",
            "current_stock",
          ],
        },
      ],
      attributes: [
        "id",
        "visit_id",
        "item_type",
        "candle_type_id",
        "item_name",
        "last_changed_date",
        "next_replace_date",
        "quantity",
        "unit_price",
        "total_price",
        "notes",
        "is_replaced",
        "updated_at",
      ],
      order: [["next_replace_date", "ASC"]],
      raw: true, // احتفظ بها false إذا كنت تريد الوصول إلى البيانات المتضمنة ككائنات Sequelize
      nest: true, // احتفظ بها true لتنظيم البيانات المتضمنة في كائنات متداخلة
    });
    console.log(results);
    res.status(200).json({
      count: results.length,
      data: results,
    });
  } catch (error) {
    console.error("Error in getDueCandleVisits (Sequelize):", error);
    throw new AppError("خطأ في الحصول على الزيارات المستحقة للشمعات", 500);
  }
});
