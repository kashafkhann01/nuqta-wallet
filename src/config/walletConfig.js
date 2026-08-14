/**
 * Centralized business-rule configuration.
 * Nothing in the services/controllers should hard-code these numbers directly -
 * they should always read from here. This makes limits easy to change per
 * environment (e.g. different limits in production vs staging) without
 * touching business logic code.
 */
require('dotenv').config();

module.exports = {
  deposit: {
    maxSingleAmount: Number(process.env.MAX_SINGLE_DEPOSIT) || 200000
  },
  withdrawal: {
    maxSingleAmount: Number(process.env.MAX_SINGLE_WITHDRAWAL) || 50000,
    maxDailyAmount: Number(process.env.MAX_DAILY_WITHDRAWAL) || 100000
  },
  transfer: {
    maxSingleAmount: Number(process.env.MAX_SINGLE_TRANSFER) || 100000,
    maxDailyAmount: Number(process.env.MAX_DAILY_TRANSFER) || 500000
  },
  supportedCurrencies: ['PKR', 'USD'],

  // Allowed transaction status transitions - prevents illegal state jumps
  // (Section 18 of spec: e.g. COMPLETED -> FAILED must never be allowed)
  allowedStatusTransitions: {
    PENDING: ['COMPLETED', 'FAILED', 'CANCELLED'],
    COMPLETED: [],
    FAILED: [],
    CANCELLED: []
  }
};
