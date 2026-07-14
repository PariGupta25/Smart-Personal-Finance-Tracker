const db = require("../config/db");

async function createUser(full_name, email, password) {
    const sql = `
        INSERT INTO users(full_name, email, password)
        VALUES (?, ?, ?)
    `;

    const [result] = await db.execute(sql, [
        full_name,
        email,
        password
    ]);

    return result;
}

module.exports = {
    createUser
};

async function findUserByEmail(email) {
    const sql = `
        SELECT * FROM users
        WHERE email = ?
    `;

    const [rows] = await db.execute(sql, [email]);

    return rows[0];
}

module.exports = {
    createUser,
    findUserByEmail
};