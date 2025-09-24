const { Op } = require("sequelize");
const {
  TechnicalVisit,
  VisitDetail,
  Client,
  CandleType,
  Filter,
  Governorate,
  Technician,
  TechnicianCommission,
  CommissionSetting,
  SparePart, // تأكد من استيراد Governorate إذا لم يكن مستوردًا بالفعل
} = require("../models"); // تأكد من أن المسار صحيح لاستيراد النماذج الخاصة بك
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

exports.createCandleChangeLog = catchAsync(async (visit_id, details, transaction) => {
  // if(!req.body.visitDetails){
  //   return next(new AppError("VisitDetail model is not defined", 500));
  // }
  const { client_id, filter_id, candle_id, spare_part_id, technician_id, item_type, last_changed_date, next_replace_date } = details;
  // console.log(req.body); // تحقق من البيانات الواردة في 
  if (!client_id || !filter_id || !candle_id || !technician_id || !item_type) {
    // return next(new AppError("Please enter all data", 400));
    throw new Error("Please enter all data");
  }
  if (item_type !== "candle" && item_type !== "spare_part") {
    // return next(new AppError("The item (candel or spare part) is invalide", 400));
    throw new Error("The item (candel or spare part) is invalide");
  }
  // const transaction = await sequelize.transaction();
  // var technical_visit = await TechnicalVisit.findByPk(visit_id); // تأكد من أن الزيارة الفنية موجودة
  var client = await Client.findByPk(client_id); // تأكد من أن العميل موجود
  var candle = await CandleType.findByPk(candle_id); // تأكد من أن الشمعة موجودة
  var spare_part = await SparePart.findByPk(spare_part_id); // تأكد من أن القطعة الغيار موجودة
  // var filter = await Filter.findByPk(filter_id); // تأكد من أن الفلتر موجود
  var technician = await Technician.findByPk(technician_id); // تأكد من أن الفني موجود
  // var commission_amount = await CommissionSetting.findOne({ where: { setting_key: item_type === 'candle' ?  } }); // جلب قيمة العمولة من الإعدادات
  var commission_amount = await CommissionSetting.findOne({ where: { setting_key: item_type === 'candle' ? 'candle_change' : 'spare_part_change' } }); // جلب قيمة العمولة من الإعدادات
  if (item_type === "candle") {
    // تحديث جميع الشمعات غير المستبدلة لهذا العميل والفلتر إلى مستبدلة
    await VisitDetail.update(
      { is_replaced: true },
      {
        where: {
          item_type: "candle",
          client_id: client_id,
          filter_id: filter_id,
          is_replaced: false,
        },
        transaction: transaction
      }
    );
    // تقليل المخزون الحالي للشمعة بمقدار 1 
    await candle.decrement('current_stock', { by: 1, transaction: transaction });
  }else if (item_type === "spare_part" && spare_part) {
    // تحديث جميع قطع الغيار غير المستبدلة لهذا العميل والفلتر إلى مستبدلة
    await VisitDetail.update(
      { is_replaced: true },
      {
        where: {
          item_type: "spare_part",
          client_id: client_id,
          filter_id: filter_id,
          is_replaced: false,
        },
        transaction: transaction
      }
    );
    await spare_part.decrement('current_stock', { by: 1, transaction: transaction });
  }
  // إنشاء سجل جديد لتغيير الشمعة في VisitDetail مع is_replaced = false وإضافة عمولة للفني  
  var changedCandleVisitId = await VisitDetail.create(
    {
      item_type: item_type,
      visit_id: visit_id,
      filter_id: filter_id,
      client_id: client_id,
      candle_type_id: item_type === 'candle' ? candle_id : null,
      spare_part_id: item_type === 'spare_part' ? spare_part_id : null,
      technician_id: technician_id,
      is_replaced: false,
      last_changed_date: last_changed_date,
      next_replace_date: last_changed_date + candle.replacement_months * 30 * 24 * 60 * 60 * 1000, // تقريبًا بالأشهر
      quantity: 1,
      unit_price: item_type === 'candle' ? candle.selling_price : (spare_part ? spare_part.selling_price : 0),
      total_price: item_type === 'candle' ? candle.selling_price : (spare_part ? spare_part.selling_price : 0),
      item_name: candle ? candle.name : null,
      quantity: 1,
      notes: `تم تغيير الشمعة من قبل ${technician ? technician.name : 'فني غير معروف'}`,
    },
    { transaction: transaction }
  );

  // إضافة عمولة للفني في TechnicianCommission
  await TechnicianCommission.create({
    technician_id: technician_id,
    visit_details_id: changedCandleVisitId.id,
    commission_type: item_type === 'candle' ? 'candle_change' : 'spare_part_change',
    commission_amount: commission_amount ? commission_amount.setting_value : 15, // استخدام قيمة العمولة من الإعدادات أو 15 كقيمة افتراضية
    commission_date: last_changed_date || new Date(),
    description: `عمولة تغيير شمعة للعميل ${client ? client.name : 'عميل غير معروف'}`,
    is_paid: false,
  }, { transaction: transaction });
  // }
  // console.log(technical_visit, client, candle, filter);
  //  var visit_detail = await VisitDetail.create({

  await transaction.commit();



  // res.status(200).json({
  //   status: "success",
  //   message: "تم إنشاء سجل تغيير الشمعة والعمولة بنجاح",
  //   // data: 
  // });
});



/**
 * 
 * const createVisitDetail = async (req, res) => {
  try {
    // Validate request body
    const { error, value } = createVisitDetailSchema.validate(req.body);

    if (error) {
      // Custom error response
      const errorMessages = error.details.map(detail => {
        return {
          field: detail.path[0],
          message: detail.message.replace(/['"]/g, '') // Remove quotes from error messages
        };
      });

      return res.status(422).json({
        success: false,
        message: 'Invalid input data',
        errors: errorMessages
      });
    }

    // Use the validated and sanitized data
    const { description, quantity, unit_price, total_price } = value;

    // Additional business logic validation (optional)
    if (quantity * unit_price !== total_price) {
      return res.status(400).json({
        success: false,
        message: 'Total price does not match quantity × unit price'
      });
    }

    // Create the record
    const newVisitDetail = await VisitDetail.create({
      description,
      quantity,
      unit_price,
      total_price
    });

    return res.status(201).json({
      success: true,
      message: 'Visit detail created successfully',
      data: newVisitDetail
    });

  } catch (error) {
    console.error('Server error:', error);
    return res.status(500).json({
      success: false,
      message: 'An unexpected error occurred'
    });
  }
};
 * 
 * 
 */



// const { Op } = require("sequelize");
// const {
//   TechnicalVisit,
//   VisitDetail,
//   Customer,
//   CandleType,
//   Governorate, // تأكد من استيراد Governorate إذا لم يكن مستوردًا بالفعل
// } = require("../models"); // تأكد من أن المسار صحيح لاستيراد النماذج الخاصة بك
// const catchAsync = require("../utils/catchAsync");

// exports.getDueCandleVisits = catchAsync(async (req, res, next) => {
//   const { customer_id, days_ahead = 0, governorate_id } = req.body;

//   var today = new Date();
//   today.setHours(23, 59, 59, 999); // لضمان المقارنة بالتاريخ فقط (بداية اليوم)

//   try {
//     let customerInclude = {
//       model: Customer,
//       as: "Customer",
//       attributes: ["id", "name", "phone", "address"],
//       required: true,
//       include: {
//         model: Governorate,
//         as: "Governorate",
//         attributes: ["name"],
//         required: false,
//       },
//     };

//     if (customer_id) {
//       customerInclude.where = { id: customer_id };
//     }

//     if (governorate_id) {
//       customerInclude.include.where = { id: governorate_id };
//       customerInclude.include.required = true;
//     }
//     if (days_ahead || days_ahead != 0) {
//       // console.log(days_ahead);
//       const futureDate = new Date(today);
//       futureDate.setDate(today.getDate() + days_ahead);
//       today = futureDate;
//       // console.log(futureDate);
//     }

//     const results = await VisitDetail.findAll({
//       where: {
//         item_type: "candle", // للتأكد من أننا نبحث عن الشمعات فقط
//         is_replaced: false,
//         next_replace_date: {
//           [Op.lte]: today,
//         },
//       },
//       include: [
//         {
//           model: TechnicalVisit,
//           as: "TechnicalVisit", // يجب أن يتطابق هذا مع الـ alias في VisitDetail.belongsTo(TechnicalVisit, { foreignKey: "visit_id", as: "TechnicalVisit" });
//           attributes: ["id", "visit_date", "visit_notes"],
//           required: true,
//           include: [customerInclude],
//         },
//         {
//           model: CandleType,
//           as: "CandleType", // يجب أن يتطابق هذا مع الـ alias في VisitDetail.belongsTo(CandleType, { foreignKey: "candle_type_id", as: "CandleType" });
//           attributes: [
//             "id",
//             "name",
//             "position",
//             "origin_country",
//             "replacement_months",
//             "selling_price",
//             "description",
//             "current_stock",
//           ],
//         },
//       ],
//       attributes: [
//         "id",
//         "visit_id",
//         "item_type",
//         "candle_type_id",
//         "item_name",
//         "last_changed_date",
//         "next_replace_date",
//         "quantity",
//         "unit_price",
//         "total_price",
//         "notes",
//         "is_replaced",
//         "updated_at",
//       ],
//       order: [["next_replace_date", "ASC"]],
//       raw: true, // احتفظ بها false إذا كنت تريد الوصول إلى البيانات المتضمنة ككائنات Sequelize
//       nest: true, // احتفظ بها true لتنظيم البيانات المتضمنة في كائنات متداخلة
//     });
//     console.log(results);
//     res.status(200).json({
//       count: results.length,
//       data: results,
//     });
//   } catch (error) {
//     console.error("Error in getDueCandleVisits (Sequelize):", error);
//     throw new AppError("خطأ في الحصول على الزيارات المستحقة للشمعات", 500);
//   }
// });

// exports.getDoneCandleVisits = catchAsync(async (req, res, next) => {
//   const { customer_id, days_ahead = 0, governorate_id } = req.body;

//   var today = new Date();
//   today.setHours(23, 59, 59, 999); // لضمان المقارنة بالتاريخ فقط (بداية اليوم)

//   try {
//     let customerInclude = {
//       model: Customer,
//       as: "Customer",
//       attributes: ["id", "name", "phone", "address"],
//       required: true,
//       include: {
//         model: Governorate,
//         as: "Governorate",
//         attributes: ["name"],
//         required: false,
//       },
//     };

//     if (customer_id) {
//       customerInclude.where = { id: customer_id };
//     }

//     if (governorate_id) {
//       customerInclude.include.where = { id: governorate_id };
//       customerInclude.include.required = true;
//     }
//     if (days_ahead || days_ahead != 0) {
//       // console.log(days_ahead);
//       const futureDate = new Date(today);
//       futureDate.setDate(today.getDate() + days_ahead);
//       today = futureDate;
//       // console.log(futureDate);
//     }

//     const results = await VisitDetail.findAll({
//       where: {
//         item_type: "candle", // للتأكد من أننا نبحث عن الشمعات فقط
//         is_replaced: true,
//         next_replace_date: {
//           [Op.lte]: today,
//         },
//       },
//       include: [
//         {
//           model: TechnicalVisit,
//           as: "TechnicalVisit", // يجب أن يتطابق هذا مع الـ alias في VisitDetail.belongsTo(TechnicalVisit, { foreignKey: "visit_id", as: "TechnicalVisit" });
//           attributes: ["id", "visit_date", "visit_notes"],
//           required: true,
//           include: [customerInclude],
//         },
//         {
//           model: CandleType,
//           as: "CandleType", // يجب أن يتطابق هذا مع الـ alias في VisitDetail.belongsTo(CandleType, { foreignKey: "candle_type_id", as: "CandleType" });
//           attributes: [
//             "id",
//             "name",
//             "position",
//             "origin_country",
//             "replacement_months",
//             "selling_price",
//             "description",
//             "current_stock",
//           ],
//         },
//       ],
//       attributes: [
//         "id",
//         "visit_id",
//         "item_type",
//         "candle_type_id",
//         "item_name",
//         "last_changed_date",
//         "next_replace_date",
//         "quantity",
//         "unit_price",
//         "total_price",
//         "notes",
//         "is_replaced",
//         "updated_at",
//       ],
//       order: [["next_replace_date", "ASC"]],
//       raw: true, // احتفظ بها false إذا كنت تريد الوصول إلى البيانات المتضمنة ككائنات Sequelize
//       nest: true, // احتفظ بها true لتنظيم البيانات المتضمنة في كائنات متداخلة
//     });
//     console.log(results);
//     res.status(200).json({
//       count: results.length,
//       data: results,
//     });
//   } catch (error) {
//     console.error("Error in getDueCandleVisits (Sequelize):", error);
//     throw new AppError("خطأ في الحصول على الزيارات المستحقة للشمعات", 500);
//   }
// });
