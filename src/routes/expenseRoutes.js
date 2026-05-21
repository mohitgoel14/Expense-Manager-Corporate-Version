const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const expenseController = require("../controllers/expenseController");
const validate = require("../middleware/validate");
const {
  createExpenseSchema,
  getExpensesSchema,
} = require("../validation/schemas");

const router = express.Router();

router.post(
  "/:userId",
  validate(createExpenseSchema),
  asyncHandler(expenseController.createExpenses),
);
router.get(
  "/:userId",
  validate(getExpensesSchema),
  asyncHandler(expenseController.getExpenses),
);

module.exports = router;
