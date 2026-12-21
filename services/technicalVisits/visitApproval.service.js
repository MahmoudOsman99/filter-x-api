const {
  TechnicalVisit,
  VisitDetail,
  CandleType,
  SparePart,
  Technician,
  TechnicianCommission,
  CommissionSetting,
  User,
} = require("../../models");
const AppError = require("../../utils/appError");
const inventoryService = require("../inventory.service");
const {
  calculateVisitFinancials,
  syncDailyAssignmentForVisit,
  syncInstallmentForCompletedVisit,
} = require("../visitSettlement.service");
const {
  syncClientFilterCandleOnApproval,
} = require("../candleSchedule.service");
const { createVisitDetail } = require("./visitItem.service");

async function applyApprovedVisitEffects({
  visit,
  details,
  user,
  transaction,
}) {
  const rows =
    details ||
    (await VisitDetail.findAll({
      where: { visit_id: visit.id },
      transaction,
      lock: transaction.LOCK.UPDATE,
    }));

  for (const detail of rows) {
    if (detail.effect_applied_at) continue;
    if (detail.execution_status !== "executed" || !detail.is_replaced) {
      await detail.update({ effect_applied_at: new Date() }, { transaction });
      continue;
    }

    const quantity = Number(detail.quantity || 1);
    const item =
      detail.item_type === "candle"
        ? await CandleType.findByPk(detail.candle_type_id, {
            transaction,
            lock: transaction.LOCK.UPDATE,
          })
        : await SparePart.findByPk(detail.spare_part_id, {
            transaction,
            lock: transaction.LOCK.UPDATE,
          });
    if (!item) throw new AppError("Visit detail item not found", 404);

    const technician = await Technician.findByPk(detail.technician_id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!technician) throw new AppError("Technician not found", 404);

    if (detail.supply_source === "company_stock") {
      const stockBefore = Number(item.current_stock);
      if (stockBefore < quantity) {
        throw new AppError(`Insufficient ${detail.item_type} stock`, 400);
      }
      await item.decrement("current_stock", { by: quantity, transaction });
      await inventoryService.recordMovement({
        itemType: detail.item_type,
        itemId: item.id,
        itemName: item.name,
        user,
        movementType: "stock_out",
        quantityChange: -quantity,
        stockBefore,
        stockAfter: stockBefore - quantity,
        technicalVisitId: visit.id,
        visitDetailId: detail.id,
        notes: detail.is_extra
          ? `Extra item: ${detail.extra_reason || ""}`
          : `Used during visit ${visit.id}`,
        transaction,
      });
    }

    const settingKey =
      detail.item_type === "candle" ? "candle_change" : "spare_part_change";
    const setting = await CommissionSetting.findOne({
      where: { setting_key: settingKey },
      transaction,
    });
    const perItem = Number(setting ? setting.setting_value : 15);
    const commissionAmount = Number((perItem * quantity).toFixed(2));

    await TechnicianCommission.create(
      {
        technician_id: detail.technician_id,
        visit_details_id: detail.id,
        commission_type: settingKey,
        commission_amount: commissionAmount,
        commission_date: detail.last_changed_date || visit.visit_date,
        description: `Commission for visit #${visit.id}`,
        is_paid: false,
        created_by: user.id,
      },
      { transaction }
    );

    await technician.update(
      {
        total_commission:
          Number(technician.total_commission || 0) + commissionAmount,
      },
      { transaction }
    );

    if (detail.item_type === "candle") {
      await syncClientFilterCandleOnApproval({
        models: require("../../models"),
        visit,
        detail,
        candleType: item,
        transaction,
      });
    }

    await detail.update({ effect_applied_at: new Date() }, { transaction });
  }
}

async function approveVisit({
  visitId,
  payload,
  userId,
  transaction,
}) {
  const visit = await TechnicalVisit.findByPk(visitId, {
    include: [VisitDetail],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!visit) throw new AppError("Visit not found", 404);
  if (!["pending_review", "needs_revision"].includes(visit.status)) {
    throw new AppError("Only visits waiting for review can be approved", 409);
  }

  const user = await User.findByPk(userId, { transaction });
  if (!user) throw new AppError("Reviewer not found", 404);

  const {
    approved,
    reviewer_notes,
    items = [],
    labor_cost,
    other_cost,
    discount_amount,
    paid_amount,
  } = payload;

  if (!approved) {
    if (!reviewer_notes || !String(reviewer_notes).trim()) {
      throw new AppError("Reviewer notes are required on rejection", 400);
    }
    await visit.update(
      {
        status: "needs_revision",
        reviewer_notes,
        reviewed_by: userId,
        reviewed_at: new Date(),
      },
      { transaction }
    );
    return visit;
  }

  const existingDetails = visit.VisitDetails || [];
  const addedDetails = [];
  for (const item of items) {
    const isSparePart = Boolean(item.is_extra_part || item.spare_part_id);
    const detail = await createVisitDetail(
      visit.id,
      {
        client_id: visit.client_id,
        filter_id: visit.filter_id,
        client_filter_id: visit.client_filter_id || null,
        technician_id: visit.technician_id,
        item_type: isSparePart ? "spare_part" : "candle",
        candle_type_id: isSparePart ? null : item.candle_type_id,
        spare_part_id: isSparePart ? item.spare_part_id : null,
        last_changed_date: item.changed_at || visit.visit_date,
        execution_status: "executed",
        is_extra: Boolean(item.is_extra || item.is_extra_part),
        extra_reason: item.reason || item.extra_reason || null,
        supply_source: item.supply_source || "company_stock",
        quantity: item.quantity || 1,
        unit_price: item.unit_price,
        item_name: item.name || item.item_name,
        notes: item.notes || null,
      },
      transaction,
      userId
    );
    addedDetails.push(detail);
  }

  const allDetails = [...existingDetails, ...addedDetails];
  const itemsTotal = allDetails
    .filter((detail) => detail.is_replaced && detail.execution_status === "executed")
    .reduce((sum, detail) => sum + Number(detail.total_price || 0), 0);

  const financials = calculateVisitFinancials({
    itemsTotal,
    laborCost: labor_cost ?? visit.labor_cost,
    otherCost: other_cost ?? visit.other_cost,
    discountAmount: discount_amount ?? visit.discount_amount,
    paidAmount: paid_amount ?? visit.paid_amount,
  });

  await visit.update(
    { reviewed_by: userId, reviewed_at: new Date() },
    { transaction }
  );

  await applyApprovedVisitEffects({
    visit,
    details: allDetails,
    user,
    transaction,
  });

  await visit.update(
    {
      status: "completed",
      completed_at: visit.completed_at || new Date(),
      labor_cost: financials.laborCost,
      other_cost: financials.otherCost,
      discount_amount: financials.discountAmount,
      paid_amount: financials.paidAmount,
      total_cost_for_changed_items: financials.itemsTotal,
      total_cost: financials.totalCost,
      remaining_after_discount: financials.remainingAfterDiscount,
      remaining_amount: financials.remainingAmount,
      reviewer_notes: reviewer_notes || null,
      reviewed_by: userId,
      reviewed_at: new Date(),
    },
    { transaction }
  );

  await syncDailyAssignmentForVisit(require("../../models"), {
    visit,
    status: "completed",
    userId,
    transaction,
  });
  await syncInstallmentForCompletedVisit(require("../../models"), {
    visit,
    totalCost: financials.totalCost,
    remainingAmount: financials.remainingAmount,
    userId,
    transaction,
  });

  return visit;
}

module.exports = {
  applyApprovedVisitEffects,
  approveVisit,
};
