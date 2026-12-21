const express = require('express');
const controller = require('../controllers/expenseController');
const { validateExpenseBody, validateObjectId, validateListQuery } = require('../middleware/validate');

const router = express.Router();

// Note: /summary must be declared before /:id, otherwise "summary" is treated as an id.
router.get('/summary', validateListQuery, controller.getSummary);

router
  .route('/')
  .get(validateListQuery, controller.listExpenses)
  .post(validateExpenseBody, controller.createExpense);

router
  .route('/:id')
  .get(validateObjectId, controller.getExpense)
  .put(validateObjectId, validateExpenseBody, controller.updateExpense)
  .delete(validateObjectId, controller.deleteExpense);

module.exports = router;
