const { getCollection, toObjectId } = require("../db/connection");

function getExpensesCollection() {
  return getCollection("expenses");
}

async function createExpense(expense) {
  const now = new Date();
  const document = {
    userId: toObjectId(expense.userId),
    title: expense.title,
    description: expense.description || "",
    spentAt: new Date(expense.spentAt),
    place: expense.place,
    amount: Number(expense.amount),
    currencyCode: expense.currencyCode,
    countryCode: expense.countryCode,
    timezone: expense.timezone,
    zone: expense.zone,
    isEligible: Boolean(expense.isEligible),
    employerUserId: expense.employerUserId
      ? toObjectId(expense.employerUserId)
      : null,
    employerCurrencyCode: expense.employerCurrencyCode,
    employerZone: expense.employerZone,
    employerConversionRate: Number(expense.employerConversionRate),
    exchangedAmount: Number(expense.exchangedAmount),
    exchangeRateDate: new Date(expense.exchangeRateDate),
    reimbursementStatus: expense.reimbursementStatus,
    createdAt: now,
    updatedAt: now,
  };

  const result = await getExpensesCollection().insertOne(document);
  return getExpenseById(result.insertedId);
}

function getExpenseById(expenseId) {
  return getExpensesCollection().findOne({ _id: toObjectId(expenseId) });
}

async function getExpensesByUserId(userId, filters = {}) {
  const query = {
    userId: toObjectId(userId),
  };
  const exprConditions = [];

  if (typeof filters.isEligible === "boolean") {
    query.isEligible = filters.isEligible;
  }

  if (filters.month) {
    exprConditions.push({
      $eq: [{ $month: "$spentAt" }, Number(filters.month)],
    });
  }

  if (filters.year) {
    exprConditions.push({
      $eq: [{ $year: "$spentAt" }, Number(filters.year)],
    });
  }

  if (exprConditions.length === 1) {
    query.$expr = exprConditions[0];
  }

  if (exprConditions.length > 1) {
    query.$expr = {
      $and: exprConditions,
    };
  }

  return getExpensesCollection()
    .find(query)
    .sort({ spentAt: -1, _id: -1 })
    .toArray();
}

module.exports = {
  createExpense,
  getExpensesByUserId,
};
