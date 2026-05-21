# Expense Manager Backend

Backend expense service built with Express, native MongoDB driver, Joi validation, structured logging, and a layered MVC layout.

## Architecture

```text
src
├── app.js
├── index.js
├── config
│   └── env.js
├── controllers
│   ├── employerController.js
│   ├── expenseController.js
│   └── userController.js
├── db
│   ├── connection.js
│   └── init.js
├── middleware
│   ├── errorHandler.js
│   ├── notFoundHandler.js
│   ├── requestLogger.js
│   └── validate.js
├── repositories
│   ├── currencyRepository.js
│   ├── expenseRepository.js
│   └── userRepository.js
├── routes
│   ├── employerRoutes.js
│   ├── expenseRoutes.js
│   ├── healthRoutes.js
│   └── userRoutes.js
├── services
│   ├── currencyService.js
│   ├── employerService.js
│   ├── expenseService.js
│   └── userService.js
├── utils
│   ├── AppError.js
│   ├── asyncHandler.js
│   ├── logger.js
│   └── serializer.js
└── validation
    └── schemas.js
```

## Collections

The service uses three MongoDB collections.

### `users`

Stores both employees and employers.

- `role`: `employee` or `employer`
- `employeeCode`, `email`: unique indexes
- `zone`, `countryCode`, `timezone`, `currencyCode`: geography fields required for both employer and employee
- `employerUserId`: links an employee to the approving employer
- `departmentBudget`: budget owned by the employer
- `individualBudget`: budget owned by the employee

### `expenses`

Stores expense records for employees.

- `userId`: persisted on every expense
- `title`, `description`, `spentAt`, `place`, `amount`
- `zone`, `countryCode`, `timezone`
- `isEligible`, `reimbursementStatus`
- `employerCurrencyCode`: employer-side target currency at save time
- `employerConversionRate`: exact conversion rate used on that day
- `exchangedAmount`: amount converted into employer currency
- `exchangeRateDate`: effective rate date used for the snapshot

### `currency_rates`

Stores currency conversion rows loaded into server memory on startup.

- `baseCurrency`, `targetCurrency`
- `sourceZone`, `targetZone`
- `sourceTimezone`, `targetTimezone`
- `rate`
- `effectiveAt`

## Validation layer

Joi-based request validation runs before controllers.

- `POST /api/users`: validates employer or employee creation payloads
- `POST /api/expenses/:userId`: validates single or bulk expense payloads
- `GET /api/expenses/:userId`: validates params and filters
- `GET /api/employers/budget`: validates employer review query params

Validation failures return HTTP `400` with a field-level `details.fields` array.

## Runtime setup

### 1. Install dependencies

```bash
cd interview_payoneer
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Example `.env`:

```env
PORT=3000
LOG_LEVEL=info
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB_NAME=expense_manager
```

### 3. Insert currency rate data into MongoDB

Start `mongosh` and run the following query before saving expenses.

```javascript
use expense_manager

db.currency_rates.insertMany([
  {
    baseCurrency: "INR",
    targetCurrency: "USD",
    sourceZone: "APAC",
    targetZone: "NA",
    sourceTimezone: "Asia/Kolkata",
    targetTimezone: "America/New_York",
    rate: 0.0120,
    effectiveAt: ISODate("2026-05-01T00:00:00.000Z")
  },
  {
    baseCurrency: "INR",
    targetCurrency: "GBP",
    sourceZone: "APAC",
    targetZone: "EMEA",
    sourceTimezone: "Asia/Kolkata",
    targetTimezone: "Europe/London",
    rate: 0.0094,
    effectiveAt: ISODate("2026-05-01T00:00:00.000Z")
  },
  {
    baseCurrency: "INR",
    targetCurrency: "EUR",
    sourceZone: "APAC",
    targetZone: "EMEA",
    sourceTimezone: "Asia/Kolkata",
    targetTimezone: "Europe/Madrid",
    rate: 0.0109,
    effectiveAt: ISODate("2026-05-01T00:00:00.000Z")
  },
  {
    baseCurrency: "INR",
    targetCurrency: "AED",
    sourceZone: "APAC",
    targetZone: "MEA",
    sourceTimezone: "Asia/Kolkata",
    targetTimezone: "Asia/Dubai",
    rate: 0.0441,
    effectiveAt: ISODate("2026-05-01T00:00:00.000Z")
  },
  {
    baseCurrency: "INR",
    targetCurrency: "SGD",
    sourceZone: "APAC",
    targetZone: "APAC",
    sourceTimezone: "Asia/Kolkata",
    targetTimezone: "Asia/Singapore",
    rate: 0.0161,
    effectiveAt: ISODate("2026-05-01T00:00:00.000Z")
  }
])
```

If you want multiple daily snapshots, insert another row with the same currency pair and zones but a different `effectiveAt`.

### 4. Start the API

```bash
npm start
```

Detailed server startup steps:

1. Make sure MongoDB is running locally or reachable through the `MONGODB_URI` configured in `.env`.
2. Open a terminal inside the `interview_payoneer` folder.
3. Install dependencies once with `npm install`.
4. Ensure your `.env` file is present and points to the correct MongoDB instance and database name.
5. Insert currency rows into the `currency_rates` collection before starting the API.
6. Start the server with `npm start`.
7. Wait for the server log showing that MongoDB indexes were initialized and the expense service is listening on the configured port.
8. Verify the server is up by calling `GET http://localhost:3000/api/health`.

If you want auto-restart during development, use:

```bash
npm run dev
```

Expected startup flow:

```text
1. App connects to MongoDB.
2. Required collection indexes are created.
3. Currency rates are loaded into in-memory cache.
4. Express starts listening on PORT.
```

## Full end-to-end curl flow

### 1. Health check

```bash
curl --request GET http://localhost:3000/api/health
```

### 2. Create an employer

```bash
curl --request POST http://localhost:3000/api/users \
  --header 'Content-Type: application/json' \
  --data '{
    "role": "employer",
    "name": "Alice Carter",
    "employeeCode": "MGR-9001",
    "mobile": "+1-202-555-0100",
    "email": "alice.carter@company.com",
    "department": "Engineering",
    "zone": "NA",
    "countryCode": "US",
    "timezone": "America/New_York",
    "currencyCode": "USD",
    "departmentBudget": 15000
  }'
```

Sample response:

```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": "682d7a8d4d80af2fd8ad6121",
    "role": "employer",
    "name": "Alice Carter",
    "employeeCode": "MGR-9001",
    "mobile": "+1-202-555-0100",
    "email": "alice.carter@company.com",
    "department": "Engineering",
    "zone": "NA",
    "countryCode": "US",
    "timezone": "America/New_York",
    "currencyCode": "USD",
    "employerUserId": null,
    "departmentBudget": 15000,
    "individualBudget": 0,
    "createdAt": "2026-05-21T10:20:00.000Z",
    "updatedAt": "2026-05-21T10:20:00.000Z"
  }
}
```

Save the returned employer `id` and reuse it in the next step.

### 3. Create an employee

```bash
curl --request POST http://localhost:3000/api/users \
  --header 'Content-Type: application/json' \
  --data '{
    "role": "employee",
    "name": "Ravi Sharma",
    "employeeCode": "EMP-1001",
    "mobile": "+91-9876543210",
    "email": "ravi.sharma@company.com",
    "department": "Engineering",
    "zone": "APAC",
    "countryCode": "IN",
    "timezone": "Asia/Kolkata",
    "currencyCode": "INR",
    "employerUserId": "682d7a8d4d80af2fd8ad6121",
    "individualBudget": 2200
  }'
```

Save the returned employee `id` and reuse it below.

### 4. Save one expense

```bash
curl --request POST http://localhost:3000/api/expenses/682d7b124d80af2fd8ad6122 \
  --header 'Content-Type: application/json' \
  --data '{
    "title": "Client dinner",
    "description": "Dinner with partner team",
    "spentAt": "2026-05-12T19:30:00.000Z",
    "place": "Bengaluru",
    "amount": 3200,
    "currencyCode": "INR",
    "countryCode": "IN",
    "timezone": "Asia/Kolkata",
    "zone": "APAC",
    "isEligible": true,
    "reimbursementStatus": "pending"
  }'
```

Sample response fragment:

```json
{
  "success": true,
  "message": "Expense payload saved successfully",
  "data": {
    "createdCount": 1,
    "expenses": [
      {
        "id": "682d7bb54d80af2fd8ad6123",
        "userId": "682d7b124d80af2fd8ad6122",
        "title": "Client dinner",
        "amount": 3200,
        "currencyCode": "INR",
        "employerCurrencyCode": "USD",
        "employerConversionRate": 0.012,
        "exchangedAmount": 38.4,
        "exchangeRateDate": "2026-05-01T00:00:00.000Z"
      }
    ]
  }
}
```

### 5. Save multiple expenses

```bash
curl --request POST http://localhost:3000/api/expenses/682d7b124d80af2fd8ad6122 \
  --header 'Content-Type: application/json' \
  --data '{
    "expenses": [
      {
        "title": "Taxi",
        "description": "Airport transfer",
        "spentAt": "2026-05-13T08:15:00.000Z",
        "place": "Bengaluru",
        "amount": 850,
        "currencyCode": "INR",
        "countryCode": "IN",
        "timezone": "Asia/Kolkata",
        "zone": "APAC",
        "isEligible": true,
        "reimbursementStatus": "pending"
      },
      {
        "title": "Notebook",
        "description": "Personal stationery",
        "spentAt": "2026-05-14T13:00:00.000Z",
        "place": "Bengaluru",
        "amount": 199,
        "currencyCode": "INR",
        "countryCode": "IN",
        "timezone": "Asia/Kolkata",
        "zone": "APAC",
        "isEligible": false,
        "reimbursementStatus": "pending"
      }
    ]
  }'
```

### 6. Fetch all expenses for the employee

```bash
curl --request GET 'http://localhost:3000/api/expenses/682d7b124d80af2fd8ad6122'
```

### 7. Fetch only reimbursement-eligible expenses

```bash
curl --request GET 'http://localhost:3000/api/expenses/682d7b124d80af2fd8ad6122?isEligible=true&month=5&year=2026'
```

### 8. Fetch employer budget overview

```bash
curl --request GET 'http://localhost:3000/api/employers/budget?employerUserId=682d7a8d4d80af2fd8ad6121&employeeUserId=682d7b124d80af2fd8ad6122&employeeCode=EMP-1001&month=5&year=2026'
```

Sample response fragment:

```json
{
  "success": true,
  "message": "Employer budget overview fetched successfully",
  "data": {
    "employer": {
      "id": "682d7a8d4d80af2fd8ad6121",
      "zone": "NA",
      "currencyCode": "USD",
      "departmentBudget": 15000
    },
    "employee": {
      "id": "682d7b124d80af2fd8ad6122",
      "zone": "APAC",
      "currencyCode": "INR",
      "individualBudget": 2200
    },
    "totals": {
      "submittedAmount": 4249,
      "eligibleReimbursementAmount": 48.6,
      "employerCurrency": "USD",
      "departmentBudgetRemaining": 14951.4,
      "employeeBudgetRemaining": 2151.4
    }
  }
}
```

## Error format

```json
{
  "success": false,
  "message": "body validation failed",
  "details": {
    "fields": [
      {
        "message": "\"zone\" is required",
        "path": "zone"
      }
    ]
  }
}
```

Common errors:

- `400`: validation errors, missing conversion rate, malformed ids, wrong role references
- `404`: employer or employee not found
- `409`: duplicate `employeeCode` or `email`
- `500`: unexpected server failures

## Request flow

### Expense creation flow

1. Joi validates route params and request body.
2. Service loads the employee and linked employer from MongoDB.
3. Currency rows already loaded into memory are filtered by currency pair, zone pair, and `effectiveAt <= spentAt`.
4. The selected rate snapshot is saved on the expense as `employerConversionRate`, `exchangedAmount`, and `exchangeRateDate`.
5. The expense is stored with `userId` and employer snapshot fields.

### Employer review flow

1. Joi validates employer query parameters.
2. Service verifies the employer and employee relationship.
3. Employee expenses are fetched from MongoDB.
4. Totals are computed in employer currency using the stored expense snapshot fields.

## Notes

- No mock users are inserted automatically.
- Currency rate data is also not seeded; insert it yourself with the `mongosh` query above.
- Because rates are cached in memory at startup, restart the API after inserting or changing `currency_rates` documents.
