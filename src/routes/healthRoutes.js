const express = require("express");
const currencyService = require("../services/currencyService");

const router = express.Router();

router.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Expense service is healthy",
    data: {
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      currencyCache: currencyService.getCacheMetadata(),
    },
  });
});

module.exports = router;
