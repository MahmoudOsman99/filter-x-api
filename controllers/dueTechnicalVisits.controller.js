// const { Op } = require("sequelize");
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

// جلب الزيارات المستحقة للشمعات
exports.getDueCandleVisits = catchAsync(async (req, res, next) => {
  const { client_id, days_ahead = 0, governorate_id } = req.body;

  var today = new Date();
  today.setHours(23, 59, 59, 999); // لضمان المقارنة بالتاريخ فقط (بداية اليوم)
  if (days_ahead || days_ahead != 0) {
    console.log(`days_ahead: ${days_ahead}`);
    const futureDate = new Date(today);
    futureDate.setDate(today.getDate() + days_ahead);
    today = futureDate;
    console.log(`futureDate: ${futureDate}`);
  }

  try {
    let ClientInclude = {
      model: Client,
      as: "Client",
      attributes: ["id", "cardNumber", "name", "phone", "phone2", "client_grade", "address"],
      required: true,
      include: {
        model: Governorate,
        as: "Governorate",
        attributes: ["name"],
        required: false,
      },
    };

    if (client_id) {
      ClientInclude.where = { id: client_id };
    }

    if (governorate_id) {
      ClientInclude.include.where = { id: governorate_id };
      ClientInclude.include.required = true;
    }
    // if (days_ahead || days_ahead != 0) {
    //   // console.log(days_ahead);
    //   const futureDate = new Date(today);
    //   futureDate.setDate(today.getDate() + days_ahead);
    //   today = futureDate;
    //   // console.log(futureDate);
    // }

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
          attributes: ["id", "visit_date", "notes"],
          required: true,
          include: [ClientInclude],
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
    console.log(results.length);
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
  const { Client_id, days_ahead = 0, governorate_id } = req.body;

  var today = new Date();
  today.setHours(23, 59, 59, 999); // لضمان المقارنة بالتاريخ فقط (بداية اليوم)
  if (days_ahead || days_ahead != 0) {
    // console.log(days_ahead);
    const futureDate = new Date(today);
    futureDate.setDate(today.getDate() + days_ahead);
    today = futureDate;
    // console.log(futureDate);
  }

  try {
    let clientInclude = {
      model: Client,
      as: "Client",
      attributes: ["id", "cardNumber", "name", "phone", "phone2", "client_grade", "address"],
      required: true,
      include: {
        model: Governorate,
        as: "Governorate",
        attributes: ["name"],
        required: false,
      },
    };

    if (Client_id) {
      clientInclude.where = { id: Client_id };
    }

    if (governorate_id) {
      clientInclude.include.where = { id: governorate_id };
      clientInclude.include.required = true;
    }
    // if (days_ahead || days_ahead != 0) {
    //   // console.log(days_ahead);
    //   const futureDate = new Date(today);
    //   futureDate.setDate(today.getDate() + days_ahead);
    //   today = futureDate;
    //   // console.log(futureDate);
    // }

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
          attributes: ["id", "visit_date", "notes"],
          required: true,
          include: [clientInclude],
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
    console.log(results.length);
    res.status(200).json({
      count: results.length,
      data: results,
    });
  } catch (error) {
    console.error("Error in getDueCandleVisits (Sequelize):", error);
    throw new AppError("Error while get the reuired visits for candles", 500);
  }
});
