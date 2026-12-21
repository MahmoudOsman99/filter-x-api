const { addMonthsClamped, toDateOnly } = require("./candleSchedule.service");

function calculateVisitFinancials({
  itemsTotal = 0,
  laborCost = 0,
  otherCost = 0,
  discountAmount = 0,
  paidAmount = 0,
}) {
  const items = Number(itemsTotal || 0);
  const labor = Number(laborCost || 0);
  const other = Number(otherCost || 0);
  const discount = Number(discountAmount || 0);
  const paid = Number(paidAmount || 0);

  const totalCost = Math.max(0, items + labor + other - discount);
  const remainingAmount = Math.max(0, totalCost - paid);

  return {
    itemsTotal: items,
    laborCost: labor,
    otherCost: other,
    discountAmount: discount,
    paidAmount: paid,
    remainingAfterDiscount: totalCost,
    totalCost,
    remainingAmount,
  };
}

async function syncDailyAssignmentForVisit(
  models,
  { visit, status, userId, transaction }
) {
  const { DailyAssignment } = models;
  if (!DailyAssignment) return null;

  const allowed = [
    "scheduled",
    "on_the_way",
    "in_progress",
    "completed",
    "rescheduled",
    "cancelled",
  ];
  if (!allowed.includes(status)) return null;

  const assignmentStatus =
    status === "in_progress"
      ? "in_progress"
      : status === "completed"
      ? "completed"
      : status === "cancelled"
      ? "cancelled"
      : status === "rescheduled"
      ? "postponed"
      : "pending";

  const payload = {
    technician_id: visit.technician_id,
    assignment_date: visit.visit_date,
    assignment_time: visit.scheduled_time || null,
    assignment_type: visit.visit_type === "maintenance" ? "maintenance" : "technical_visit",
    client_id: visit.client_id,
    filter_id: visit.filter_id,
    status: assignmentStatus,
    notes: visit.notes || null,
    completion_notes: status === "completed" ? visit.notes || null : null,
    collected_amount: status === "completed" ? Number(visit.paid_amount || 0) : 0,
    review_status: status === "completed" ? "approved" : "pending",
    reviewed_by: status === "completed" ? userId || null : null,
    reviewed_at: status === "completed" ? new Date() : null,
    started_at: status === "in_progress" ? new Date() : null,
    completed_at: status === "completed" ? visit.completed_at || new Date() : null,
  };

  const existing = await DailyAssignment.findOne({
    where: { visit_id: visit.id },
    transaction,
    lock: transaction?.LOCK?.UPDATE,
  });

  if (existing) {
    return existing.update(payload, { transaction });
  }

  return DailyAssignment.create(
    {
      ...payload,
      visit_id: visit.id,
      priority: "medium",
      expected_amount: Number(visit.paid_amount || 0),
      created_by: userId || null,
    },
    { transaction }
  );
}

async function syncInstallmentForCompletedVisit(
  models,
  { visit, totalCost, remainingAmount, userId, transaction }
) {
  const { Installment } = models;
  if (!Installment) return null;

  const existing = await Installment.findOne({
    where: {
      technical_visit_id: visit.id,
      installment_type: "maintenance_remaining",
    },
    transaction,
    lock: transaction?.LOCK?.UPDATE,
  });

  if (remainingAmount > 0) {
    const startDateStr = toDateOnly(visit.visit_date) || toDateOnly(new Date());
    const endDateStr = addMonthsClamped(startDateStr, 1);

    const payload = {
      client_id: visit.client_id,
      filter_id: visit.filter_id,
      technical_visit_id: visit.id,
      installment_type: "maintenance_remaining",
      total_amount: totalCost,
      financed_amount: remainingAmount,
      down_payment: 0,
      monthly_payment: remainingAmount,
      installment_months: 1,
      interest_rate: 0,
      total_interest: 0,
      remaining_amount: remainingAmount,
      paid_amount: 0,
      start_date: new Date(startDateStr),
      end_date: new Date(endDateStr),
      status: "active",
      is_insured: false,
      created_by: userId || null,
      notes: `Remaining amount for technical visit ${visit.id}`,
    };

    if (existing) return existing.update(payload, { transaction });
    return Installment.create(payload, { transaction });
  }

  if (existing) {
    return existing.update(
      { status: "completed", remaining_amount: 0 },
      { transaction }
    );
  }

  return null;
}

module.exports = {
  calculateVisitFinancials,
  syncDailyAssignmentForVisit,
  syncInstallmentForCompletedVisit,
};