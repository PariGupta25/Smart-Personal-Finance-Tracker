const mysql = require("mysql2");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const dbConfig = {
    host: process.env.DB_HOST || process.env.MYSQLHOST || "localhost",
    port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
    user: process.env.DB_USER || process.env.MYSQLUSER || "root",
    password: process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD ?? "",
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || "Finance_tracker",
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true,
    ...(process.env.DB_SSL === "strict"
        ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } }
        : process.env.DB_SSL === "true"
            ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: false } }
            : {})
};

const pool = mysql.createPool(dbConfig);
const promisePool = pool.promise();

async function ensureIndex(connection, tableName, indexName, columnsSql) {
    const [rows] = await connection.query(
        `SELECT COUNT(*) AS cnt
         FROM information_schema.statistics
         WHERE table_schema = DATABASE()
           AND table_name = ?
           AND index_name = ?`,
        [tableName, indexName]
    );
    if (Number(rows[0]?.cnt || 0) === 0) {
        await connection.query(
            `CREATE INDEX \`${indexName}\` ON \`${tableName}\` (${columnsSql})`
        );
    }
}

async function ensureTables(connection) {
    await connection.query(`
        CREATE TABLE IF NOT EXISTS \`users\` (
            \`user_id\` INT AUTO_INCREMENT PRIMARY KEY,
            \`full_name\` VARCHAR(100) NOT NULL,
            \`email\` VARCHAR(150) NOT NULL UNIQUE,
            \`password\` VARCHAR(255) NOT NULL,
            \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await connection.query(`
        CREATE TABLE IF NOT EXISTS \`income\` (
            \`income_id\` INT AUTO_INCREMENT PRIMARY KEY,
            \`user_id\` INT NOT NULL,
            \`source\` VARCHAR(150) NOT NULL,
            \`amount\` DECIMAL(12, 2) NOT NULL CHECK (\`amount\` > 0),
            \`income_date\` DATE NOT NULL,
            \`notes\` TEXT,
            \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`user_id\`) ON DELETE CASCADE
        )
    `);

    await connection.query(`
        CREATE TABLE IF NOT EXISTS \`expense\` (
            \`expense_id\` INT AUTO_INCREMENT PRIMARY KEY,
            \`user_id\` INT NOT NULL,
            \`category\` VARCHAR(150) NOT NULL,
            \`amount\` DECIMAL(12, 2) NOT NULL CHECK (\`amount\` > 0),
            \`expense_date\` DATE NOT NULL,
            \`notes\` TEXT,
            \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`user_id\`) ON DELETE CASCADE
        )
    `);

    await connection.query(`
        CREATE TABLE IF NOT EXISTS \`budgets\` (
            \`budget_id\` INT AUTO_INCREMENT PRIMARY KEY,
            \`user_id\` INT NOT NULL,
            \`category\` VARCHAR(150) NOT NULL,
            \`monthly_limit\` DECIMAL(12, 2) NOT NULL CHECK (\`monthly_limit\` > 0),
            \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY \`uniq_user_category\` (\`user_id\`, \`category\`),
            FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`user_id\`) ON DELETE CASCADE
        )
    `);

    await connection.query(`
        CREATE TABLE IF NOT EXISTS \`savings_goals\` (
            \`goal_id\` INT AUTO_INCREMENT PRIMARY KEY,
            \`user_id\` INT NOT NULL,
            \`goal_name\` VARCHAR(150) NOT NULL,
            \`target_amount\` DECIMAL(12, 2) NOT NULL CHECK (\`target_amount\` > 0),
            \`saved_amount\` DECIMAL(12, 2) NOT NULL DEFAULT 0 CHECK (\`saved_amount\` >= 0),
            \`target_date\` DATE,
            \`status\` ENUM('Active', 'Completed') NOT NULL DEFAULT 'Active',
            \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`user_id\`) ON DELETE CASCADE
        )
    `);

    await connection.query(`
        CREATE TABLE IF NOT EXISTS \`transaction_audit_log\` (
            \`log_id\` INT AUTO_INCREMENT PRIMARY KEY,
            \`user_id\` INT NOT NULL,
            \`action_type\` ENUM('INSERT', 'UPDATE', 'DELETE', 'TRANSFER') NOT NULL,
            \`entity_name\` VARCHAR(50) NOT NULL,
            \`record_id\` INT NOT NULL,
            \`details\` VARCHAR(255) NOT NULL,
            \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`user_id\`) ON DELETE CASCADE
        )
    `);

    await ensureIndex(connection, "income", "idx_income_user_date", "`user_id`, `income_date`");
    await ensureIndex(connection, "expense", "idx_expense_user_date", "`user_id`, `expense_date`");
    await ensureIndex(connection, "expense", "idx_expense_user_cat_date", "`user_id`, `category`, `expense_date`");
    await ensureIndex(connection, "savings_goals", "idx_goals_user_status", "`user_id`, `status`");
    await ensureIndex(connection, "transaction_audit_log", "idx_audit_user_created", "`user_id`, `created_at`");

    await connection.query(`
        CREATE OR REPLACE VIEW \`v_category_spending\` AS
        SELECT
            \`user_id\`,
            \`category\`,
            COUNT(*) AS \`transaction_count\`,
            SUM(\`amount\`) AS \`total_spent\`,
            ROUND(AVG(\`amount\`), 2) AS \`avg_spent\`
        FROM \`expense\`
        GROUP BY \`user_id\`, \`category\`
    `);

    await connection.query(`
        CREATE OR REPLACE VIEW \`v_user_financial_summary\` AS
        SELECT
            u.\`user_id\`,
            u.\`full_name\`,
            IFNULL(inc.\`total_income\`, 0) AS \`total_income\`,
            IFNULL(exp.\`total_expense\`, 0) AS \`total_expense\`,
            IFNULL(inc.\`total_income\`, 0) - IFNULL(exp.\`total_expense\`, 0) AS \`net_balance\`,
            IFNULL(sg.\`total_saved\`, 0) AS \`total_saved\`
        FROM \`users\` u
        LEFT JOIN (
            SELECT \`user_id\`, SUM(\`amount\`) AS \`total_income\`
            FROM \`income\`
            GROUP BY \`user_id\`
        ) inc ON inc.\`user_id\` = u.\`user_id\`
        LEFT JOIN (
            SELECT \`user_id\`, SUM(\`amount\`) AS \`total_expense\`
            FROM \`expense\`
            GROUP BY \`user_id\`
        ) exp ON exp.\`user_id\` = u.\`user_id\`
        LEFT JOIN (
            SELECT \`user_id\`, SUM(\`saved_amount\`) AS \`total_saved\`
            FROM \`savings_goals\`
            GROUP BY \`user_id\`
        ) sg ON sg.\`user_id\` = u.\`user_id\`
    `);
}

/**
 * Ensures the target database, tables, indexes, and SQL views exist on startup.
 * Works with both local MySQL and managed MySQL services (e.g. TiDB Cloud).
 */
async function initDatabase() {
    const dbName = dbConfig.database;
    if (!/^[A-Za-z0-9_]+$/.test(dbName)) {
        throw new Error(`Invalid database name: ${dbName}`);
    }

    try {
        await ensureTables(promisePool);
        console.log(`MySQL connected and schema verified for "${dbName}".`);
        return;
    } catch (err) {
        if (err.code !== "ER_BAD_DB_ERROR") {
            throw err;
        }
    }

    const bootstrapConn = await mysql.createConnection({
        host: dbConfig.host,
        port: dbConfig.port,
        user: dbConfig.user,
        password: dbConfig.password,
        ...(dbConfig.ssl ? { ssl: dbConfig.ssl } : {})
    }).promise();

    try {
        await bootstrapConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
        await bootstrapConn.query(`USE \`${dbName}\``);
        await ensureTables(bootstrapConn);
        console.log(`MySQL connected and schema verified for "${dbName}".`);
    } finally {
        await bootstrapConn.end();
    }
}

module.exports = promisePool;
module.exports.initDatabase = initDatabase;
