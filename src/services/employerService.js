const userRepository = require("../repositories/userRepository");
const expenseRepository = require("../repositories/expenseRepository");
const AppError = require("../utils/AppError");
const { serializeDocuments } = require("../utils/serializer");

async function getBudgetOverview({
  employerUserId,
  employeeUserId,
  employeeCode,
  month,
  year,
}) {
  if (!employerUserId || !employeeUserId || !employeeCode) {
    throw new AppError(
      "employerUserId, employeeUserId and employeeCode are required query parameters",
      400,
    );
  }

  const employer = await userRepository.getUserById(employerUserId);
  if (!employer) {
    throw new AppError(`Employer ${employerUserId} not found`, 404);
  }

  if (employer.role !== "employer") {
    throw new AppError(`User ${employerUserId} is not an employer`, 403);
  }

  const employee = await userRepository.getEmployeeForEmployer(
    employeeUserId,
    employeeCode,
    employerUserId,
  );

  if (!employee) {
    throw new AppError(
      "Employee not found for the supplied employer/user/code combination",
      404,
    );
  }

  const expenses = await expenseRepository.getExpensesByUserId(employee._id, {
    month,
    year,
  });

  const totalSubmitted = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0,
  );
  const eligibleExpenses = expenses.filter((expense) =>
    Boolean(expense.isEligible),
  );
  const totalEligible = eligibleExpenses.reduce(
    (sum, expense) => sum + Number(expense.exchangedAmount || 0),
    0,
  );

  return {
    employer: {
      id: employer._id.toString(),
      name: employer.name,
      department: employer.department,
      zone: employer.zone,
      countryCode: employer.countryCode,
      timezone: employer.timezone,
      currencyCode: employer.currencyCode,
      departmentBudget: Number(employer.departmentBudget),
    },
    employee: {
      id: employee._id.toString(),
      name: employee.name,
      employeeCode: employee.employeeCode,
      department: employee.department,
      zone: employee.zone,
      countryCode: employee.countryCode,
      timezone: employee.timezone,
      currencyCode: employee.currencyCode,
      individualBudget: Number(employee.individualBudget),
    },
    filters: {
      month: month || null,
      year: year || null,
    },
    totals: {
      submittedAmount: Number(totalSubmitted.toFixed(2)),
      eligibleReimbursementAmount: Number(totalEligible.toFixed(2)),
      employerCurrency: employer.currencyCode,
      departmentBudgetRemaining: Number(
        (employer.departmentBudget - totalEligible).toFixed(2),
      ),
      employeeBudgetRemaining: Number(
        (employee.individualBudget - totalEligible).toFixed(2),
      ),
    },
    expenses: serializeDocuments(expenses),
  };
}

module.exports = {
  getBudgetOverview,
};
