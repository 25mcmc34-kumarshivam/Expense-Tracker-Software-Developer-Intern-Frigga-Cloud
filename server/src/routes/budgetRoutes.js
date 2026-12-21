const express = require('express');
const controller = require('../controllers/budgetController');
const { validateBudgetBody } = require('../middleware/validate');

const router = express.Router();

router
  .route('/:month')
  .get(controller.getBudget)
  .put(validateBudgetBody, controller.setBudget)
  .delete(controller.deleteBudget);

module.exports = router;
