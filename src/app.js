const express = require("express");
const requestLogger = require("./middleware/requestLogger");
const errorHandler = require("./middleware/errorHandler");
const notFoundHandler = require("./middleware/notFoundHandler");
const userRoutes = require("./routes/userRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const employerRoutes = require("./routes/employerRoutes");
const healthRoutes = require("./routes/healthRoutes");

const app = express();

app.use(requestLogger);
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Expense manager backend is running",
    data: {
      endpoints: [
        "/api/health",
        "/api/users",
        "/api/expenses/:userId",
        "/api/employers/budget",
      ],
    },
  });
});

app.use("/api/health", healthRoutes);
app.use("/api/users", userRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/employers", employerRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
