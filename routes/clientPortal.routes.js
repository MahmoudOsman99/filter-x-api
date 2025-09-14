
const express = require("express");
const clientPortalController = require("../controllers/clientPortal.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware and restrict to client role
router.use(authController.protect, restrictTo(roles.CLIENT));

router.get("/profile", clientPortalController.getClientProfile);
router.get("/filters", clientPortalController.getClientFilters);
router.get("/installments", clientPortalController.getClientInstallments);
router.get("/technical-visits", clientPortalController.getClientTechnicalVisits);
router.post("/requests", clientPortalController.createClientRequest);
router.get("/requests", clientPortalController.getClientRequests);
router.post("/technical-visits/:visitId/rate", clientPortalController.rateTechnicalVisit);

module.exports = router;


