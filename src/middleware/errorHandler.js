const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

module.exports = function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    next(err);
    return;
  }

  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message = err.message || "Internal server error";

  logger.error(
    {
      err,
      requestId: req.id,
      path: req.originalUrl,
      method: req.method,
    },
    "Request failed",
  );

  res.status(statusCode).json({
    success: false,
    message,
    details: err.details || null,
  });
};
