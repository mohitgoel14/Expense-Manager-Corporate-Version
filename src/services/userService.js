const userRepository = require("../repositories/userRepository");
const AppError = require("../utils/AppError");
const { serializeDocument } = require("../utils/serializer");

function validateRole(role) {
  if (!["employee", "employer"].includes(role)) {
    throw new AppError("role must be either employee or employer", 400);
  }
}

async function createUser(payload) {
  validateRole(payload.role);

  if (
    !payload.name ||
    !payload.employeeCode ||
    !payload.email ||
    !payload.department ||
    !payload.zone ||
    !payload.countryCode ||
    !payload.timezone ||
    !payload.currencyCode
  ) {
    throw new AppError(
      "name, employeeCode, email, department, zone, countryCode, timezone and currencyCode are required",
      400,
    );
  }

  const existingByCode = await userRepository.getUserByEmployeeCode(
    payload.employeeCode,
  );
  if (existingByCode) {
    throw new AppError("employeeCode already exists", 409);
  }

  const existingByEmail = await userRepository.getUserByEmail(payload.email);
  if (existingByEmail) {
    throw new AppError("email already exists", 409);
  }

  if (payload.role === "employee") {
    const employer = await userRepository.getUserById(payload.employerUserId);

    if (!employer) {
      throw new AppError(`Employer ${payload.employerUserId} not found`, 404);
    }

    if (employer.role !== "employer") {
      throw new AppError("employerUserId must belong to an employer", 400);
    }
  }

  const user = await userRepository.createUser(payload);
  return serializeDocument(user);
}

async function getUserById(userId) {
  const user = await userRepository.getUserById(userId);
  if (!user) {
    throw new AppError(`User ${userId} not found`, 404);
  }

  return user;
}

module.exports = {
  createUser,
  getUserById,
};
