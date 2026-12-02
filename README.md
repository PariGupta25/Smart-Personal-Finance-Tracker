# Smart Personal Finance Tracker

A database-driven full-stack web application for managing personal income and expense records, visualizing cash flow, and tracking overall balance.

## Skills & Technologies

**Core Skills:** `MySQL` · `HTML` · `CSS` · `SQL` · `Responsive Web Design`  
**Stack:** `React.js` · `Vite` · `Node.js` · `Express.js` · `Axios` · `JWT Authentication` · `Chart.js`

## Project Highlights

- Developed a database-driven web application for managing income and expense records.
- Designed a normalized MySQL database and implemented database operations for handling financial records and user data.
- Implemented SQL queries and database relationships to support application workflows.
- Built a responsive web interface for efficient data entry and management.

## Features

- User Registration & Login (`bcrypt` password hashing & JWT Authentication)
- Protected Client Routes & Automatic Token Handling
- Add, Edit, and Delete Income
- Add, Edit, and Delete Expenses
- Dashboard Summary (Total Income, Total Expense, Net Balance)
- Income vs. Expense Bar Chart
- Recent Income & Expense Records
- Logout Functionality

## Normalized MySQL Schema

Defined in [`server/database/schema.sql`](server/database/schema.sql) and automatically verified/created on server startup:

- **`users`**: `user_id` (PK), `full_name`, `email` (UNIQUE), `password`, `created_at`
- **`income`**: `income_id` (PK), `user_id` (FK -> `users.user_id` `ON DELETE CASCADE`), `source`, `amount`, `income_date`, `notes`, `created_at`
- **`expense`**: `expense_id` (PK), `user_id` (FK -> `users.user_id` `ON DELETE CASCADE`), `category`, `amount`, `expense_date`, `notes`, `created_at`

## Project Structure

```text
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Sidebar, SummaryCard, Charts, TransactionManager
│   │   ├── pages/           # Login, Register, Dashboard, Income, Expense
│   │   ├── services/        # Axios instance with auth interceptors
│   │   └── styles/          # CSS stylesheets (Auth.css, Dashboard.css)
│   └── package.json
└── server/                  # Node.js + Express backend
    ├── config/              # MySQL pool & automatic schema initialization (db.js)
    ├── controllers/         # Request handlers & validation
    ├── database/            # MySQL schema (schema.sql)
    ├── middleware/          # JWT verification middleware
    ├── models/              # Parameterized SQL queries
    ├── routes/              # REST API routes
    ├── tests/               # Backend API integration tests
    └── utils/               # Shared validation helpers
```

## Installation & Setup

### Prerequisites

- Node.js (v18+ recommended)
- MySQL Server running locally

### 1. Server

Create `server/.env` based on `server/.env.example`:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=Finance_tracker
JWT_SECRET=your_jwt_secret
```

```bash
cd server
npm install
npm start
```

### 2. Client

```bash
cd client
npm install
npm run dev
```

## API Endpoints

- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Authenticate and receive a JWT
- `GET /api/income/all` · `POST /api/income/add` · `PUT /api/income/update/:id` · `DELETE /api/income/delete/:id`
- `GET /api/expense/all` · `POST /api/expense/add` · `PUT /api/expense/update/:id` · `DELETE /api/expense/delete/:id`
- `GET /api/dashboard/summary` — Fetch aggregated total income, total expense, and balance
- `GET /test-db` — Verify MySQL connectivity

## Verification

```bash
# Frontend lint & build
cd client
npm run lint
npm run build

# Backend API tests
cd ../server
node --test tests/api.test.js
```

## Author

**Pari Gupta**
