
const express = require("express");
const customerPortalController = require("../controllers/customerPortal.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware and restrict to customer role
router.use(authController.protect, restrictTo(roles.CUSTOMER));

router.get("/profile", customerPortalController.getCustomerProfile);
router.get("/filters", customerPortalController.getCustomerFilters);
router.get("/installments", customerPortalController.getCustomerInstallments);
router.get("/technical-visits", customerPortalController.getCustomerTechnicalVisits);
router.post("/requests", customerPortalController.createCustomerRequest);
router.get("/requests", customerPortalController.getCustomerRequests);
router.post("/technical-visits/:visitId/rate", customerPortalController.rateTechnicalVisit);

module.exports = router;


