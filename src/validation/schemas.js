const Joi = require("joi");

const objectId = Joi.string().length(24).hex();
const reimbursementStatuses = ["pending", "approved", "rejected"];

const expenseItemSchema = Joi.object({
  title: Joi.string().trim().min(2).max(120).required(),
  description: Joi.string().trim().allow("").max(1000).default(""),
  spentAt: Joi.date().iso().required(),
  place: Joi.string().trim().min(2).max(120).required(),
  amount: Joi.number().min(0).required(),
  currencyCode: Joi.string().trim().uppercase().length(3).required(),
  countryCode: Joi.string().trim().uppercase().length(2).required(),
  timezone: Joi.string().trim().min(3).max(100).required(),
  zone: Joi.string().trim().min(2).max(50).required(),
  isEligible: Joi.boolean().required(),
  reimbursementStatus: Joi.string()
    .trim()
    .valid(...reimbursementStatuses)
    .default("pending"),
});

const createUserSchema = {
  body: Joi.object({
    role: Joi.string().trim().valid("employee", "employer").required(),
    name: Joi.string().trim().min(2).max(120).required(),
    employeeCode: Joi.string().trim().min(3).max(50).required(),
    mobile: Joi.string().trim().min(7).max(30).allow(null, ""),
    email: Joi.string().trim().email().required(),
    department: Joi.string().trim().min(2).max(120).required(),
    zone: Joi.string().trim().min(2).max(50).required(),
    countryCode: Joi.string().trim().uppercase().length(2).required(),
    timezone: Joi.string().trim().min(3).max(100).required(),
    currencyCode: Joi.string().trim().uppercase().length(3).required(),
    employerUserId: Joi.when("role", {
      is: "employee",
      then: objectId.required(),
      otherwise: Joi.any().strip(),
    }),
    departmentBudget: Joi.number().min(0).default(0),
    individualBudget: Joi.number().min(0).default(0),
  }).required(),
};

const createExpenseSchema = {
  params: Joi.object({
    userId: objectId.required(),
  }).required(),
  body: Joi.alternatives()
    .try(
      expenseItemSchema,
      Joi.object({
        expenses: Joi.array().items(expenseItemSchema).min(1).required(),
      }).required(),
    )
    .required(),
};

const getExpensesSchema = {
  params: Joi.object({
    userId: objectId.required(),
  }).required(),
  query: Joi.object({
    isEligible: Joi.boolean().truthy("true").falsy("false"),
    month: Joi.number().integer().min(1).max(12),
    year: Joi.number().integer().min(2000).max(2100),
  }).required(),
};

const employerBudgetSchema = {
  query: Joi.object({
    employerUserId: objectId.required(),
    employeeUserId: objectId.required(),
    employeeCode: Joi.string().trim().min(3).max(50).required(),
    month: Joi.number().integer().min(1).max(12),
    year: Joi.number().integer().min(2000).max(2100),
  }).required(),
};

module.exports = {
  createUserSchema,
  createExpenseSchema,
  getExpensesSchema,
  employerBudgetSchema,
};
