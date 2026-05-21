const employerService = require("../services/employerService");

async function getBudgetOverview(req, res) {
  const result = await employerService.getBudgetOverview({
    employerUserId: req.query.employerUserId,
    employeeUserId: req.query.employeeUserId,
    employeeCode: req.query.employeeCode,
    month: req.query.month ? Number(req.query.month) : undefined,
    year: req.query.year ? Number(req.query.year) : undefined,
  });

  res.json({
    success: true,
    message: "Employer budget overview fetched successfully",
    data: result,
  });
}

module.exports = {
  getBudgetOverview,
};
