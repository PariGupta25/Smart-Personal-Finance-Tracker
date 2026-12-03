# Smart Personal Finance Tracker

A database-driven web application for managing personal income and expense records, visualizing cash flow, and tracking overall balance.

## Skills

`MySQL` · `HTML` · `CSS` · `SQL` · `Responsive Web Design`

## Project Highlights

- Developed a database-driven web application for managing income and expense records.
- Designed a normalized MySQL database and implemented database operations for handling financial records and user data.
- Implemented SQL queries and database relationships to support application workflows.
- Built a responsive web interface for efficient data entry and management.

## Features

- User Registration & Login
- Add, Edit, and Delete Income & Expense Records
- Month-Wise Filtering & CSV Export
- Dashboard Summary (Total Income, Total Expense, Net Balance)
- Income vs. Expense Visual Chart & Category-Wise Expense Breakdown
- Monthly Category Budgets with SQL `LEFT JOIN` Spending Tracking
- Recent Income & Expense Records
- Responsive Desktop & Mobile Web Interface
- Logout Functionality

## Normalized MySQL Schema

Defined in [`server/database/schema.sql`](server/database/schema.sql) and automatically verified/created on startup:

- **`users`**: `user_id` (PK), `full_name`, `email` (UNIQUE), `password`, `created_at`
- **`income`**: `income_id` (PK), `user_id` (FK -> `users.user_id` `ON DELETE CASCADE`), `source`, `amount`, `income_date`, `notes`, `created_at`
- **`expense`**: `expense_id` (PK), `user_id` (FK -> `users.user_id` `ON DELETE CASCADE`), `category`, `amount`, `expense_date`, `notes`, `created_at`
- **`budgets`**: `budget_id` (PK), `user_id` (FK -> `users.user_id` `ON DELETE CASCADE`), `category`, `monthly_limit`, `created_at` (`UNIQUE (user_id, category)`)

## Project Structure

```text
├── client/                  # Frontend web interface (HTML, CSS, UI pages)
└── server/                  # Backend database operations & SQL queries
    ├── config/              # MySQL connection pool & schema initialization (db.js)
    ├── controllers/         # Request handling & input validation
    ├── database/            # MySQL schema (schema.sql)
    ├── middleware/          # Access control middleware
    ├── models/              # Parameterized SQL queries
    ├── routes/              # Application routes
    ├── tests/               # Database & endpoint tests
    └── utils/               # Shared validation helpers
```

## Installation & Setup

### Prerequisites

- Node.js (v18+ recommended)
- MySQL Server running locally

### 1. Database & Server Setup

Create `server/.env` based on `server/.env.example`:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=Finance_tracker
JWT_SECRET=your_secret_key
```

```bash
cd server
npm install
npm start
```

### 2. Client Setup

```bash
cd client
npm install
npm run dev
```

## Database & Application Operations

- `POST /api/auth/register` — Create a new user record
- `POST /api/auth/login` — Authenticate an existing user
- `GET /api/income/all` · `POST /api/income/add` · `PUT /api/income/update/:id` · `DELETE /api/income/delete/:id`
- `GET /api/expense/all` · `POST /api/expense/add` · `PUT /api/expense/update/:id` · `DELETE /api/expense/delete/:id`
- `GET /api/dashboard/summary` — Query aggregated total income, total expense, and balance
- `GET /test-db` — Verify MySQL connectivity

## Verification

```bash
# Client lint & build
cd client
npm run lint
npm run build

# Server tests
cd ../server
node --test tests/api.test.js
```

## Author

**Pari Gupta**
