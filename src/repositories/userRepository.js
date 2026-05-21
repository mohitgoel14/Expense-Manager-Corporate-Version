const { getCollection, toObjectId } = require("../db/connection");

function getUsersCollection() {
  return getCollection("users");
}

async function createUser(user) {
  const now = new Date();
  const document = {
    role: user.role,
    name: user.name,
    employeeCode: user.employeeCode,
    mobile: user.mobile || null,
    email: user.email,
    department: user.department,
    zone: user.zone,
    countryCode: user.countryCode,
    timezone: user.timezone,
    currencyCode: user.currencyCode,
    employerUserId: user.employerUserId
      ? toObjectId(user.employerUserId)
      : null,
    departmentBudget: Number(user.departmentBudget || 0),
    individualBudget: Number(user.individualBudget || 0),
    createdAt: now,
    updatedAt: now,
  };

  const result = await getUsersCollection().insertOne(document);
  return getUserById(result.insertedId);
}

function getUserById(userId) {
  return getUsersCollection().findOne({ _id: toObjectId(userId) });
}

function getUserByEmployeeCode(employeeCode) {
  return getUsersCollection().findOne({ employeeCode });
}

function getUserByEmail(email) {
  return getUsersCollection().findOne({ email });
}

function getEmployeeForEmployer(employeeUserId, employeeCode, employerUserId) {
  return getUsersCollection().findOne({
    _id: toObjectId(employeeUserId),
    employeeCode,
    role: "employee",
    employerUserId: toObjectId(employerUserId),
  });
}

module.exports = {
  createUser,
  getUserById,
  getUserByEmployeeCode,
  getUserByEmail,
  getEmployeeForEmployer,
};
