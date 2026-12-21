const { Op } = require("sequelize");
const {
  FilterCandle,
  ClientFilter,
  Client,
  Filter,
  CandleType,
  Governorate,
  VisitDetail,
  TechnicalVisit,
} = require("../models");
const catchAsync = require("../utils/catchAsync");

function buildTargetDate(daysAhead = 0) {
  const targetDate = new Date();
  targetDate.setHours(23, 59, 59, 999);
  const daysAheadNum = Number(daysAhead) || 0;
  if (daysAheadNum !== 0) {
    targetDate.setDate(targetDate.getDate() + daysAheadNum);
  }
  return targetDate.toISOString().slice(0, 10);
}

// جلب الزيارات المستحقة للشمعات (معتمد على ClientFilter + FilterCandle)
exports.getDueCandleVisits = catchAsync(async (req, res, next) => {
  const params = { ...req.query, ...req.body };
  const { client_id, client_filter_id, governorate_id, days_ahead = 0 } = params;

  const targetDateStr = buildTargetDate(days_ahead);

  const clientWhere = {};
  if (client_id) clientWhere.id = Number(client_id);
  if (governorate_id) clientWhere.governorate_id = Number(governorate_id);

  const clientFilterWhere = { is_active: true };
  if (client_filter_id) clientFilterWhere.id = Number(client_filter_id);

  try {
    const rows = await FilterCandle.findAll({
      where: {
        next_change_date: { [Op.lte]: targetDateStr },
      },
      include: [
        {
          model: ClientFilter,
          as: "ClientFilter",
          where: clientFilterWhere,
          required: true,
          include: [
            {
              model: Client,
              as: "Client",
              where: Object.keys(clientWhere).length ? clientWhere : undefined,
              required: true,
              include: [
                {
                  model: Governorate,
                  as: "Governorate",
                  attributes: ["id", "name"],
                  required: false,
                },
              ],
            },
            {
              model: Filter,
              as: "Filter",
              attributes: ["id", "name", "stages_count"],
              required: false,
            },
          ],
        },
        {
          model: CandleType,
          as: "CandleType",
          required: false,
        },
      ],
      order: [
        ["next_change_date", "ASC"],
        ["stage_number", "ASC"],
      ],
    });

    return res.status(200).json({
      status: "success",
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error("getDueCandleVisits error:", error.message, error.original || "");
    return next(error);
  }
});

// جلب سجل الشمعات التي تم استبدالها مؤخراً
exports.getDoneCandleVisits = catchAsync(async (req, res, next) => {
  const params = { ...req.query, ...req.body };
  const clientId = params.client_id || params.Client_id;
  const { governorate_id, days_ahead = 0 } = params;

  const targetDateStr = buildTargetDate(days_ahead);

  const clientWhere = {};
  if (clientId) clientWhere.id = Number(clientId);
  if (governorate_id) clientWhere.governorate_id = Number(governorate_id);

  try {
    const results = await VisitDetail.findAll({
      where: {
        item_type: "candle",
        is_replaced: true,
        next_replace_date: {
          [Op.lte]: targetDateStr,
        },
      },
      include: [
        {
          model: TechnicalVisit,
          as: "TechnicalVisit",
          attributes: ["id", "visit_date", "notes"],
          required: true,
          include: [
            {
              model: Client,
              as: "Client",
              where: Object.keys(clientWhere).length ? clientWhere : undefined,
              required: true,
              include: [
                {
                  model: Governorate,
                  as: "Governorate",
                  attributes: ["id", "name"],
                  required: false,
                },
              ],
            },
          ],
        },
        {
          model: CandleType,
          as: "CandleType",
          required: false,
        },
      ],
      order: [["next_replace_date", "ASC"]],
    });

    return res.status(200).json({
      status: "success",
      count: results.length,
      data: results,
    });
  } catch (error) {
    console.error("getDoneCandleVisits error:", error.message, error.original || "");
    return next(error);
  }
});