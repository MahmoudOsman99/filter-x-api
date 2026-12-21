const db = require("../../models");
const AppError = require("../../utils/appError");
const technicalVisitService = require("../technicalVisitService");
const {
  resolveClientFilterId,
} = require("../candleSchedule.service");
const {
  calculateVisitFinancials,
  syncDailyAssignmentForVisit,
  syncInstallmentForCompletedVisit,
} = require("../visitSettlement.service");

const {
  sequelize,
  TechnicalVisit,
  Client,
  Filter,
  Technician,
  User,
  VisitDetail,
} = db;

async function createTechnicalVisit({ payload, userId }) {
  const transaction = await sequelize.transaction();
  try {
    const {
      client_id,
      filter_id,
      technician_id,
      visit_date,
      scheduled_time,
      visit_type = "maintenance",
      status = "scheduled",
      tds,
      ph,
      discount_amount,
      labor_cost,
      other_cost,
      paid_amount,
      notes,
      responsible_employee_id,
    } = payload;

    if (
      !client_id ||
      !filter_id ||
      !technician_id ||
      !visit_date ||
      !responsible_employee_id
    ) {
      throw new AppError("Missing required fields", 400);
    }

    const [filter, client, technician, employee] = await Promise.all([
      Filter.findByPk(filter_id, { transaction }),
      Client.findByPk(client_id, { transaction }),
      Technician.findByPk(technician_id, { transaction }),
      User.findByPk(responsible_employee_id, { transaction }),
    ]);
    if (!filter || !client || !technician || !employee) {
      throw new AppError("Referenced entity not found", 404);
    }

    const clientFilterId = await resolveClientFilterId(
      db,
      client_id,
      filter_id,
      transaction
    );
    const visit = await TechnicalVisit.create(
      {
        client_id,
        filter_id,
        ...(clientFilterId != null && { client_filter_id: clientFilterId }),
        technician_id,
        responsible_employee_id,
        visit_date,
        scheduled_time,
        visit_type,
        status,
        completed_at: status === "completed" ? new Date() : null,
        tds: tds == null ? null : Number(tds),
        ph: ph == null ? null : Number(ph),
        labor_cost: Number(labor_cost || 0),
        other_cost: Number(other_cost || 0),
        discount_amount: Number(discount_amount || 0),
        paid_amount: Number(paid_amount || 0),
        notes,
        created_by: userId,
      },
      { transaction }
    );

    const details = Array.isArray(payload.visitDetails)
      ? payload.visitDetails
      : [];
    let itemsCost = 0;
    const createdDetails = [];

    for (const detail of details) {
      const created = await technicalVisitService.createVisitDetail(
        visit.id,
        { client_id, filter_id, technician_id, ...detail },
        transaction,
        userId
      );
      createdDetails.push(created);
      itemsCost += Number(created.total_price || 0);
    }

    const financials = calculateVisitFinancials({
      itemsTotal: itemsCost,
      laborCost: labor_cost,
      otherCost: other_cost,
      discountAmount: discount_amount,
      paidAmount: paid_amount,
    });

    await visit.update(
      {
        total_cost_for_changed_items: financials.itemsTotal,
        total_cost: financials.totalCost,
        remaining_after_discount: financials.remainingAfterDiscount,
        remaining_amount: financials.remainingAmount,
      },
      { transaction }
    );

    if (status === "completed") {
      await technicalVisitService.applyApprovedVisitEffects({
        visit,
        details: createdDetails,
        user: { id: userId },
        transaction,
      });
      await syncInstallmentForCompletedVisit(db, {
        visit,
        totalCost: financials.totalCost,
        remainingAmount: financials.remainingAmount,
        userId,
        transaction,
      });
    }

    await syncDailyAssignmentForVisit(db, {
      visit,
      status,
      userId,
      transaction,
    });

    await transaction.commit();
    return visit;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function updateTechnicalVisit({ visitId, payload, userId }) {
  const transaction = await sequelize.transaction();
  try {
    const visit = await TechnicalVisit.findByPk(visitId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!visit) throw new AppError("No technical visit found with that ID", 404);

    const nextClientId = payload.client_id ?? visit.client_id;
    const nextFilterId = payload.filter_id ?? visit.filter_id;
    const nextStatus = payload.status ?? visit.status;
    const clientFilterId =
      visit.client_filter_id ||
      (await resolveClientFilterId(
        db,
        nextClientId,
        nextFilterId,
        transaction
      ));

    const details = await VisitDetail.findAll({
      where: { visit_id: visitId },
      transaction,
    });
    const itemsCost = details.reduce(
      (sum, detail) => sum + Number(detail.total_price || 0),
      0
    );
    const financials = calculateVisitFinancials({
      itemsTotal: itemsCost,
      laborCost: payload.labor_cost ?? visit.labor_cost,
      otherCost: payload.other_cost ?? visit.other_cost,
      discountAmount: payload.discount_amount ?? visit.discount_amount,
      paidAmount: payload.paid_amount ?? visit.paid_amount,
    });

    await visit.update(
      {
        client_id: nextClientId,
        filter_id: nextFilterId,
        ...(clientFilterId != null && { client_filter_id: clientFilterId }),
        ...(payload.technician_id != null && {
          technician_id: Number(payload.technician_id),
        }),
        ...(payload.visit_date != null && { visit_date: payload.visit_date }),
        ...(payload.visit_type != null && { visit_type: payload.visit_type }),
        status: nextStatus,
        ...(payload.notes != null && { notes: payload.notes }),
        labor_cost: financials.laborCost,
        other_cost: financials.otherCost,
        discount_amount: financials.discountAmount,
        paid_amount: financials.paidAmount,
        total_cost_for_changed_items: financials.itemsTotal,
        total_cost: financials.totalCost,
        remaining_after_discount: financials.remainingAfterDiscount,
        remaining_amount: financials.remainingAmount,
        completed_at:
          nextStatus === "completed"
            ? visit.completed_at || new Date()
            : null,
      },
      { transaction }
    );

    await syncDailyAssignmentForVisit(db, {
      visit,
      status: nextStatus,
      userId,
      transaction,
    });

    if (nextStatus === "completed") {
      await technicalVisitService.applyApprovedVisitEffects({
        visit,
        details,
        user: { id: userId },
        transaction,
      });
      await syncInstallmentForCompletedVisit(db, {
        visit,
        totalCost: financials.totalCost,
        remainingAmount: financials.remainingAmount,
        userId,
        transaction,
      });
    }

    await transaction.commit();
    return visit;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

module.exports = {
  createTechnicalVisit,
  updateTechnicalVisit,
};
