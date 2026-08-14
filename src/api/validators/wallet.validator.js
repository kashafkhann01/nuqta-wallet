const { body, validationResult } = require('express-validator');
const { ValidationError } = require('../../utils/errors');

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const message = errors
      .array()
      .map((e) => e.msg)
      .join(', ');
    return next(new ValidationError(message));
  }
  next();
}

const createWalletRules = [
  body('currency')
    .trim()
    .notEmpty()
    .withMessage('currency is required')
    .isLength({ min: 3, max: 3 })
    .withMessage('currency must be a 3-letter code, e.g. PKR or USD'),
  handleValidation
];

const amountRules = [
  body('amount')
    .isFloat({ gt: 0 })
    .withMessage('amount must be a positive number'),
  handleValidation
];

const transferRules = [
  body('recipient_wallet_id')
    .notEmpty()
    .withMessage('recipient_wallet_id is required'),
  body('amount')
    .isFloat({ gt: 0 })
    .withMessage('amount must be a positive number'),
  handleValidation
];

module.exports = { createWalletRules, amountRules, transferRules };