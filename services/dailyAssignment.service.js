// This service is responsible for managing daily assignments for technicians.
// the business logic related to daily assignments can be added here.
// For example, assigning tasks, updating statuses, calculating commissions, etc.
// You can also add methods to generate daily summaries for technicians based on their assignments.
// This service interacts with the DailyAssignment model and other related models as needed.
// Example: A method to assign a new task to a technician
// Example: A method to update the status of an assignment
// Example: A method to calculate the total commission for a technician based on completed assignments
// Example: A method to generate a daily summary report for a technician
// The technical visit preferred to be scheduled, beacause if it completed, there is no need to create daily assignment for it
// It can be related to collecting installment payments, follow-ups, or other tasks.
// The installment amount got from the installment model, monthly_installment_amount

const { DailyAssignment, Technician, Client, TechnicalVisit, VisitDetail, CandleType, SparePart, Installment, Filter, User, sequelize } = require("../models");
const AppError = require("../utils/appError");
const notificationService = require("./notificationService");
const technicalVisitService = require("./technicalVisitService");

/**
 * Assign a new task to a technician, now with filter_id as a required field.
 * - Checks required fields including filter_id.
 * - Checks for scheduling conflicts.
 * - Sets defaults.
 * - Pulls expected_amount from installment if needed.
 */
exports.assignTaskToTechnician = async (assignmentData, createdBy) => {
  assignmentData = { ...assignmentData };
  // Validate required data
  const requiredFields = ['technician_id', 'client_id', 'assignment_date', 'assignment_type', 'filter_id'];
  for (const field of requiredFields) {
    if (!assignmentData[field]) throw new AppError(`Missing required field: ${field}`);
  }

  // Validate technician and client exist
  const technician = await Technician.findByPk(assignmentData.technician_id);
  if (!technician) throw new AppError("Technician not found");
  const client = await Client.findByPk(assignmentData.client_id);
  if (!client) throw new AppError("Client not found");
  // Validate filter exists
  const filter = await Filter.findByPk(assignmentData.filter_id);
  if (!filter) throw new AppError("Filter not found");

  // If related to technical visit, check visit exists and not completed
  if (assignmentData.visit_id) {
    const visit = await TechnicalVisit.findByPk(assignmentData.visit_id);
    if (!visit) throw new AppError("Technical visit not found");
    if (visit.status === "completed" || visit.status === "cancelled") {
      throw new AppError("Cannot assign a completed or cancelled technical visit.");
    }
  }

  // If related to installment, get expected amount if not set
  if (assignmentData.installment_id) {
    const installment = await Installment.findByPk(assignmentData.installment_id);
    if (!installment) throw new AppError("Installment not found");
    if (!assignmentData.expected_amount && installment.monthly_installment_amount) {
      assignmentData.expected_amount = installment.monthly_installment_amount;
    }
  }

  // Prevent duplicate assignments for the same tech/client/date/type/filter
  const conflict = await DailyAssignment.findOne({
    where: {
      technician_id: assignmentData.technician_id,
      client_id: assignmentData.client_id,
      assignment_date: assignmentData.assignment_date,
      assignment_type: assignmentData.assignment_type,
      filter_id: assignmentData.filter_id,
    }
  });
  if (conflict) throw new AppError("Duplicate assignment for this technician/client/filter/date/type.", 409);

  // if other technician has assignment for the same client, filter and date, prevent it
  const otherConflict = await DailyAssignment.findOne({
    where: {
      technician_id: { [sequelize.Op.ne]: assignmentData.technician_id },
      client_id: assignmentData.client_id,
      filter_id: assignmentData.filter_id,
      assignment_date: assignmentData.assignment_date,
    }
  });
  if (otherConflict) throw new AppError("Another technician has an assignment for this client/filter on the same date.", 409);

  // Set defaults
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

  // Create assignment
  return DailyAssignment.create(assignmentData);
};

/**
 * Update assignment status (e.g., when a technician completes a task)
 * Optionally updates completion_notes, collected_amount, etc.
 */
exports.updateAssignmentStatus = async (assignmentId, newStatus, updateFields = {}) =>
  sequelize.transaction(async (transaction) => {
    const assignment = await DailyAssignment.findByPk(assignmentId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!assignment) throw new AppError("Assignment not found", 404);

  assignment.status = newStatus || assignment.status;
  Object.assign(assignment, updateFields);

  // if the assignment status is being updated to "pending", clear completed_at and collected_amount
  if (newStatus === "pending" || newStatus === "cancelled") {
    assignment.completed_at = null;
    assignment.collected_amount = 0;
  }

  // if daily assignment is being marked as in progress, send notification to client (handled in controller)
  if (newStatus === "in_progress") {
    // Notification logic can be implemented in the controller where this service is called
      
    await notificationService.sendAssignmentInProgressNotification(assignment, transaction);
    assignment.status = "in_progress";
    assignment.started_at = new Date();
    assignment.completed_at = null; // Clear completed_at if re-starting
    assignment.collected_amount = 0; // Reset collected amount if re-starting
  }

  // If marking as completed, set completed_at timestamp
  if (newStatus === "completed") {
    assignment.completed_at = new Date();
    // If collected_amount is provided in updateFields, ensure it's a number
    if (updateFields.collected_amount !== undefined) {
      const collected = parseFloat(updateFields.collected_amount);
      if (isNaN(collected) || collected < 0) {
        throw new AppError("Invalid collected amount", 400);
      }
      assignment.collected_amount = collected;
    }
  }

  await assignment.save({ transaction });
  return assignment;
  });

exports.updateTechnicianAssignmentStatus = async (assignmentId, userId, update) => {
  const allowedStatuses = ["pending", "in_progress", "completed", "postponed", "cancelled"];
  if (!allowedStatuses.includes(update.status)) {
    throw new AppError("Invalid assignment status", 400);
  }
  if (update.completion_notes != null && typeof update.completion_notes !== "string") {
    throw new AppError("Completion notes must be a string", 400);
  }

  return sequelize.transaction(async (transaction) => {
    const technician = await Technician.findOne({
      where: { user_id: userId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!technician) throw new AppError("Technician profile not found", 403);

    const assignment = await DailyAssignment.findByPk(assignmentId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!assignment) throw new AppError("Assignment not found", 404);
    if (assignment.technician_id !== technician.id) {
      throw new AppError("You can only update your own assignments", 403);
    }

    const isPreliminaryVisit =
      ["technical_visit", "maintenance"].includes(assignment.assignment_type) && !assignment.visit_id;
    if (update.status === "completed" && isPreliminaryVisit) {
      if (typeof update.needs_additional_items !== "boolean") {
        throw new AppError("needs_additional_items must be true or false", 400);
      }
      if (!["pending", "in_progress"].includes(assignment.status)
        && !(assignment.status === "completed" && assignment.review_status === "rejected")) {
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
          if (!Number.isFinite(collectedAmount) || collectedAmount < 0) {
            throw new AppError("Invalid collected amount", 400);
          }
          assignment.collected_amount = collectedAmount;
        }
      } else if (update.status === "pending" || update.status === "cancelled") {
        assignment.completed_at = null;
        assignment.collected_amount = 0;
      }
      if (update.completion_notes !== undefined) {
        assignment.completion_notes = update.completion_notes;
      }
    }

    await assignment.save({ transaction });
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
      { model: Filter, attributes: ["id", "name"] },
    ],
    order: [["completed_at", "ASC"]],
  });

exports.approveTechnicalVisitAssignment = async (assignmentId, reviewerId, data) =>
  sequelize.transaction(async (transaction) => {
    const assignment = await DailyAssignment.findByPk(assignmentId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!assignment) throw new AppError("Assignment not found", 404);
    if (assignment.status !== "completed" || assignment.review_status !== "pending" || assignment.visit_id) {
      throw new AppError("Only completed visits waiting for review can be approved", 409);
    }

    const visitType = data.visit_type || "maintenance";
    if (!["maintenance", "repair", "installation", "inspection"].includes(visitType)) {
      throw new AppError("Invalid technical visit type", 400);
    }
    const visitDetails = data.visit_details ?? data.visitDetails ?? [];
    if (!Array.isArray(visitDetails)) {
      throw new AppError("visitDetails must be an array", 400);
    }
    if (assignment.needs_additional_items && visitDetails.length === 0) {
      throw new AppError("Add the used candles or spare parts before approving this visit", 400);
    }
    if (!assignment.needs_additional_items && visitDetails.length > 0) {
      throw new AppError("The technician reported no additional items for this visit", 400);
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
      if (!Number.isFinite(value) || value < 0) {
        throw new AppError(`${label} must be a non-negative number`, 400);
      }
    }

    const visitDate = data.visit_date || assignment.assignment_date;
    if (Number.isNaN(Date.parse(visitDate))) {
      throw new AppError("Invalid visit date", 400);
    }
    const visit = await TechnicalVisit.create(
      {
        client_id: assignment.client_id,
        filter_id: assignment.filter_id,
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
    for (const detail of visitDetails) {
      if (!detail || !["candle", "spare_part"].includes(detail.item_type)) {
        throw new AppError("Each visit detail must be a candle or spare part", 400);
      }
      const createdDetail = await technicalVisitService.createVisitDetailAndCommission(
        visit.id,
        {
          client_id: assignment.client_id,
          filter_id: assignment.filter_id,
          technician_id: assignment.technician_id,
          ...detail,
        },
        transaction,
        employee.id
      );
      itemsCost += Number(createdDetail.total_price);
    }

    const totalCost = itemsCost + laborCost + otherCost;
    if (discountAmount > totalCost) {
      throw new AppError("Discount cannot exceed the visit total", 400);
    }
    if (paidAmount > totalCost - discountAmount) {
      throw new AppError("Paid amount exceeds the amount due", 400);
    }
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
    const assignment = await DailyAssignment.findByPk(assignmentId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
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

/**
 * Calculate the total commission for a technician based on completed assignments.
 * Optionally filter by date range.
 */
exports.calculateTechnicianCommission = async (technicianId, { startDate, endDate } = {}) => {
  const where = { technician_id: technicianId, status: "completed" };
  if (startDate) where.assignment_date = { $gte: startDate };
  if (endDate) where.assignment_date = { ...(where.assignment_date || {}), $lte: endDate };

  const assignments = await DailyAssignment.findAll({ where });
  return assignments.reduce((sum, a) => sum + Number(a.commission_amount || 0), 0);
};

/**
 * Generate a daily summary report for a technician.
 */
exports.generateDailySummary = async (technicianId, date) => {
  const assignments = await DailyAssignment.findAll({
    where: { technician_id: technicianId, assignment_date: date }
  });

  return {
    totalAssignments: assignments.length,
    completed: assignments.filter(a => a.status === 'completed').length,
    pending: assignments.filter(a => a.status === 'pending').length,
    totalCommission: assignments.reduce((sum, a) => sum + Number(a.commission_amount || 0), 0),
    assignments
  };
};

/**
 * Get all assignments for a technician, optionally filtered by date or status.
 */
exports.getAssignmentsForTechnician = async (technicianId, { date, status } = {}) => {
  const where = { technician_id: technicianId };
  if (date) where.assignment_date = date;
  if (status) where.status = status;
  // get the daily assignments with related entities and select specific fields from daily assignment, client, filter and installment if needed
    return DailyAssignment.findAll({
    where,
    include: [
      { model: Client, attributes: ['id', 'name', 'phone', 'phone2', 'address', 'location'] },
      { model: Filter, attributes: ['id', 'name', 'stages_count'] },
      { model: Installment, attributes: ['id', 'monthly_payment', 'status', 'remaining_amount'] },
      {
        model: TechnicalVisit,
        attributes: ['id', 'visit_type', 'status', 'visit_date', 'tds', 'ph', 'notes', 'paid_amount', 'remaining_amount'],
        include: [{
          model: VisitDetail,
          include: [{ model: CandleType }, { model: SparePart }]
        }]
      }
    ],
    order: [['assignment_date', 'DESC'], ['created_at', 'DESC']]
  });
//   return DailyAssignment.findAll({ where });
};

/**
 * Delete an assignment by ID.
 */
exports.deleteAssignment = async (assignmentId) => {
  const assignment = await DailyAssignment.findByPk(assignmentId);
  if (!assignment) throw new AppError("Assignment not found.");
  await assignment.destroy();
  return true;
};

/**
 * Get a single assignment by ID (with related entities if needed).
 */
exports.getAssignmentById = async (assignmentId) => {
  return DailyAssignment.findByPk(assignmentId, {
    include: [
      { model: Technician },
      { model: Client },
      { model: Filter },
      {
        model: TechnicalVisit,
        include: [{
          model: VisitDetail,
          include: [{ model: CandleType }, { model: SparePart }]
        }]
      },
      { model: Installment }
    ]
  });
};