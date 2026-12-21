const express = require("express");
const router = express.Router();

const permissionMiddleware = require("../middleware/permission");
const { restrictTo } = permissionMiddleware;
const authController = require("../controllers/auth.controller");
const { roles } = require("../config/roles");
const { validate, schemas } = require("../middleware/validation");

const technicalVisitController = require("../controllers/technicalVisit.controller");
const workflowController = require("../controllers/technicalVisitsWorkflowController");

let visitWorkflowController = null;
try {
  visitWorkflowController = require("../controllers/visitWorkflow.controller");
} catch (_) {
  visitWorkflowController = null;
}

// حماية جميع المسارات
router.use(authController.protect);

const safeCheckPermission = (permissionKey) => {
  const fn = permissionMiddleware?.checkPermission;
  if (typeof fn !== "function") {
    return (req, res, next) => next();
  }
  const mw = fn(permissionKey);
  return typeof mw === "function" ? mw : (req, res, next) => next();
};

const resolveFn = (candidates) => {
  for (const [obj, name] of candidates) {
    if (typeof obj?.[name] === "function") return obj[name];
  }
  const names = candidates.map(([, n]) => n).join(" / ");
  throw new Error(`Missing handler function: ${names}`);
};

// المسارات الثابتة (يجب أن تسبق /:id)
router.get(
  "/due-candle-visits/grouped",
  restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
  safeCheckPermission("manage_visits"),
  resolveFn([[technicalVisitController, "getDueCandlesGrouped"]])
);

router.post(
  "/from-due-candles",
  restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
  safeCheckPermission("manage_visits"),
  resolveFn([[workflowController, "createVisitFromDueCandles"]])
);

router.post(
  "/bulk-assign",
  restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
  safeCheckPermission("manage_visits"),
  resolveFn([[workflowController, "bulkAssignVisits"]])
);

router.get(
  "/client/:clientId/history",
  restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN),
  safeCheckPermission("view_daily_assignments"),
  resolveFn([[technicalVisitController, "getClientVisitHistory"]])
);

router.get(
  "/completed",
  restrictTo(
    roles.ADMIN,
    roles.MANAGER,
    roles.EMPLOYEE,
    roles.TECHNICIAN
  ),
  safeCheckPermission("view_daily_assignments"),
  resolveFn([[technicalVisitController, "getCompletedTechnicalVisits"]])
);

router.get(
  "/pending-review",
  restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
  safeCheckPermission("manage_visits"),
  resolveFn([[technicalVisitController, "getPendingReviewTechnicalVisits"]])
);

// المسارات الرئيسية
router
  .route("/")
  .get(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN),
    resolveFn([[technicalVisitController, "getAllTechnicalVisits"]])
  )
  .post(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    safeCheckPermission("manage_visits"),
    validate(schemas.createTechnicalVisit),
    resolveFn([[technicalVisitController, "createTechnicalVisit"]])
  );

// إجراءات الزيارة والمراجعة
router.post(
  "/:id/complete",
  restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN),
  safeCheckPermission("view_daily_assignments"),
  resolveFn([
    [visitWorkflowController, "submitVisitForReview"],
    [technicalVisitController, "submitVisitForReview"],
    [technicalVisitController, "completeTechnicalVisit"],
    [workflowController, "completeTechnicalVisit"],
  ])
);

router.post(
  "/:id/review",
  restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
  safeCheckPermission("manage_visits"),
  resolveFn([
    [visitWorkflowController, "reviewAndApproveVisit"],
    [technicalVisitController, "reviewAndApproveVisit"],
    [technicalVisitController, "reviewTechnicalVisit"],
    [workflowController, "reviewTechnicalVisit"],
  ])
);

router.patch(
  "/:id/assign",
  restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
  safeCheckPermission("manage_visits"),
  resolveFn([[workflowController, "assignVisitTechnician"]])
);

// مسارات العنصر الواحد
router
  .route("/:id")
  .get(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN, roles.CLIENT),
    resolveFn([[technicalVisitController, "getOneTechnicalVisitById"]])
  )
  .patch(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    safeCheckPermission("manage_visits"),
    resolveFn([[technicalVisitController, "updateTechnicalVisit"]])
  )
  .delete(
    restrictTo(roles.ADMIN),
    resolveFn([[technicalVisitController, "deleteTechnicalVisit"]])
  );

module.exports = router;