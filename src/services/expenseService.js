const expenseRepository = require("../repositories/expenseRepository");
const userRepository = require("../repositories/userRepository");
const currencyService = require("./currencyService");
const AppError = require("../utils/AppError");
const {
  serializeDocument,
  serializeDocuments,
} = require("../utils/serializer");

function normalizeExpensePayload(payload, user, employer) {
  const sourceCurrency = String(
    payload.currencyCode || user.currencyCode,
  ).toUpperCase();
  const targetCurrency = employer ? employer.currencyCode : sourceCurrency;
  const employeeZone = payload.zone || user.zone;
  const employerZone = employer ? employer.zone : employeeZone;
  const exchangeQuote = currencyService.getExchangeQuote({
    amount: payload.amount,
    baseCurrency: sourceCurrency,
    targetCurrency,
    effectiveAt: payload.spentAt,
    sourceZone: employeeZone,
    targetZone: employerZone,
  });

  return {
    title: payload.title,
    description: payload.description || "",
    spentAt: payload.spentAt,
    place: payload.place,
    amount: Number(payload.amount),
    currencyCode: sourceCurrency,
    countryCode: String(payload.countryCode || user.countryCode).toUpperCase(),
    timezone: payload.timezone || user.timezone,
    zone: employeeZone,
    isEligible: Boolean(payload.isEligible),
    employerUserId: employer?._id || null,
    employerCurrencyCode: targetCurrency,
    employerZone,
    employerConversionRate: exchangeQuote.rate,
    exchangedAmount: exchangeQuote.exchangedAmount,
    exchangeRateDate: exchangeQuote.effectiveAt,
    reimbursementStatus: payload.reimbursementStatus || "pending",
  };
}

async function createExpenses(userId, payload) {
  const user = await userRepository.getUserById(userId);
  if (!user) {
    throw new AppError(`User ${userId} not found`, 404);
  }

  if (user.role !== "employee") {
    throw new AppError("Only employees can create expenses", 403);
  }

  const employer = user.employerUserId
    ? await userRepository.getUserById(user.employerUserId)
    : null;

  const expenseItems = Array.isArray(payload)
    ? payload
    : payload.expenses || [payload];
  if (!Array.isArray(expenseItems) || expenseItems.length === 0) {
    throw new AppError("Provide at least one expense payload", 400);
  }

  const createdExpenses = [];

  for (const item of expenseItems) {
    const normalizedExpense = normalizeExpensePayload(item, user, employer);
    const createdExpense = await expenseRepository.createExpense({
      userId,
      ...normalizedExpense,
    });

    createdExpenses.push(createdExpense);
  }

  return {
    user: serializeDocument(user),
    employer: employer ? serializeDocument(employer) : null,
    createdCount: createdExpenses.length,
    expenses: serializeDocuments(createdExpenses),
  };
}

async function getExpenses(userId, filters) {
  const user = await userRepository.getUserById(userId);
  if (!user) {
    throw new AppError(`User ${userId} not found`, 404);
  }

  const expenses = await expenseRepository.getExpensesByUserId(userId, filters);
  const totalAmount = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0,
  );
  const totalConvertedAmount = expenses.reduce(
    (sum, expense) => sum + Number(expense.exchangedAmount || 0),
    0,
  );

  return {
    user: serializeDocument(user),
    filters,
    totals: {
      count: expenses.length,
      amount: Number(totalAmount.toFixed(2)),
      convertedAmount: Number(totalConvertedAmount.toFixed(2)),
      currency: expenses[0]?.employerCurrencyCode || user.currencyCode,
    },
    expenses: serializeDocuments(expenses),
  };
}

module.exports = {
  createExpenses,
  getExpenses,
};
