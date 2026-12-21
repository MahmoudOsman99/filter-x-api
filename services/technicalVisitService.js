const visitItemService = require("./technicalVisits/visitItem.service");
const visitAssignmentService = require("./technicalVisits/visitAssignment.service");
const visitApprovalService = require("./technicalVisits/visitApproval.service");

exports.createVisitDetailAndCommission =
  visitItemService.createVisitDetail;
exports.createVisitDetail = visitItemService.createVisitDetail;
exports.reassignVisitTechnician =
  visitAssignmentService.reassignVisitTechnician;
exports.applyApprovedVisitEffects =
  visitApprovalService.applyApprovedVisitEffects;
