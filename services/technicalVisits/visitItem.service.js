const {
  VisitDetail,
  FilterCandle,
  CandleType,
  SparePart,
  Technician,
  User,
} = require("../../models");
const AppError = require("../../utils/appError");

const VALID_EXECUTION_STATUSES = ["planned", "executed", "rejected"];
const VALID_SUPPLY_SOURCES = ["company_stock", "gift_delivered", "client_owned"];

function parseDate(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    throw new AppError("Invalid changed date", 400);
  }
  return date;
}

async function createVisitDetail(
  technicalVisitId,
  detail,
  transaction,
  userId = null
) {
  const user = userId ? await User.findByPk(userId, { transaction }) : null;
  if (!user) throw new AppError("Invalid user ID, user not found", 400);
  if (!detail) throw new AppError("Please send visit detail", 400);

  const {
    client_id,
    filter_id,
    client_filter_id = null,
    filter_candle_id = null,
    technician_id,
    item_type,
    candle_type_id,
    spare_part_id,
    last_changed_date,
    execution_status = "executed",
    is_extra = false,
    extra_reason = null,
    rejection_reason = null,
    supply_source = "company_stock",
  } = detail;

  const quantity = detail.quantity == null ? 1 : Number(detail.quantity);
  const changedAt =
    execution_status === "planned" ? null : parseDate(last_changed_date);

  if (!client_id || !filter_id || !technician_id || !item_type) {
    throw new AppError("Missing required visit detail data", 400);
  }
  if (!["candle", "spare_part"].includes(item_type)) {
    throw new AppError("Invalid item type", 400);
  }
  if (!VALID_EXECUTION_STATUSES.includes(execution_status)) {
    throw new AppError("Invalid execution status", 400);
  }
  if (!VALID_SUPPLY_SOURCES.includes(supply_source)) {
    throw new AppError("Invalid supply source", 400);
  }
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new AppError("Quantity must be a positive integer", 400);
  }
  if (execution_status === "rejected" && !rejection_reason) {
    throw new AppError("rejection_reason is required for rejected items", 400);
  }
  if (is_extra && !extra_reason) {
    throw new AppError("extra_reason is required for extra items", 400);
  }

  const technician = await Technician.findByPk(technician_id, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!technician) throw new AppError("Technician not found", 404);

  let item;
  let filterCandle = null;

  if (item_type === "candle") {
    item = await CandleType.findByPk(candle_type_id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!item) throw new AppError("CandleType not found", 404);
    if (filter_candle_id) {
      filterCandle = await FilterCandle.findByPk(filter_candle_id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!filterCandle) throw new AppError("FilterCandle not found", 404);
    }
  } else {
    item = await SparePart.findByPk(spare_part_id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!item) throw new AppError("SparePart not found", 404);
  }

  const isExecuted = execution_status === "executed";
  const hasNoBilling = !isExecuted || ["gift_delivered", "client_owned"].includes(supply_source);
  const unitPrice = hasNoBilling
    ? 0
    : detail.unit_price ?? (item_type === "candle" ? item.selling_price : item.selling_price);
  const totalPrice = Number((Number(unitPrice || 0) * quantity).toFixed(2));

  return VisitDetail.create(
    {
      visit_id: technicalVisitId,
      client_id,
      filter_id,
      client_filter_id,
      filter_candle_id: filterCandle ? filterCandle.id : filter_candle_id,
      item_type,
      item_id: item.id,
      candle_type_id: item_type === "candle" ? item.id : null,
      spare_part_id: item_type === "spare_part" ? item.id : null,
      technician_id,
      execution_status,
      is_extra: Boolean(is_extra),
      extra_reason,
      rejection_reason,
      supply_source,
      cost_price_snapshot: item.purchase_price,
      is_replaced: isExecuted,
      last_changed_date: changedAt,
      next_replace_date: null,
      quantity,
      unit_price: unitPrice,
      total_price: totalPrice,
      item_name: detail.item_name || item.name,
      notes: detail.notes || null,
      description: detail.description || null,
    },
    { transaction }
  );
}

module.exports = {
  createVisitDetail,
};
