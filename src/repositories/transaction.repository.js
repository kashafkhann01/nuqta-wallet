const { Transaction } = require('../models');
const { Op } = require('sequelize');

class TransactionRepository {
  async create(data, options = {}) {
    return Transaction.create(data, options);
  }

  async findByIdempotencyKey(idempotency_key) {
    if (!idempotency_key) return null;
    return Transaction.findOne({ where: { idempotency_key } });
  }

  async findById(id) {
    return Transaction.findByPk(id);
  }

  async sumTodayByWalletAndType(walletId, type, walletColumn = 'source_wallet_id') {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

    const result = await Transaction.sum('amount', {
      where: {
        [walletColumn]: walletId,
        type,
        status: 'COMPLETED',
        created_at: { [Op.gte]: startOfDay, [Op.lt]: endOfDay }
      }
    });

    return Number(result) || 0;
  }

  async findByWalletWithFilters(walletId, filters = {}) {
    const {
      page = 1,
      limit = 20,
      type,
      status,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      reference
    } = filters;

    const where = {
      [Op.or]: [
        { source_wallet_id: walletId },
        { destination_wallet_id: walletId }
      ]
    };

    if (type) where.type = type;
    if (status) where.status = status;

    if (startDate || endDate) {
      where.created_at = {};
      if (startDate) where.created_at[Op.gte] = new Date(startDate);
      if (endDate) where.created_at[Op.lte] = new Date(endDate);
    }

    if (minAmount || maxAmount) {
      where.amount = {};
      if (minAmount) where.amount[Op.gte] = minAmount;
      if (maxAmount) where.amount[Op.lte] = maxAmount;
    }

    if (reference) {
      where.reference = { [Op.iLike]: `%${reference}%` };
    }

    const offset = (page - 1) * limit;

    const { rows, count } = await Transaction.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset
    });

    return {
      transactions: rows,
      pagination: {
        total: count,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(count / limit)
      }
    };
  }

  async findAllWithFilters(filters = {}) {
    const {
      page = 1,
      limit = 20,
      type,
      status,
      walletId
    } = filters;

    const where = {};
    if (type) where.type = type;
    if (status) where.status = status;
    if (walletId) {
      where[Op.or] = [
        { source_wallet_id: walletId },
        { destination_wallet_id: walletId }
      ];
    }

    const offset = (page - 1) * limit;

    const { rows, count } = await Transaction.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset
    });

    return {
      transactions: rows,
      pagination: {
        total: count,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(count / limit)
      }
    };
  }
}

module.exports = new TransactionRepository();