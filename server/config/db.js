const mysql = require("mysql2");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const dbConfig = {
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "Finance_tracker",
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true
};

const pool = mysql.createPool(dbConfig);
const promisePool = pool.promise();

/**
 * Ensures the target database and required tables exist on startup.
 */
async function initDatabase() {
    const dbName = dbConfig.database;
    if (!/^[A-Za-z0-9_]+$/.test(dbName)) {
        throw new Error(`Invalid database name: ${dbName}`);
    }

    const bootstrapConn = await mysql.createConnection({
        host: dbConfig.host,
        user: dbConfig.user,
        password: dbConfig.password
    }).promise();

    try {
        await bootstrapConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
        await bootstrapConn.query(`USE \`${dbName}\``);

        await bootstrapConn.query(`
            CREATE TABLE IF NOT EXISTS \`users\` (
                \`user_id\` INT AUTO_INCREMENT PRIMARY KEY,
                \`full_name\` VARCHAR(100) NOT NULL,
                \`email\` VARCHAR(150) NOT NULL UNIQUE,
                \`password\` VARCHAR(255) NOT NULL,
                \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await bootstrapConn.query(`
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

        await bootstrapConn.query(`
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

        console.log(`MySQL connected and schema verified for "${dbName}".`);
    } finally {
        await bootstrapConn.end();
    }
}

module.exports = promisePool;
module.exports.initDatabase = initDatabase;
