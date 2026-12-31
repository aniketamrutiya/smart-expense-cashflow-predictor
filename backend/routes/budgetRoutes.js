const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const {
  getBudgetsWithStatus,
  upsertBudget,
  deleteBudget,
} = require("../controllers/budgetController");

const router = express.Router();

router.use(protect);
router.get("/", getBudgetsWithStatus);
router.post("/", upsertBudget);
router.delete("/:id", deleteBudget);

module.exports = router;