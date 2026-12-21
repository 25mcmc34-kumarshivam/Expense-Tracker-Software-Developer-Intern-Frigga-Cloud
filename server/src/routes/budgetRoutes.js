const express = require('express');
const controller = require('../controllers/budgetController');
const { validateBudgetBody, validateMonthParam } = require('../middleware/validate');

const router = express.Router();

// Runs validateMonthParam for every route that has :month (GET, PUT and DELETE).
router.param('month', validateMonthParam);

router
  .route('/:month')
  .get(controller.getBudget)
  .put(validateBudgetBody, controller.setBudget)
  .delete(controller.deleteBudget);

module.exports = router;
