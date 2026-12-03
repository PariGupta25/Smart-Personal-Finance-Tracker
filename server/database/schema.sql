CREATE DATABASE IF NOT EXISTS `Finance_tracker`;
USE `Finance_tracker`;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS `users` (
    `user_id` INT AUTO_INCREMENT PRIMARY KEY,
    `full_name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(150) NOT NULL UNIQUE,
    `password` VARCHAR(255) NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Income Table (1:N with users)
CREATE TABLE IF NOT EXISTS `income` (
    `income_id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `source` VARCHAR(150) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL CHECK (`amount` > 0),
    `income_date` DATE NOT NULL,
    `notes` TEXT,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_income_user_date` (`user_id`, `income_date`),
    FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE CASCADE
);

-- 3. Expense Table (1:N with users)
CREATE TABLE IF NOT EXISTS `expense` (
    `expense_id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `category` VARCHAR(150) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL CHECK (`amount` > 0),
    `expense_date` DATE NOT NULL,
    `notes` TEXT,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_expense_user_date` (`user_id`, `expense_date`),
    INDEX `idx_expense_user_cat_date` (`user_id`, `category`, `expense_date`),
    FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE CASCADE
);

-- 4. Budgets Table (1:N with users, unique category per user)
CREATE TABLE IF NOT EXISTS `budgets` (
    `budget_id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `category` VARCHAR(150) NOT NULL,
    `monthly_limit` DECIMAL(12, 2) NOT NULL CHECK (`monthly_limit` > 0),
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY `uniq_user_category` (`user_id`, `category`),
    FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE CASCADE
);

-- 5. Savings Goals Table (1:N with users, updated atomically via ACID transactions)
CREATE TABLE IF NOT EXISTS `savings_goals` (
    `goal_id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `goal_name` VARCHAR(150) NOT NULL,
    `target_amount` DECIMAL(12, 2) NOT NULL CHECK (`target_amount` > 0),
    `saved_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0 CHECK (`saved_amount` >= 0),
    `target_date` DATE,
    `status` ENUM('Active', 'Completed') NOT NULL DEFAULT 'Active',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_goals_user_status` (`user_id`, `status`),
    FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE CASCADE
);

-- 6. Transaction Audit Log Table (tracks INSERT/UPDATE/DELETE operations)
CREATE TABLE IF NOT EXISTS `transaction_audit_log` (
    `log_id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `action_type` ENUM('INSERT', 'UPDATE', 'DELETE', 'TRANSFER') NOT NULL,
    `entity_name` VARCHAR(50) NOT NULL,
    `record_id` INT NOT NULL,
    `details` VARCHAR(255) NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_audit_user_created` (`user_id`, `created_at`),
    FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE CASCADE
);

-- SQL View 1: Category-wise expense aggregation per user
CREATE OR REPLACE VIEW `v_category_spending` AS
SELECT
    `user_id`,
    `category`,
    COUNT(*) AS `transaction_count`,
    SUM(`amount`) AS `total_spent`,
    ROUND(AVG(`amount`), 2) AS `avg_spent`
FROM `expense`
GROUP BY `user_id`, `category`;

-- SQL View 2: Overall user financial summary across income, expenses, and savings
CREATE OR REPLACE VIEW `v_user_financial_summary` AS
SELECT
    u.`user_id`,
    u.`full_name`,
    IFNULL(inc.`total_income`, 0) AS `total_income`,
    IFNULL(exp.`total_expense`, 0) AS `total_expense`,
    IFNULL(inc.`total_income`, 0) - IFNULL(exp.`total_expense`, 0) AS `net_balance`,
    IFNULL(sg.`total_saved`, 0) AS `total_saved`
FROM `users` u
LEFT JOIN (
    SELECT `user_id`, SUM(`amount`) AS `total_income`
    FROM `income`
    GROUP BY `user_id`
) inc ON inc.`user_id` = u.`user_id`
LEFT JOIN (
    SELECT `user_id`, SUM(`amount`) AS `total_expense`
    FROM `expense`
    GROUP BY `user_id`
) exp ON exp.`user_id` = u.`user_id`
LEFT JOIN (
    SELECT `user_id`, SUM(`saved_amount`) AS `total_saved`
    FROM `savings_goals`
    GROUP BY `user_id`
) sg ON sg.`user_id` = u.`user_id`;
