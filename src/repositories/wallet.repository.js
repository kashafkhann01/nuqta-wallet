const { Wallet } = require('../models');

class WalletRepository {
  async create(data) {
    return Wallet.create(data);
  }

  async findById(id) {
    return Wallet.findByPk(id);
  }

  async findActiveByUserAndCurrency(user_id, currency) {
    return Wallet.findOne({
      where: { user_id, currency, status: 'ACTIVE' }
    });
  }

  async findAllByUser(user_id) {
    return Wallet.findAll({
      where: { user_id },
      order: [['created_at', 'DESC']]
    });
  }

  async updateBalance(wallet, newBalance, options = {}) {
    wallet.balance = newBalance;
    return wallet.save(options);
  }

  async updateStatus(wallet, status) {
    wallet.status = status;
    return wallet.save();
  }

  async findAll({ limit, offset, status } = {}) {
    const where = {};
    if (status) where.status = status;
    return Wallet.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']]
    });
  }
}

module.exports = new WalletRepository();