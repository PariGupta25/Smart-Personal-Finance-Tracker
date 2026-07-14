const express = require("express");
const router = express.Router();

const incomeController = require("../controllers/incomeController");
const authenticateToken = require("../middleware/authMiddleware");

router.post(
    "/add",
    authenticateToken,
    incomeController.addIncome
);
router.get(
    "/all",
    authenticateToken,
    incomeController.getAllIncome
);
router.put(
    "/update/:id",
    authenticateToken,
    incomeController.updateIncome
);
router.delete(
    "/delete/:id",
    authenticateToken,
    incomeController.deleteIncome
);
module.exports = router;