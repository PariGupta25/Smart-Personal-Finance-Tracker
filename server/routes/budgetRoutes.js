const express = require("express");
const router = express.Router();

const budgetController = require("../controllers/budgetController");
const authenticateToken = require("../middleware/authMiddleware");

router.post("/set", authenticateToken, budgetController.setBudget);
router.get("/all", authenticateToken, budgetController.getAllBudgets);
router.delete("/delete/:id", authenticateToken, budgetController.deleteBudget);

module.exports = router;
