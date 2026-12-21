const { Op } = require("sequelize");
const {
  DailyAssignment,
  Technician,
  Client,
  TechnicalVisit,
  VisitDetail,
  VisitAttachment,
  CandleType,
  SparePart,
  Installment,
  Filter,
  ClientFilter,
  User,
  sequelize,
} = require("../models");
const AppError = require("../utils/appError");
const notificationService = require("./notificationService");
const technicalVisitService = require("./technicalVisitService");
const { attachFilesToVisitOrAssignment } = require("./visitAttachment.service");

exports.assignTaskToTechnician = async (assignmentData, createdBy) => {
  assignmentData = { ...assignmentData };
  const requiredFields = ["technician_id", "client_id", "assignment_date", "assignment_type", "filter_id"];
  for (const field of requiredFields) {
    if (!assignmentData[field]) throw new AppError(`Missing required field: ${field}`, 400);
  }

  const [technician, client, filter] = await Promise.all([
    Technician.findByPk(assignmentData.technician_id),
    Client.findByPk(assignmentData.client_id),
    Filter.findByPk(assignmentData.filter_id),
  ]);
  if (!technician) throw new AppError("Technician not found", 404);
  if (!client) throw new AppError("Client not found", 404);
  if (!filter) throw new AppError("Filter not found", 404);

  if (assignmentData.client_filter_id && ClientFilter) {
    const cf = await ClientFilter.findByPk(assignmentData.client_filter_id);
    if (!cf || Number(cf.client_id) !== Number(assignmentData.client_id)) {
      throw new AppError("Invalid client_filter_id for this client", 400);
    }
  }

  if (assignmentData.visit_id) {
    const visit = await TechnicalVisit.findByPk(assignmentData.visit_id);
    if (!visit) throw new AppError("Technical visit not found", 404);
    if (["completed", "cancelled"].includes(visit.status)) {
      throw new AppError("Cannot assign a completed or cancelled technical visit.", 409);
    }
  }

  if (assignmentData.installment_id) {
    const installment = await Installment.findByPk(assignmentData.installment_id);
    if (!installment) throw new AppError("Installment not found", 404);
    if (!assignmentData.expected_amount && installment.monthly_installment_amount) {
      assignmentData.expected_amount = installment.monthly_installment_amount;
    }
  }

  const scopeWhere = {
    client_id: assignmentData.client_id,
    filter_id: assignmentData.filter_id,
    ...(assignmentData.client_filter_id ? { client_filter_id: assignmentData.client_filter_id } : {}),
    assignment_date: assignmentData.assignment_date,
    status: { [Op.notIn]: ["cancelled"] },
  };

  const conflict = await DailyAssignment.findOne({
    where: { ...scopeWhere, technician_id: assignmentData.technician_id, assignment_type: assignmentData.assignment_type },
  });
  if (conflict) throw new AppError("Duplicate assignment for this technician/client/filter/date/type.", 409);

  const otherConflict = await DailyAssignment.findOne({
    where: { ...scopeWhere, technician_id: { [Op.ne]: assignmentData.technician_id } },
  });
  if (otherConflict) throw new AppError("Another technician has an assignment for this client/filter on the same date.", 409);

  assignmentData.status = assignmentData.status || "pending";
  assignmentData.priority = assignmentData.priority || "medium";
  assignmentData.expected_amount = assignmentData.expected_amount || 0;
  assignmentData.collected_amount = assignmentData.collected_amount || 0;
  assignmentData.commission_amount = assignmentData.commission_amount || 0;
  assignmentData.created_by = createdBy;

  if (["technical_visit", "maintenance"].includes(assignmentData.assignment_type) && !assignmentData.visit_id) {
    assignmentData.status = "pending";
    assignmentData.needs_additional_items = null;
    assignmentData.review_status = "pending";
    assignmentData.reviewed_by = null;
    assignmentData.reviewed_at = null;
    assignmentData.review_notes = null;
  } else {
    delete assignmentData.needs_additional_items;
    delete assignmentData.review_status;
    delete assignmentData.reviewed_by;
    delete assignmentData.reviewed_at;
    delete assignmentData.review_notes;
  }

  return DailyAssignment.create(assignmentData);
};

exports.updateAssignmentStatus = async (assignmentId, newStatus, updateFields = {}) =>
  sequelize.transaction(async (transaction) => {
    const assignment = await DailyAssignment.findByPk(assignmentId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!assignment) throw new AppError("Assignment not found", 404);

    assignment.status = newStatus || assignment.status;
    Object.assign(assignment, updateFields);

    if (newStatus === "pending" || newStatus === "cancelled") {
      assignment.completed_at = null;
      assignment.collected_amount = 0;
    }

    if (newStatus === "in_progress") {
      await notificationService.sendAssignmentInProgressNotification(assignment, transaction);
      assignment.started_at = new Date();
      assignment.completed_at = null;
      assignment.collected_amount = 0;
    }

    if (newStatus === "completed") {
      assignment.completed_at = new Date();
      if (updateFields.collected_amount !== undefined) {
        const collected = Number(updateFields.collected_amount);
        if (!Number.isFinite(collected) || collected < 0) throw new AppError("Invalid collected amount", 400);
        assignment.collected_amount = collected;
      }
    }

    await assignment.save({ transaction });
    return assignment;
  });

exports.updateTechnicianAssignmentStatus = async (assignmentId, userId, update, files = []) => {
  const allowedStatuses = ["pending", "in_progress", "completed", "postponed", "cancelled"];
  if (!allowedStatuses.includes(update.status)) throw new AppError("Invalid assignment status", 400);
  if (update.completion_notes != null && typeof update.completion_notes !== "string") {
    throw new AppError("Completion notes must be a string", 400);
  }

  return sequelize.transaction(async (transaction) => {
    const technician = await Technician.findOne({ where: { user_id: userId }, transaction, lock: transaction.LOCK.UPDATE });
    if (!technician) throw new AppError("Technician profile not found", 403);

    const assignment = await DailyAssignment.findByPk(assignmentId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!assignment) throw new AppError("Assignment not found", 404);
    if (assignment.technician_id !== technician.id) throw new AppError("You can only update your own assignments", 403);

    const isPreliminaryVisit = ["technical_visit", "maintenance"].includes(assignment.assignment_type) && !assignment.visit_id;
    if (update.status === "completed" && isPreliminaryVisit) {
      if (typeof update.needs_additional_items !== "boolean") {
        throw new AppError("needs_additional_items must be true or false", 400);
      }
      if (
        !["pending", "in_progress"].includes(assignment.status) &&
        !(assignment.status === "completed" && assignment.review_status === "rejected")
      ) {
        throw new AppError("This visit cannot be submitted for review in its current state", 409);
      }
      assignment.status = "completed";
      assignment.completed_at = new Date();
      assignment.completion_notes = update.completion_notes || null;
      assignment.needs_additional_items = update.needs_additional_items;
      assignment.review_status = "pending";
      assignment.reviewed_by = null;
      assignment.reviewed_at = null;
      assignment.review_notes = null;
    } else {
      assignment.status = update.status;
      if (update.status === "in_progress") {
        assignment.started_at = new Date();
        assignment.completed_at = null;
      } else if (update.status === "completed") {
        assignment.completed_at = new Date();
        if (update.collected_amount !== undefined) {
          const collectedAmount = Number(update.collected_amount);
          if (!Number.isFinite(collectedAmount) || collectedAmount < 0) throw new AppError("Invalid collected amount", 400);
          assignment.collected_amount = collectedAmount;
        }
      } else if (update.status === "pending" || update.status === "cancelled") {
        assignment.completed_at = null;
        assignment.collected_amount = 0;
      }
      if (update.completion_notes !== undefined) assignment.completion_notes = update.completion_notes;
    }

    await assignment.save({ transaction });

    if (files.length > 0) {
      await attachFilesToVisitOrAssignment({
        files,
        visitId: assignment.visit_id || null,
        assignmentId: assignment.id,
        userId,
        caption: update.completion_notes || null,
        transaction,
      });
    }

    return assignment;
  });
};

exports.getTechnicalVisitAssignmentsForReview = () =>
  DailyAssignment.findAll({
    where: {
      assignment_type: ["technical_visit", "maintenance"],
      status: "completed",
      review_status: "pending",
      visit_id: null,
    },
    include: [
      { model: Technician, attributes: ["id", "name", "phone"] },
      { model: Client, attributes: ["id", "name", "phone", "address"] },
      { model: Filter, attributes: ["id", "name", "stages_count"] },
      ...(ClientFilter ? [{ model: ClientFilter, required: false }] : []),
      ...(VisitAttachment ? [{ model: VisitAttachment, required: false }] : []),
    ],
    order: [["completed_at", "ASC"]],
  });

exports.approveTechnicalVisitAssignment = async (assignmentId, reviewerId, data, files = []) =>
  sequelize.transaction(async (transaction) => {
    const assignment = await DailyAssignment.findByPk(assignmentId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!assignment) throw new AppError("Assignment not found", 404);
    if (assignment.status !== "completed" || assignment.review_status !== "pending" || assignment.visit_id) {
      throw new AppError("Only completed visits waiting for review can be approved", 409);
    }

    const visitType = data.visit_type || "maintenance";
    if (!["maintenance", "repair", "installation", "inspection"].includes(visitType)) {
      throw new AppError("Invalid technical visit type", 400);
    }
    const visitDetails = data.visit_details ?? data.visitDetails ?? [];
    if (!Array.isArray(visitDetails)) throw new AppError("visitDetails must be an array", 400);
    if (assignment.needs_additional_items && visitDetails.length === 0) {
      throw new AppError("Add the used candles or spare parts before approving this visit", 400);
    }

    const employee = await User.findByPk(reviewerId, { transaction });
    if (!employee) throw new AppError("Reviewing employee not found", 404);

    const laborCost = Number(data.labor_cost || 0);
    const otherCost = Number(data.other_cost || 0);
    const discountAmount = Number(data.discount_amount || 0);
    const paidAmount = Number(data.paid_amount || 0);
    for (const [label, value] of [
      ["labor_cost", laborCost],
      ["other_cost", otherCost],
      ["discount_amount", discountAmount],
      ["paid_amount", paidAmount],
    ]) {
      if (!Number.isFinite(value) || value < 0) throw new AppError(`${label} must be a non-negative number`, 400);
    }

    const visitDate = data.visit_date || assignment.assignment_date;
    if (Number.isNaN(Date.parse(visitDate))) throw new AppError("Invalid visit date", 400);

    const visit = await TechnicalVisit.create(
      {
        client_id: assignment.client_id,
        filter_id: assignment.filter_id,
        ...(assignment.client_filter_id ? { client_filter_id: assignment.client_filter_id } : {}),
        technician_id: assignment.technician_id,
        responsible_employee_id: employee.id,
        created_by: employee.id,
        visit_date: visitDate,
        visit_type: visitType,
        status: "completed",
        completed_at: new Date(),
        tds: data.tds == null ? null : data.tds,
        ph: data.ph == null ? null : data.ph,
        notes: data.notes || assignment.completion_notes || null,
      },
      { transaction }
    );

    let itemsCost = 0;
    const createdDetails = [];
    for (const detail of visitDetails) {
      if (!detail || !["candle", "spare_part"].includes(detail.item_type)) {
        throw new AppError("Each visit detail must be a candle or spare part", 400);
      }
      const createdDetail = await technicalVisitService.createVisitDetailAndCommission(
        visit.id,
        {
          client_id: assignment.client_id,
          filter_id: assignment.filter_id,
          client_filter_id: assignment.client_filter_id || null,
          technician_id: assignment.technician_id,
          ...detail,
        },
        transaction,
        employee.id
      );
      createdDetails.push(createdDetail);
      if ((detail.execution_status || "executed") === "executed") {
        itemsCost += Number(createdDetail.total_price || 0);
      }
    }

    if (files.length > 0) {
      await attachFilesToVisitOrAssignment({
        files,
        visitId: visit.id,
        assignmentId: assignment.id,
        userId: employee.id,
        caption: data.review_notes || null,
        transaction,
      });
    } else if (VisitAttachment) {
      await VisitAttachment.update({ visit_id: visit.id }, { where: { assignment_id: assignment.id }, transaction });
    }

    const totalCost = itemsCost + laborCost + otherCost;
    if (discountAmount > totalCost) throw new AppError("Discount cannot exceed the visit total", 400);
    if (paidAmount > totalCost - discountAmount) throw new AppError("Paid amount exceeds the amount due", 400);
    const remainingAmount = totalCost - discountAmount - paidAmount;

    await visit.update(
      {
        total_cost_for_changed_items: itemsCost,
        labor_cost: laborCost,
        other_cost: otherCost,
        total_cost: totalCost,
        discount_amount: discountAmount,
        remaining_after_discount: totalCost - discountAmount,
        paid_amount: paidAmount,
        remaining_amount: remainingAmount,
      },
      { transaction }
    );

    await technicalVisitService.applyApprovedVisitEffects({
      visit,
      details: createdDetails,
      user: employee,
      transaction,
    });

    if (remainingAmount > 0) {
      const startDate = new Date(visitDate);
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + 1);
      await Installment.create(
        {
          client_id: assignment.client_id,
          filter_id: assignment.filter_id,
          technical_visit_id: visit.id,
          installment_type: "maintenance_remaining",
          total_amount: remainingAmount,
          financed_amount: remainingAmount,
          monthly_payment: remainingAmount,
          installment_months: 1,
          remaining_amount: remainingAmount,
          paid_amount: 0,
          start_date: startDate,
          end_date: endDate,
          status: "active",
          created_by: employee.id,
          notes: `Remaining amount for technical visit ${visit.id}`,
        },
        { transaction }
      );
    }

    assignment.visit_id = visit.id;
    assignment.review_status = "approved";
    assignment.reviewed_by = employee.id;
    assignment.reviewed_at = new Date();
    assignment.review_notes = data.review_notes || null;
    await assignment.save({ transaction });

    return { assignment, visit };
  });

exports.rejectTechnicalVisitAssignment = async (assignmentId, reviewerId, reviewNotes) =>
  sequelize.transaction(async (transaction) => {
    if (reviewNotes != null && typeof reviewNotes !== "string") {
      throw new AppError("Review notes must be a string", 400);
    }
    const assignment = await DailyAssignment.findByPk(assignmentId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!assignment) throw new AppError("Assignment not found", 404);
    if (assignment.status !== "completed" || assignment.review_status !== "pending" || assignment.visit_id) {
      throw new AppError("Only completed visits waiting for review can be rejected", 409);
    }

    assignment.review_status = "rejected";
    assignment.reviewed_by = reviewerId;
    assignment.reviewed_at = new Date();
    assignment.review_notes = reviewNotes || null;
    await assignment.save({ transaction });
    return assignment;
  });

exports.calculateTechnicianCommission = async (technicianId, { startDate, endDate } = {}) => {
  const where = { technician_id: technicianId, status: "completed" };
  if (startDate || endDate) {
    where.assignment_date = {};
    if (startDate) where.assignment_date[Op.gte] = startDate;
    if (endDate) where.assignment_date[Op.lte] = endDate;
  }
  const assignments = await DailyAssignment.findAll({ where });
  return assignments.reduce((sum, a) => sum + Number(a.commission_amount || 0), 0);
};

exports.generateDailySummary = async (technicianId, date) => {
  const assignments = await DailyAssignment.findAll({ where: { technician_id: technicianId, assignment_date: date } });
  return {
    totalAssignments: assignments.length,
    completed: assignments.filter((a) => a.status === "completed").length,
    pending: assignments.filter((a) => a.status === "pending").length,
    reviewRejected: assignments.filter((a) => a.review_status === "rejected").length,
    totalCommission: assignments.reduce((sum, a) => sum + Number(a.commission_amount || 0), 0),
    assignments,
  };
};

exports.getAssignmentsForTechnician = async (technicianId, { date, status, bucket } = {}) => {
  const where = { technician_id: technicianId };
  const todayStr = new Date().toISOString().slice(0, 10);

  if (bucket === "overdue") {
    where.assignment_date = { [Op.lt]: todayStr };
    where.status = { [Op.in]: ["pending", "in_progress", "postponed"] };
  } else if (bucket === "today") {
    where.assignment_date = todayStr;
  } else if (bucket === "review_rejected") {
    where.review_status = "rejected";
  } else {
    if (date) where.assignment_date = date;
    if (status) where.status = status;
  }

  return DailyAssignment.findAll({
    where,
    include: [
      { model: Client, attributes: ["id", "name", "phone", "phone2", "address", "location"] },
      { model: Filter, attributes: ["id", "name", "stages_count"] },
      ...(ClientFilter ? [{ model: ClientFilter, required: false }] : []),
      ...(VisitAttachment ? [{ model: VisitAttachment, required: false }] : []),
      { model: Installment, attributes: ["id", "monthly_payment", "status", "remaining_amount"] },
      {
        model: TechnicalVisit,
        attributes: ["id", "visit_type", "status", "visit_date", "tds", "ph", "notes", "paid_amount", "remaining_amount"],
        include: [{ model: VisitDetail, include: [{ model: CandleType }, { model: SparePart }] }],
      },
    ],
    order: [
      ["assignment_date", "ASC"],
      ["created_at", "DESC"],
    ],
  });
};

exports.deleteAssignment = async (assignmentId) => {
  const assignment = await DailyAssignment.findByPk(assignmentId);
  if (!assignment) throw new AppError("Assignment not found.", 404);
  await assignment.destroy();
  return true;
};

exports.getAssignmentById = async (assignmentId) =>
  DailyAssignment.findByPk(assignmentId, {
    include: [
      { model: Technician },
      { model: Client },
      { model: Filter },
      ...(ClientFilter ? [{ model: ClientFilter, required: false }] : []),
      ...(VisitAttachment ? [{ model: VisitAttachment, required: false }] : []),
      {
        model: TechnicalVisit,
        include: [{ model: VisitDetail, include: [{ model: CandleType }, { model: SparePart }] }],
      },
      { model: Installment },
    ],
  });