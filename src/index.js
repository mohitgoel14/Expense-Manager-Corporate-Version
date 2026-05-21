const app = require("./app");
const env = require("./config/env");
const initializeDatabase = require("./db/init");
const { connect, close } = require("./db/connection");
const currencyService = require("./services/currencyService");
const logger = require("./utils/logger");

async function bootstrap() {
  await connect();
  await initializeDatabase();
  await currencyService.loadRatesToMemory();

  const server = app.listen(env.port, () => {
    logger.info({ port: env.port }, "Expense service listening");
  });

  const gracefulShutdown = async (signal) => {
    logger.info({ signal }, "Shutting down expense service");
    server.close(async () => {
      await close();
      process.exit(0);
    });
  };

  process.on("SIGINT", gracefulShutdown);
  process.on("SIGTERM", gracefulShutdown);
}

bootstrap().catch((error) => {
  logger.error({ err: error }, "Failed to start expense service");
  process.exit(1);
});
