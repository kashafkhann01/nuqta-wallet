const { sequelize } = require('../models');
const userRepository = require('../repositories/user.repository');
const walletRepository = require('../repositories/wallet.repository');
const transactionRepository = require('../repositories/transaction.repository');
const { generateTransactionReference } = require('../utils/generateReference');
const { NotFoundError, ValidationError, BusinessRuleError } = require('../utils/errors');

class AdminService {
  async listUsers({ page = 1, limit = 20 }) {
    const offset = (page - 1) * limit;
    const { rows, count } = await userRepository.findAll({ limit, offset });
    return {
      users: rows,
      pagination: { total: count, page: Number(page), limit: Number(limit), totalPages: Math.ceil(count / limit) }
    };
  }

  async listWallets({ page = 1, limit = 20, status }) {
    const offset = (page - 1) * limit;
    const { rows, count } = await walletRepository.findAll({ limit, offset, status });
    return {
      wallets: rows,
      pagination: { total: count, page: Number(page), limit: Number(limit), totalPages: Math.ceil(count / limit) }
    };
  }

  async listAllTransactions(filters) {
    return transactionRepository.findAllWithFilters(filters);
  }

  async freezeWallet(walletId) {
    const wallet = await walletRepository.findById(walletId);
    if (!wallet) throw new NotFoundError('Wallet not found');
    if (wallet.status === 'FROZEN') {
      throw new BusinessRuleError('Wallet is already frozen');
    }
    return walletRepository.updateStatus(wallet, 'FROZEN');
  }

  async unfreezeWallet(walletId) {
    const wallet = await walletRepository.findById(walletId);
    if (!wallet) throw new NotFoundError('Wallet not found');
    if (wallet.status !== 'FROZEN') {
      throw new BusinessRuleError('Wallet is not frozen');
    }
    return walletRepository.updateStatus(wallet, 'ACTIVE');
  }

  async adjustBalance(walletId, { amount, reason }) {
    if (!amount || isNaN(Number(amount)) || Number(amount) === 0) {
      throw new ValidationError('amount must be a non-zero number');
    }
    if (!reason || !reason.trim()) {
      throw new ValidationError('reason is required for a balance adjustment');
    }

    const wallet = await walletRepository.findById(walletId);
    if (!wallet) throw new NotFoundError('Wallet not found');

    const reference = await generateTransactionReference();
    const isCredit = Number(amount) > 0;

    return sequelize.transaction(async (t) => {
      const newBalance = Number(wallet.balance) + Number(amount);
      if (newBalance < 0) {
        throw new BusinessRuleError('Adjustment would make balance negative');
      }

      await walletRepository.updateBalance(wallet, newBalance, { transaction: t });

      return transactionRepository.create(
        {
          reference,
          type: isCredit ? 'DEPOSIT' : 'WITHDRAWAL',
          status: 'COMPLETED',
          amount: Math.abs(Number(amount)),
          currency: wallet.currency,
          destination_wallet_id: isCredit ? wallet.id : null,
          source_wallet_id: isCredit ? null : wallet.id,
          description: `Admin balance adjustment: ${reason}`
        },
        { transaction: t }
      );
    });
  }
}

module.exports = new AdminService();