const walletRepository = require('../repositories/wallet.repository');
const transactionRepository = require('../repositories/transaction.repository');
const { NotFoundError, ForbiddenError } = require('../utils/errors');

class TransactionService {
  async listForWallet(userId, walletId, filters) {
    const wallet = await walletRepository.findById(walletId);
    if (!wallet) {
      throw new NotFoundError('Wallet not found');
    }
    if (wallet.user_id !== userId) {
      throw new ForbiddenError('This wallet does not belong to you');
    }

    return transactionRepository.findByWalletWithFilters(walletId, filters);
  }

  async getById(userId, transactionId) {
    const transaction = await transactionRepository.findById(transactionId);
    if (!transaction) {
      throw new NotFoundError('Transaction not found');
    }

    const relatedWalletIds = [
      transaction.source_wallet_id,
      transaction.destination_wallet_id
    ].filter(Boolean);

    const wallets = await Promise.all(
      relatedWalletIds.map((id) => walletRepository.findById(id))
    );

    const owns = wallets.some((w) => w && w.user_id === userId);
    if (!owns) {
      throw new ForbiddenError('This transaction does not belong to you');
    }

    return transaction;
  }
}

module.exports = new TransactionService();