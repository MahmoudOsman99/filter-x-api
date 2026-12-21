const {
  TechnicalVisit,
  VisitDetail,
  Client,
  Filter,
  Technician,
  User,
  FilterCandle,
} = require("../../models");
const AppError = require("../../utils/appError");
const { createVisitDetail } = require("./visitItem.service");

async function validateSubmitReferences(visit, userId, transaction) {
  const [client, filter, technician, user] = await Promise.all([
    Client.findByPk(visit.client_id, { transaction }),
    Filter.findByPk(visit.filter_id, { transaction }),
    Technician.findByPk(visit.technician_id, { transaction }),
    User.findByPk(userId, { transaction }),
  ]);

  if (!client || !filter || !technician || !user) {
    throw new AppError("Visit references are invalid", 400);
  }
}

async function submitVisitForReview({
  visitId,
  payload,
  userId,
  transaction,
}) {
  const visit = await TechnicalVisit.findByPk(visitId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!visit) throw new AppError("Visit not found", 404);
  if (
    ![
      "scheduled",
      "on_the_way",
      "in_progress",
      "rescheduled",
      "needs_revision",
    ].includes(
      visit.status
    )
  ) {
    throw new AppError("This visit cannot be submitted for review", 409);
  }
  await validateSubmitReferences(visit, userId, transaction);

  const {
    tds_reading,
    ph_reading,
    labor_cost,
    discount_amount,
    paid_amount,
    collected_amount,
    technician_notes,
    candle_stages = [],
    extra_parts = [],
  } = payload;

  await visit.update(
    {
      tds: tds_reading ?? visit.tds,
      ph: ph_reading ?? visit.ph,
      labor_cost: labor_cost != null ? Number(labor_cost) : visit.labor_cost,
      discount_amount:
        discount_amount != null ? Number(discount_amount) : visit.discount_amount,
      paid_amount:
        paid_amount != null
          ? Number(paid_amount)
          : collected_amount != null
          ? Number(collected_amount)
          : visit.paid_amount,
      notes: technician_notes ?? visit.notes,
      status: "pending_review",
      completed_at: new Date(),
    },
    { transaction }
  );

  for (const stage of candle_stages) {
    const candleTypeId = stage.candle_type_id || null;
    if (!candleTypeId) throw new AppError("candle_type_id is required", 400);

    const existing = await VisitDetail.findOne({
      where: {
        visit_id: visit.id,
        item_type: "candle",
        candle_type_id: candleTypeId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    const isReplaced = Boolean(stage.is_replaced);
    const replacementMonths = Number(stage.replacement_months);
    if (
      isReplaced &&
      stage.filter_candle_id &&
      Number.isFinite(replacementMonths) &&
      replacementMonths >= 1
    ) {
      const filterCandle = await FilterCandle.findByPk(
        stage.filter_candle_id,
        {
          transaction,
          lock: transaction.LOCK.UPDATE,
        }
      );
      if (filterCandle) {
        await filterCandle.update(
          {
            custom_replacement_months: replacementMonths,
            interval_override_reason:
              stage.replacement_reason ||
              "Technician replacement interval override",
            replacement_interval_source: "custom",
          },
          { transaction }
        );
      }
    }
    const hasNoBilling =
      !isReplaced ||
      !["company_stock"].includes(stage.supply_source || "company_stock");
    const unitPrice = hasNoBilling
      ? 0
      : stage.unit_price ?? existing?.unit_price;
    const detailPayload = {
      client_id: visit.client_id,
      filter_id: visit.filter_id,
      client_filter_id: visit.client_filter_id || null,
      filter_candle_id: stage.filter_candle_id || null,
      technician_id: visit.technician_id,
      item_type: "candle",
      candle_type_id: candleTypeId,
      last_changed_date: stage.changed_at || visit.visit_date,
      execution_status: isReplaced ? "executed" : "rejected",
      rejection_reason: isReplaced ? null : stage.skip_reason || null,
      supply_source: stage.supply_source || "company_stock",
      unit_price: stage.unit_price,
      quantity: stage.quantity || 1,
      item_name: stage.candle_name,
      notes: stage.notes || stage.skip_reason || null,
    };

    if (isReplaced) {
      detailPayload.rejection_reason = null;
    } else if (!detailPayload.rejection_reason) {
      throw new AppError("skip_reason is required when a candle is not replaced", 400);
    }

    if (existing) {
      if (existing.effect_applied_at) {
        throw new AppError("An approved visit detail cannot be changed", 409);
      }
      await existing.update(
        {
          filter_candle_id: detailPayload.filter_candle_id,
          execution_status: detailPayload.execution_status,
          is_replaced: isReplaced,
          rejection_reason: detailPayload.rejection_reason,
          supply_source: detailPayload.supply_source,
          last_changed_date: detailPayload.last_changed_date,
          next_replace_date: null,
          quantity: detailPayload.quantity,
          unit_price: unitPrice,
          total_price: Number(unitPrice || 0) * detailPayload.quantity,
          notes: detailPayload.notes,
        },
        { transaction }
      );
    } else {
      await createVisitDetail(visit.id, detailPayload, transaction, userId);
    }
  }

  for (const part of extra_parts) {
    const sparePartId = part.spare_part_id || part.id;
    if (!sparePartId) throw new AppError("spare_part_id is required", 400);
    const extraReason = part.reason || part.extra_reason;
    if (!extraReason) {
      throw new AppError("extra_reason is required for extra parts", 400);
    }

    const existing = await VisitDetail.findOne({
      where: {
        visit_id: visit.id,
        item_type: "spare_part",
        spare_part_id: sparePartId,
        is_extra: true,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const detailPayload = {
        client_id: visit.client_id,
        filter_id: visit.filter_id,
        client_filter_id: visit.client_filter_id || null,
        technician_id: visit.technician_id,
        item_type: "spare_part",
        spare_part_id: sparePartId,
        last_changed_date: part.changed_at || visit.visit_date,
        execution_status: "executed",
        is_extra: true,
        extra_reason: extraReason,
        supply_source: part.supply_source || "company_stock",
        quantity: part.quantity || 1,
        unit_price: part.unit_price,
        item_name: part.name || part.item_name,
        notes: part.notes || part.reason || null,
    };

    if (existing) {
      if (existing.effect_applied_at) {
        throw new AppError("An approved visit detail cannot be changed", 409);
      }
      const quantity = Number(detailPayload.quantity || 1);
      const unitPrice =
        detailPayload.supply_source === "company_stock"
          ? Number(detailPayload.unit_price ?? existing.unit_price)
          : 0;
      await existing.update(
        {
          execution_status: "executed",
          is_replaced: true,
          is_extra: true,
          extra_reason: detailPayload.extra_reason,
          supply_source: detailPayload.supply_source,
          last_changed_date: detailPayload.last_changed_date,
          quantity,
          unit_price: unitPrice,
          total_price: unitPrice * quantity,
          item_name: detailPayload.item_name || existing.item_name,
          notes: detailPayload.notes,
        },
        { transaction }
      );
    } else {
      await createVisitDetail(
        visit.id,
        detailPayload,
        transaction,
        userId
      );
    }
  }

  return visit;
}

module.exports = {
  submitVisitForReview,
};
