const express = require("express");
const technicalVisitController = require("../controllers/technicalVisit.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");
const { validate, schemas } = require("../middleware/validation");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicalVisitController.getAllTechnicalVisits)
  .post(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), validate(schemas.createTechnicalVisit), technicalVisitController.createTechnicalVisit);
  // post for technical visit using create technical visit schema in validate using joi
  // .post(checkPermission('create_technical_visit'), technicalVisitController.createTechnicalVisit);

router
  .route("/client/:clientId/history")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), technicalVisitController.getClientVisitHistory);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN, roles.CLIENT), technicalVisitController.getOneTechnicalVisitById)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), technicalVisitController.updateTechnicalVisit)
  .delete(restrictTo(roles.ADMIN), technicalVisitController.deleteTechnicalVisit);

module.exports = router;



// // إضافة routes للزيارات والأقساط المستحقة
// const dueVisitsController = require("../controllers/dueVisits.controller");

// router
//   .route("/due-candle-visits")
//   .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.TECHNICIAN), dueVisitsController.getDueCandleVisits);

// router
//   .route("/due-installments")
//   .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), dueVisitsController.getDueInstallments);

// router
//   .route("/due-summary")
//   .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), dueVisitsController.getDueSummary);

