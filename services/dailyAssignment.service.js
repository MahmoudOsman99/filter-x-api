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

const { DailyAssignment, Technician, Client, TechnicalVisit, Installment, Filter, sequelize } = require("../models");
const AppError = require("../utils/appError");
const notificationService = require("./notificationService");

/**
 * Assign a new task to a technician, now with filter_id as a required field.
 * - Checks required fields including filter_id.
 * - Checks for scheduling conflicts.
 * - Sets defaults.
 * - Pulls expected_amount from installment if needed.
 */
exports.assignTaskToTechnician = async (assignmentData) => {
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

  // Create assignment
  return DailyAssignment.create(assignmentData);
};

/**
 * Update assignment status (e.g., when a technician completes a task)
 * Optionally updates completion_notes, collected_amount, etc.
 */
exports.updateAssignmentStatus = async (assignmentId, newStatus, updateFields = {}) => {
    console.log("updateAssignmentStatus called with:", assignmentId, newStatus, updateFields);
    console.log(`status is: ${newStatus}`);
    const transaction = sequelize.transaction();
    // Fetch the assignment
    const assignment = await DailyAssignment.findByPk(assignmentId);
    if (!assignment) throw new AppError("Assignment not found.");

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
      
    notificationService.sendAssignmentInProgressNotification(assignment, transaction);
    assignment.status = "in_progress";
    assignment.started_at = new Date();
    assignment.completed_at = null; // Clear completed_at if re-starting
    assignment.collected_amount = 0; // Reset collected amount if re-starting
    assignment.save({ transaction });
    await transaction.commit();
  }

  // If marking as completed, set completed_at timestamp
  if (newStatus === "completed") {
    assignment.completed_at = new Date();
    // If collected_amount is provided in updateFields, ensure it's a number
    if (updateFields.collected_amount !== undefined) {
      const collected = parseFloat(updateFields.collected_amount);
      if (isNaN(collected) || collected < 0) {
        throw new AppError("Invalid collected amount.");
      }
      assignment.collected_amount = collected;
    }
  }

  await assignment.save();
  return assignment;
};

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
      { model: Installment, attributes: ['id', 'monthly_payment', 'status'] },
      { model: TechnicalVisit, attributes: ['id', 'visit_type', 'status', 'tds', 'ph'] }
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
      { model: TechnicalVisit },
      { model: Installment }
    ]
  });
};