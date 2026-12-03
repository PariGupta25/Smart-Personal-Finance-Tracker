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
            \`amount\` DECIMAL(12, 2) NOT NULL,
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
            \`amount\` DECIMAL(12, 2) NOT NULL,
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
            \`monthly_limit\` DECIMAL(12, 2) NOT NULL,
            \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY \`uniq_user_category\` (\`user_id\`, \`category\`),
            FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`user_id\`) ON DELETE CASCADE
        )
    `);
}

/**
 * Ensures the target database and required tables exist on startup.
 * Works with both local MySQL and managed MySQL services (e.g. Railway).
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
