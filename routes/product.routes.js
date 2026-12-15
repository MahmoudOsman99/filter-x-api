const express = require("express");
const productController = require("../controllers/product.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo, checkPermission } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router
  .route("/")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), productController.getAllProducts)
  .post(restrictTo(roles.ADMIN, roles.MANAGER), productController.createProduct);

router
  .route("/:id")
  .get(restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE), productController.getProduct)
  .patch(restrictTo(roles.ADMIN, roles.MANAGER), productController.updateProduct)
  .delete(restrictTo(roles.ADMIN), productController.deleteProduct);

router
  .route("/:id/stock-in")
  .post(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    productController.addStock
  );

router
  .route("/:id/stock-movements")
  .get(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    productController.getProductStockMovements
  );

router
  .route("/stock-movements/:itemType/:itemId")
  .get(
    restrictTo(roles.ADMIN, roles.MANAGER, roles.EMPLOYEE),
    productController.getInventoryStockMovements
  );

module.exports = router;


