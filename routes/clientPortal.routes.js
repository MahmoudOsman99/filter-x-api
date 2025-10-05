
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

// Create route for client to update his location
router.patch("/profile/location", authController.protect, clientPortalController.updateClientLocation);

// // this route to get a specific technical visit details including its visit details
// router.get("/technical-visits/:visitId", clientPortalController.getClientTechnicalVisitById);
// router.get("/invoices", clientPortalController.getClientInvoices);
// router.get("/invoices/:invoiceId", clientPortalController.getClientInvoiceById);
// router.get("/contracts", clientPortalController.getClientContracts);
// router.get("/contracts/:contractId", clientPortalController.getClientContractById);
// router.get("/products", clientPortalController.getClientProducts);

module.exports = router;


