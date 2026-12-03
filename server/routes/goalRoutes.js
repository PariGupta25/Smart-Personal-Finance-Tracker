const express = require("express");
const router = express.Router();

const goalController = require("../controllers/goalController");
const authenticateToken = require("../middleware/authMiddleware");

router.post("/add", authenticateToken, goalController.createGoal);
router.get("/all", authenticateToken, goalController.getAllGoals);
router.post("/contribute/:id", authenticateToken, goalController.contributeToGoal);
router.delete("/delete/:id", authenticateToken, goalController.deleteGoal);

module.exports = router;
