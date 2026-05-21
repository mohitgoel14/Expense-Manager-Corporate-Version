const { getCollection } = require("../db/connection");

function getCurrencyRatesCollection() {
  return getCollection("currency_rates");
}

function getAllRates() {
  return getCurrencyRatesCollection().find({}).toArray();
}

module.exports = {
  getAllRates,
};
