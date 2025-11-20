
const { DailyAssignment, Technician, Client, TechnicalVisit, Installment, User } = require("../models");
const factory = require("./handlerFactory");
const dailyAssignmentService = require("../services/dailyAssignment.service");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { roles } = require("../config/roles");

exports.getAllDailyAssignments = factory.getAll(DailyAssignment, [
  { model: Technician, attributes: ['name', 'phone'] },
  { model: Client, attributes: ['name', "cardNumber", 'phone', 'phone2', 'address', 'latitude', 'longitude'] },
  { model: TechnicalVisit },
  { model: Installment },
  { model: User, attributes: ['full_name', 'role'] },
]);
// Get a single assignment with related entities from the service layer to handle any additional logic
exports.getDailyAssignment = catchAsync(async (req, res, next) => {
  const assignmentId = req.params.id;
  const assignment = await dailyAssignmentService.getAssignmentById(assignmentId);
  if (!assignment) return next(new AppError("No assignment found with that ID", 404));
  res.status(200).json({
    status: 'success',
    data: {
      assignment
    }
  });
});

// exports.getDailyAssignment = factory.getOne(DailyAssignment, [
//   { model: Technician },
//   { model: Client },
//   { model: TechnicalVisit },
//   { model: Installment },
//   { model: User, attributes: ['full_name', 'role']},
// ]);
// use the custom create function to handle additional logic
exports.createDailyAssignment = catchAsync(async (req, res, next) => {
  const assignmentData = req.body;
  const newAssignment = await dailyAssignmentService.assignTaskToTechnician(assignmentData);
  res.status(201).json({
    status: 'success',
    data: {
      assignment: newAssignment
    }
  });
});
// use service layer for update as well to handle any business logic
exports.updateDailyAssignment = catchAsync(async (req, res, next) => {
  try {
  const assignmentData = req.body;
  const updatedAssignment = await dailyAssignmentService.updateAssignmentStatus(req.params.id,  assignmentData.status , assignmentData);
  res.status(200).json({
    status: 'success',
    data: {
      assignment: updatedAssignment
    }
  });
} catch (error) {
  console.error("Error updating daily assignment:", error);
  next(error);
}
});
exports.deleteDailyAssignment = catchAsync(async (req, res, next) => {
  const assignmentId = req.params.id;
  await dailyAssignmentService.deleteAssignment(assignmentId);
  res.status(204).json({
    status: 'success',
    data: null
  });
});

// Get assignments for the logged-in technician
exports.getTechnicianAssignments = catchAsync(async (req, res, next) => {
  // console.log('req.user', req.user);
  if (!req.user) {
    return next(new AppError("You are not logged in.", 401));
  }
  const role = req.user.role;
  // log user role for debugging
  console.log(`User Role: ${role}`);
  // Only technicians can access their assignments
  if (role !== roles.TECHNICIAN) {
    return next(new AppError("Access denied. Only technicians can access their assignments.", 403));
  }

  // const technicianUserId = req.user.id; // Assuming req.user contains the authenticated user's info
  const technician = await Technician.findOne({ where: { user_id: req.user.id } });
  // console.log(roles.TECHNICIAN, technician);
  // const technicianId = technician ? technician.id : null;
  // console.log('technicianId', technicianId);

  if (!technician.id) return next(new AppError("You are not assigned as a technician.", 403));

  const { date, status } = req.query;
  const assignments = await dailyAssignmentService.getAssignmentsForTechnician(technician.id, { date, status });

  res.status(200).json({
    status: 'success',
    results: assignments.length,
    data: {
      assignments
    }
  });
});

// Update only the status of an assignment (for technicians)
exports.updateAssignmentStatus = catchAsync(async (req, res, next) => {
  const assignmentId = req.params.id;
  const { status, completion_notes, collected_amount } = req.body;

  if (!status) return next(new AppError("Status is required to update.", 400));

  const updatedAssignment = await dailyAssignmentService.updateAssignmentStatus(assignmentId, status, { completion_notes, collected_amount });

  res.status(200).json({
    status: 'success',
    data: {
      assignment: updatedAssignment
    }
  });
});

// You can add more controller methods as needed for your application's requirements
// For example, generating daily summaries, calculating commissions, etc.
// Example: Generate daily summary for a technician
exports.generateDailySummary = catchAsync(async (req, res, next) => {
  const technicianId = req.user.technician_id;
  const { date } = req.query;
  if (!technicianId) return next(new AppError("You are not assigned as a technician.", 403));
  if (!date) return next(new AppError("Date is required to generate summary.", 400));

  const summary = await dailyAssignmentService.generateDailySummary(technicianId, date);

  res.status(200).json({
    status: 'success',
    data: {
      summary
    }
  });
});

// Example: Calculate technician commission over a date range
exports.calculateTechnicianCommission = catchAsync(async (req, res, next) => {
  const technicianId = req.user.technician_id;
  const { startDate, endDate } = req.query;
  if (!technicianId) return next(new AppError("You are not assigned as a technician.", 403));

  const commission = await dailyAssignmentService.calculateTechnicianCommission(technicianId, { startDate, endDate });

  res.status(200).json({
    status: 'success',
    data: {
      commission
    }
  });
});

// You can add more controller methods as needed for your application's requirements
