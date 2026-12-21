const { Op } = require("sequelize");
const {
  sequelize,
  Client,
  Filter,
  ClientFilter,
  FilterCandle,
  FilterGiftCandle,
  CandleType,
  InventoryStock,
  InventoryMovement,
} = require("../models");
const AppError = require("../utils/appError");
const {
  addDays,
  addMonthsClamped,
} = require("./candleSchedule.service");

function computeNextChangeDate(baseDate, candleType, { customDays, customMonths } = {}) {
  if (Number.isFinite(Number(customDays)) && Number(customDays) > 0) {
    return addDays(baseDate || new Date(), Number(customDays));
  }
  const months = Number.isFinite(Number(customMonths)) && Number(customMonths) > 0
    ? Number(customMonths)
    : Number(candleType?.replacement_months || 3);
  return addMonthsClamped(baseDate || new Date(), months);
}

async function createClientFilterWithGifts(payload, userId) {
  return sequelize.transaction(async (transaction) => {
    const {
      client_id,
      filter_id,
      ownership_type = "purchased",
      label = null,
      received_at = null,
      installation_date = null,
      warehouse_id = null,
      candles = [],
      gift_candles = [],
      notes = null,
    } = payload;

    const [client, filter] = await Promise.all([
      Client.findByPk(client_id, { transaction }),
      Filter.findByPk(filter_id, { transaction }),
    ]);
    if (!client) throw new AppError("Client not found", 404);
    if (!filter) throw new AppError("Filter not found", 404);

    const baseDate = installation_date || received_at || new Date().toISOString().slice(0, 10);

    const clientFilter = await ClientFilter.create(
      {
        client_id,
        filter_id,
        ownership_type,
        label,
        received_at,
        installation_date,
        next_maintenance_date: baseDate,
        is_active: true,
        notes,
      },
      { transaction }
    );

    const createdCandles = [];
    for (const item of candles) {
      const candleType = await CandleType.findByPk(item.candle_type_id, { transaction });
      if (!candleType) throw new AppError(`CandleType ${item.candle_type_id} not found`, 404);

      const hasOverride = Boolean(item.custom_replacement_days || item.custom_replacement_months);
      const nextDate = computeNextChangeDate(baseDate, candleType, {
        customDays: item.custom_replacement_days,
        customMonths: item.custom_replacement_months,
      });

      const fc = await FilterCandle.create(
        {
          client_filter_id: clientFilter.id,
          candle_type_id: candleType.id,
          stage_number: item.stage_number || candleType.position || 1,
          installed_at: installation_date || null,
          last_replaced_at: baseDate,
          next_change_date: nextDate,
          custom_replacement_months: item.custom_replacement_months ?? null,
          custom_replacement_days: item.custom_replacement_days ?? null,
          interval_override_reason: item.interval_override_reason ?? null,
          replacement_interval_source: hasOverride ? "client_filter_override" : "candle_default",
          supply_source: item.supply_source || (ownership_type === "external" ? "client_owned" : "company_stock"),
          gift_delivery_status: item.gift_delivery_status || "delivered",
          status: "active",
        },
        { transaction }
      );
      createdCandles.push(fc);
    }

    const gifts = [];
    for (const gift of gift_candles) {
      const qty = Number(gift.quantity || 1);
      const status = gift.delivery_status || "pending_pickup";

      if (status === "delivered" && warehouse_id && InventoryStock) {
        const stock = await InventoryStock.findOne({
          where: { warehouse_id, item_type: "candle_type", item_id: gift.candle_type_id },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        if (!stock || Number(stock.quantity) < qty) {
          throw new AppError("Insufficient warehouse stock for delivered gift candle", 400);
        }
        await stock.update({ quantity: Number(stock.quantity) - qty }, { transaction });
        if (InventoryMovement) {
          await InventoryMovement.create(
            {
              warehouse_id,
              item_type: "candle_type",
              item_id: gift.candle_type_id,
              movement_type: "out",
              quantity: qty,
              unit_cost: stock.avg_cost,
              user_id: userId,
              notes: `Gift candle delivered for client_filter #${clientFilter.id}`,
            },
            { transaction }
          );
        }
      }

      const gRow = await FilterGiftCandle.create(
        {
          client_filter_id: clientFilter.id,
          candle_type_id: gift.candle_type_id,
          stage_number: gift.stage_number ?? null,
          quantity: qty,
          replacement_months: gift.replacement_months ?? null,
          delivery_status: status,
          delivered_at: status === "delivered" ? new Date() : null,
          notes: gift.notes ?? null,
        },
        { transaction }
      );
      gifts.push(gRow);
    }

    return { clientFilter, candles: createdCandles, giftCandles: gifts };
  });
}

async function deliverGiftCandle(giftId, { warehouse_id }, userId) {
  return sequelize.transaction(async (transaction) => {
    const gift = await FilterGiftCandle.findByPk(giftId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!gift) throw new AppError("Gift candle record not found", 404);
    if (gift.delivery_status === "delivered") return gift;

    if (warehouse_id && InventoryStock) {
      const stock = await InventoryStock.findOne({
        where: { warehouse_id, item_type: "candle_type", item_id: gift.candle_type_id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!stock || Number(stock.quantity) < Number(gift.quantity)) {
        throw new AppError("Insufficient warehouse stock to deliver gift candle", 400);
      }
      await stock.update({ quantity: Number(stock.quantity) - Number(gift.quantity) }, { transaction });
      if (InventoryMovement) {
        await InventoryMovement.create(
          {
            warehouse_id,
            item_type: "candle_type",
            item_id: gift.candle_type_id,
            movement_type: "out",
            quantity: Number(gift.quantity),
            unit_cost: stock.avg_cost,
            user_id: userId,
            notes: `Pickup delivery for gift #${gift.id}`,
          },
          { transaction }
        );
      }
    }

    await gift.update({ delivery_status: "delivered", delivered_at: new Date() }, { transaction });
    return gift;
  });
}

async function recordClientSelfCandleChange(filterCandleId, { changed_at, reason = "customer_self" }, userId) {
  return sequelize.transaction(async (transaction) => {
    const fc = await FilterCandle.findByPk(filterCandleId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!fc) throw new AppError("FilterCandle not found", 404);
    const candleType = await CandleType.findByPk(fc.candle_type_id, { transaction });

    const effectiveDate = changed_at || new Date().toISOString().slice(0, 10);
    const nextDate = computeNextChangeDate(effectiveDate, candleType, {
      customDays: fc.custom_replacement_days,
      customMonths: fc.custom_replacement_months,
    });

    // لا خصم مخزون، لا عمولة، ولا أثر مالي
    await fc.update(
      {
        last_replaced_at: effectiveDate,
        next_change_date: nextDate,
        replaced_by_type: "client",
        replaced_by_user_id: userId || null,
        change_reason: reason,
        replacement_count: Number(fc.replacement_count || 0) + 1,
        status: "active",
      },
      { transaction }
    );

    return fc;
  });
}

async function getDueCandlesSchedule({ mode = "due", fromDate, toDate, clientId, clientFilterId, governorateId } = {}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const replacements = { todayStr };
  const filters = ["cf.is_active = TRUE"];

  if (mode === "overdue") {
    filters.push("fc.next_change_date < :todayStr::date");
  } else if (mode === "today") {
    filters.push("fc.next_change_date = :todayStr::date");
  } else if (mode === "range") {
    if (fromDate) {
      filters.push("fc.next_change_date >= :fromDate::date");
      replacements.fromDate = fromDate;
    }
    if (toDate) {
      filters.push("fc.next_change_date <= :toDate::date");
      replacements.toDate = toDate;
    }
  } else {
    filters.push("fc.next_change_date <= :todayStr::date");
  }

  if (clientId) {
    filters.push("c.id = :clientId");
    replacements.clientId = Number(clientId);
  }
  if (clientFilterId) {
    filters.push("cf.id = :clientFilterId");
    replacements.clientFilterId = Number(clientFilterId);
  }
  if (governorateId) {
    filters.push("c.governorate_id = :governorateId");
    replacements.governorateId = Number(governorateId);
  }

  const rows = await sequelize.query(
    `
    SELECT
      c.id AS client_id,
      c.name AS client_name,
      c.card_number,
      c.phone,
      c.address,
      cf.id AS client_filter_id,
      cf.ownership_type,
      cf.label AS filter_label,
      f.id AS filter_id,
      f.name AS filter_name,
      f.serial_number,
      fc.id AS filter_candle_id,
      fc.stage_number,
      ct.id AS candle_type_id,
      ct.name AS candle_name,
      fc.last_replaced_at,
      fc.next_change_date,
      (fc.next_change_date - :todayStr::date) AS days_delta,
      fc.replacement_interval_source,
      fc.custom_replacement_days,
      fc.custom_replacement_months,
      fc.interval_override_reason,
      fc.supply_source,
      fc.gift_delivery_status
    FROM filter_candles fc
    JOIN client_filters cf ON cf.id = fc.client_filter_id
    JOIN clients c ON c.id = cf.client_id
    JOIN filters f ON f.id = cf.filter_id
    LEFT JOIN candle_types ct ON ct.id = fc.candle_type_id
    WHERE ${filters.join(" AND ")}
    ORDER BY fc.next_change_date ASC, c.id ASC, fc.stage_number ASC
    `,
    { replacements, type: sequelize.QueryTypes.SELECT }
  );

  return rows;
}

module.exports = {
  createClientFilterWithGifts,
  deliverGiftCandle,
  recordClientSelfCandleChange,
  getDueCandlesSchedule,
};