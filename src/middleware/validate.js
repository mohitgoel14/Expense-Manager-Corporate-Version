const AppError = require("../utils/AppError");

module.exports = function validate(schemas) {
  return function validationMiddleware(req, res, next) {
    for (const [segment, schema] of Object.entries(schemas)) {
      if (!schema) {
        continue;
      }

      const { error, value } = schema.validate(req[segment], {
        abortEarly: false,
        allowUnknown: false,
        stripUnknown: true,
        convert: true,
      });

      if (error) {
        return next(
          new AppError(`${segment} validation failed`, 400, {
            fields: error.details.map((detail) => ({
              message: detail.message,
              path: detail.path.join("."),
            })),
          }),
        );
      }

      req[segment] = value;
    }

    return next();
  };
};
