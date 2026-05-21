const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const userController = require("../controllers/userController");
const validate = require("../middleware/validate");
const { createUserSchema } = require("../validation/schemas");

const router = express.Router();

router.post(
  "/",
  validate(createUserSchema),
  asyncHandler(userController.createUser),
);

module.exports = router;
