# Smart Personal Finance Tracker (MySQL DBMS Project)

A database-driven web application built around a **normalized MySQL relational database** for managing personal income, expenses, monthly category budgets, savings goals, and transaction audit logs.

## Skills

`MySQL` · `SQL` · `Database Design (3NF)` · `ER Modeling` · `ACID Transactions` · `Indexing & Views` · `HTML` · `CSS`

## Project Highlights

- Developed a database-driven web application for managing income and expense records.
- Designed a normalized MySQL database and implemented database operations for handling financial records and user data.
- Implemented SQL queries and database relationships to support application workflows.
- Built a responsive web interface for efficient data entry and management.

---

## Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o{ INCOME : records
    USERS ||--o{ EXPENSE : incurs
    USERS ||--o{ BUDGETS : sets
    USERS ||--o{ SAVINGS_GOALS : tracks
    USERS ||--o{ TRANSACTION_AUDIT_LOG : generates

    USERS {
        int user_id PK
        varchar full_name
        varchar email UK
        varchar password
        timestamp created_at
    }

    INCOME {
        int income_id PK
        int user_id FK
        varchar source
        decimal amount "CHECK > 0"
        date income_date
        text notes
        timestamp created_at
    }

    EXPENSE {
        int expense_id PK
        int user_id FK
        varchar category
        decimal amount "CHECK > 0"
        date expense_date
        text notes
        timestamp created_at
    }

    BUDGETS {
        int budget_id PK
        int user_id FK
        varchar category "UNIQUE(user_id, category)"
        decimal monthly_limit "CHECK > 0"
        timestamp created_at
    }

    SAVINGS_GOALS {
        int goal_id PK
        int user_id FK
        varchar goal_name
        decimal target_amount "CHECK > 0"
        decimal saved_amount "CHECK >= 0"
        date target_date
        enum status "Active | Completed"
        timestamp created_at
    }

    TRANSACTION_AUDIT_LOG {
        int log_id PK
        int user_id FK
        enum action_type "INSERT | UPDATE | DELETE | TRANSFER"
        varchar entity_name
        int record_id
        varchar details
        timestamp created_at
    }
```

---

## DBMS Architecture & Concepts Demonstrated

1. **Normalization (3NF):**
   - Atomic columns in every table (1NF), single-column surrogate primary keys preventing partial dependencies (2NF), and separated entity tables (`users`, `income`, `expense`, `budgets`, `savings_goals`, `transaction_audit_log`) linked via `user_id` foreign keys without transitive dependencies (3NF).
2. **Data Integrity & Constraints:**
   - `PRIMARY KEY`, `FOREIGN KEY ... ON DELETE CASCADE`, `UNIQUE (user_id, category)` on `budgets`, `UNIQUE (email)` on `users`, `NOT NULL`, and `CHECK` constraints (`amount > 0`, `monthly_limit > 0`, `target_amount > 0`, `saved_amount >= 0`).
3. **Indexing & Query Optimization:**
   - Composite indexes (`idx_income_user_date`, `idx_expense_user_date`, `idx_expense_user_cat_date`, `idx_goals_user_status`, `idx_audit_user_created`) paired with **sargable date-range predicates** (`>= start AND < DATE_ADD(start, INTERVAL 1 MONTH)`) instead of non-indexable `MONTH()`/`YEAR()` column functions.
4. **SQL Views:**
   - `v_category_spending` — Aggregates transaction count, total spent, and average expense per `(user_id, category)`.
   - `v_user_financial_summary` — Combines `users`, `income`, `expense`, and `savings_goals` via `LEFT JOIN` subqueries to compute lifetime totals, net balance, and total savings.
5. **ACID Transactions (`START TRANSACTION` / `COMMIT` / `ROLLBACK`):**
   - All record mutations and **Savings Goal Contributions** run inside explicit database transactions. Contributing to a goal locks the target row with `SELECT ... FOR UPDATE`, updates `savings_goals`, inserts a corresponding record in `expense`, and logs a `TRANSFER` event in `transaction_audit_log` atomically.
6. **Analytical SQL Queries:**
   - Documented in [`server/database/queries.sql`](server/database/queries.sql): `LEFT JOIN` budget utilization, `GROUP BY` + `HAVING` category aggregation, `DATE_FORMAT` 6-month trend analysis, `LIKE` search filtering, and `EXPLAIN` execution plan checks.

---

## Database & Application Files

```text
├── server/
│   ├── database/
│   │   ├── schema.sql       # Normalized tables, constraints, indexes, and SQL views
│   │   └── queries.sql      # Analytical SQL, joins, views, EXPLAIN, and ACID transactions
│   ├── config/db.js         # MySQL connection pool & automatic schema/view initialization
│   ├── models/              # Parameterized SQL queries & ACID transaction handlers
│   ├── controllers/         # Input validation & database operation orchestration
│   ├── routes/              # REST endpoints for database workflows
│   └── tests/               # Automated API & database workflow tests
└── client/                  # Responsive HTML/CSS web interface (includes one-click Demo Login)
```

---

## Setup & Execution

### Prerequisites
- Node.js (v18+)
- MySQL Server (local or cloud MySQL-compatible database)

### 1. Configure & Start Database Server
Create `server/.env` from `server/.env.example`:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=Finance_tracker
DB_SSL=false
JWT_SECRET=your_secret_key
```

```bash
cd server
npm install
npm start
```

Startup automatically runs schema initialization (`CREATE TABLE IF NOT EXISTS`, composite indexes, and `CREATE OR REPLACE VIEW`).

### 2. Start Web Interface

```bash
cd client
npm install
npm run dev
```

*(You can click **Try Demo Account (Sample Data)** on the login screen to auto-seed sample income, expenses, budgets, and savings goals in MySQL via an ACID transaction.)*

## Verification

```bash
# Database & endpoint tests
cd server
npm test

# Client lint & production build
cd ../client
npm run lint
npm run build
```

## Author

**Pari Gupta**
