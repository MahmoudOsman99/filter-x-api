// const express = require("express");
// const clientContractController = require("../controllers/clientContract.controller");
// const authController = require("../controllers/auth.controller");
// const { restrictTo, checkPermission } = require("../middleware/permission");
// const { validate, schemas } = require("../middleware/validation");
// const { roles } = require("../config/roles");

// const router = express.Router();

// router
//   .route("/")
//   .get(authController.protect, clientContractController.getAllClientContracts)
//   .post(
//     authController.protect,
//     restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
//     checkPermission("manage_client_contracts"),
//     validate(schemas.createClientContract),
//     clientContractController.createClientContract
//   );

// router
//   .route("/:id")
//   .get(
//     authController.protect,
//     restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE, roles.CLIENT),
//     clientContractController.getClientContract
//   )
//   .patch(
//     authController.protect,
//     restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
//     validate(schemas.createClientContract),
//     clientContractController.updateClientContract
//   )
//   .delete(
//     authController.protect,
//     restrictTo(roles.ADMIN),
//     clientContractController.deleteClientContract
//   );

// module.exports = router;    