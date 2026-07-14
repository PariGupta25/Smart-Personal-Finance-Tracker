const express = require("express");

const router = express.Router();

const expenseController = require("../controllers/expenseController");

const authenticateToken = require("../middleware/authMiddleware");

router.post(
    "/add",
    authenticateToken,
    expenseController.addExpense
);

router.get(
    "/all",
    authenticateToken,
    expenseController.getAllExpenses
);

router.put(
    "/update/:id",
    authenticateToken,
    expenseController.updateExpense
);

router.delete(
    "/delete/:id",
    authenticateToken,
    expenseController.deleteExpense
);
module.exports = router;