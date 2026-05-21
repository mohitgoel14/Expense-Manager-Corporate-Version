const expenseService = require("../services/expenseService");

function parseOptionalBoolean(value) {
  if (value === undefined) {
    return undefined;
  }

  if (value === "true" || value === true) {
    return true;
  }

  if (value === "false" || value === false) {
    return false;
  }

  return undefined;
}

async function createExpenses(req, res) {
  const result = await expenseService.createExpenses(
    req.params.userId,
    req.body,
  );

  res.status(201).json({
    success: true,
    message: "Expense payload saved successfully",
    data: result,
  });
}

async function getExpenses(req, res) {
  const result = await expenseService.getExpenses(req.params.userId, {
    isEligible: parseOptionalBoolean(req.query.isEligible),
    month: req.query.month ? Number(req.query.month) : undefined,
    year: req.query.year ? Number(req.query.year) : undefined,
  });

  res.json({
    success: true,
    message: "Expenses fetched successfully",
    data: result,
  });
}

module.exports = {
  createExpenses,
  getExpenses,
};
