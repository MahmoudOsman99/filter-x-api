const express = require("express");
const expenseController = require("../controllers/expense.controller");
const authController = require("../controllers/auth.controller");
const { restrictTo } = require("../middleware/permission");
const { roles } = require("../config/roles");

const router = express.Router();

router.use(authController.protect);
router.use(restrictTo(roles.ADMIN, roles.MANAGER));

router.route("/")
  .get(expenseController.getExpenses)
  .post(expenseController.createExpense);

router.route("/:id")
  .get(expenseController.getExpense)
  .patch(expenseController.updateExpense)
  .delete(expenseController.deleteExpense);

router.patch("/:id/status", expenseController.setExpenseStatus);

module.exports = router;
