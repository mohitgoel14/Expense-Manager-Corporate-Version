const { getCollection } = require("./connection");
const logger = require("../utils/logger");

async function initializeDatabase() {
  const users = getCollection("users");
  const expenses = getCollection("expenses");
  const currencyRates = getCollection("currency_rates");

  await Promise.all([
    users.createIndex({ employeeCode: 1 }, { unique: true }),
    users.createIndex({ email: 1 }, { unique: true }),
    users.createIndex({ role: 1, employerUserId: 1 }),
    expenses.createIndex({ userId: 1, spentAt: -1 }),
    expenses.createIndex({ userId: 1, isEligible: 1, spentAt: -1 }),
    currencyRates.createIndex(
      {
        baseCurrency: 1,
        targetCurrency: 1,
        sourceZone: 1,
        targetZone: 1,
        effectiveAt: -1,
      },
      { unique: true },
    ),
  ]);

  logger.info("MongoDB indexes initialized");
}

module.exports = initializeDatabase;
