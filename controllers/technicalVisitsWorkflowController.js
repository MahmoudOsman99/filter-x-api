const catchAsync = require("../utils/catchAsync");
const workflowService = require("../services/technicalVisits/workflow.service");

exports.createVisitFromDueCandles = catchAsync(async (req, res) => {
  const result = await workflowService.createVisitFromDueCandles({
    clientFilterId: req.body.client_filter_id,
    scheduledDate: req.body.scheduled_date,
    technicianId: req.body.technician_id,
    visitType: req.body.visit_type,
    notes: req.body.notes,
    candleIds: req.body.candle_ids,
    userId: req.user?.id,
  });

  res.status(201).json({ status: "success", data: result });
});

exports.assignVisitTechnician = catchAsync(async (req, res) => {
  const visit = await workflowService.assignVisitTechnician({
    visitId: req.params.id,
    technicianId: req.body.technician_id,
    userId: req.user?.id,
  });

  res.status(200).json({ status: "success", data: visit });
});

exports.bulkAssignVisits = catchAsync(async (req, res) => {
  const updatedIds = await workflowService.bulkAssignVisits({
    assignments: req.body.assignments,
    userId: req.user?.id,
  });

  res.status(200).json({
    status: "success",
    updated_count: updatedIds.length,
    updated_ids: updatedIds,
  });
});
