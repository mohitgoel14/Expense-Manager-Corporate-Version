const currencyRepository = require("../repositories/currencyRepository");
const AppError = require("../utils/AppError");

class CurrencyService {
  constructor() {
    this.rateCache = new Map();
    this.lastLoadedAt = null;
    this.totalRateRows = 0;
  }

  async loadRatesToMemory() {
    const rates = await currencyRepository.getAllRates();
    this.rateCache.clear();

    for (const rate of rates) {
      const key = this.buildKey(rate.baseCurrency, rate.targetCurrency);
      const existingRates = this.rateCache.get(key) || [];
      existingRates.push(rate);
      existingRates.sort(
        (left, right) =>
          new Date(right.effectiveAt) - new Date(left.effectiveAt),
      );
      this.rateCache.set(key, existingRates);
    }

    this.totalRateRows = rates.length;
    this.lastLoadedAt = new Date().toISOString();
  }

  buildKey(baseCurrency, targetCurrency) {
    return `${String(baseCurrency).toUpperCase()}->${String(targetCurrency).toUpperCase()}`;
  }

  findSnapshot(rates, effectiveAt, sourceZone, targetZone) {
    const conversionDate = new Date(effectiveAt);

    const zoneMatchedRate = rates.find((rate) => {
      const rateDate = new Date(rate.effectiveAt);
      const sourceZoneMatches = !sourceZone || rate.sourceZone === sourceZone;
      const targetZoneMatches = !targetZone || rate.targetZone === targetZone;
      return (
        rateDate <= conversionDate && sourceZoneMatches && targetZoneMatches
      );
    });

    if (zoneMatchedRate) {
      return zoneMatchedRate;
    }

    return (
      rates.find((rate) => new Date(rate.effectiveAt) <= conversionDate) || null
    );
  }

  getConversionSnapshot({
    baseCurrency,
    targetCurrency,
    effectiveAt,
    sourceZone,
    targetZone,
  }) {
    const normalizedBase = String(baseCurrency).toUpperCase();
    const normalizedTarget = String(targetCurrency).toUpperCase();

    if (normalizedBase === normalizedTarget) {
      return {
        rate: 1,
        effectiveAt: new Date(effectiveAt).toISOString(),
        baseCurrency: normalizedBase,
        targetCurrency: normalizedTarget,
        sourceZone: sourceZone || null,
        targetZone: targetZone || null,
      };
    }

    const directRates = this.rateCache.get(
      this.buildKey(normalizedBase, normalizedTarget),
    );

    if (directRates?.length) {
      const directSnapshot = this.findSnapshot(
        directRates,
        effectiveAt,
        sourceZone,
        targetZone,
      );

      if (directSnapshot) {
        return {
          rate: Number(directSnapshot.rate),
          effectiveAt: new Date(directSnapshot.effectiveAt).toISOString(),
          baseCurrency: normalizedBase,
          targetCurrency: normalizedTarget,
          sourceZone: directSnapshot.sourceZone || sourceZone || null,
          targetZone: directSnapshot.targetZone || targetZone || null,
        };
      }
    }

    const reverseRates = this.rateCache.get(
      this.buildKey(normalizedTarget, normalizedBase),
    );

    if (reverseRates?.length) {
      const reverseSnapshot = this.findSnapshot(
        reverseRates,
        effectiveAt,
        targetZone,
        sourceZone,
      );

      if (reverseSnapshot) {
        return {
          rate: Number((1 / Number(reverseSnapshot.rate)).toFixed(6)),
          effectiveAt: new Date(reverseSnapshot.effectiveAt).toISOString(),
          baseCurrency: normalizedBase,
          targetCurrency: normalizedTarget,
          sourceZone: sourceZone || reverseSnapshot.targetZone || null,
          targetZone: targetZone || reverseSnapshot.sourceZone || null,
        };
      }
    }

    throw new AppError(
      `Missing currency conversion rate for ${normalizedBase} to ${normalizedTarget}`,
      400,
    );
  }

  getExchangeQuote({
    amount,
    baseCurrency,
    targetCurrency,
    effectiveAt,
    sourceZone,
    targetZone,
  }) {
    const snapshot = this.getConversionSnapshot({
      baseCurrency,
      targetCurrency,
      effectiveAt,
      sourceZone,
      targetZone,
    });

    return {
      ...snapshot,
      exchangedAmount: Number((Number(amount) * snapshot.rate).toFixed(2)),
    };
  }

  getCacheMetadata() {
    return {
      currencyPairs: this.rateCache.size,
      rows: this.totalRateRows,
      lastLoadedAt: this.lastLoadedAt,
    };
  }
}

module.exports = new CurrencyService();
