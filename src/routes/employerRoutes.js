const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const employerController = require("../controllers/employerController");
const validate = require("../middleware/validate");
const { employerBudgetSchema } = require("../validation/schemas");

const router = express.Router();

router.get(
  "/budget",
  validate(employerBudgetSchema),
  asyncHandler(employerController.getBudgetOverview),
);

module.exports = router;
