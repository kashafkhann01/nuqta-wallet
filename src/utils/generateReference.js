const { Transaction } = require('../models');
const { Op } = require('sequelize');

async function generateTransactionReference() {
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `TXN-${datePart}-`;

  for (let attempt = 0; attempt < 5; attempt++) {
    const countToday = await Transaction.count({
      where: { reference: { [Op.like]: `${prefix}%` } }
    });

    const sequence = String(countToday + 1 + attempt).padStart(6, '0');
    const candidate = `${prefix}${sequence}`;

    const exists = await Transaction.findOne({ where: { reference: candidate } });
    if (!exists) return candidate;
  }

  return `${prefix}${Date.now().toString().slice(-6)}`;
}

module.exports = { generateTransactionReference };