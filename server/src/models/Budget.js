const mongoose = require('mongoose');
const { MONTH_REGEX, MAX_AMOUNT } = require('../config/constants');

// One spending limit per month, e.g. { month: "2026-12", limit: 15000 }.
const budgetSchema = new mongoose.Schema(
  {
    month: {
      type: String,
      required: true,
      unique: true,
      match: [MONTH_REGEX, 'Month must be in YYYY-MM format'],
    },
    limit: {
      type: Number,
      required: [true, 'Budget limit is required'],
      min: [1, 'Budget limit must be at least 1'],
      max: [MAX_AMOUNT, 'Budget limit is too large'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Budget', budgetSchema);
