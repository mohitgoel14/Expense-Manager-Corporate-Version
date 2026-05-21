const pino = require("pino");
const env = require("../config/env");

const logger = pino({
  level: env.logLevel,
  base: {
    service: "expense-service",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

module.exports = logger;
