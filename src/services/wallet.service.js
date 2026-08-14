const { sequelize } = require('../models');
const walletRepository = require('../repositories/wallet.repository');
const transactionRepository = require('../repositories/transaction.repository');
const walletConfig = require('../config/walletConfig');
const { generateTransactionReference } = require('../utils/generateReference');
const {
  ValidationError,
  ConflictError,
  NotFoundError,
  ForbiddenError,
  BusinessRuleError
} = require('../utils/errors');

class WalletService {
  async createWallet(userId, { currency }) {
    if (!currency) {
      throw new ValidationError('currency is required');
    }

    currency = currency.toUpperCase();

    if (!walletConfig.supportedCurrencies.includes(currency)) {
      throw new ValidationError(
        `Unsupported currency. Supported: ${walletConfig.supportedCurrencies.join(', ')}`
      );
    }

    const existing = await walletRepository.findActiveByUserAndCurrency(userId, currency);
    if (existing) {
      throw new ConflictError(
        `You already have an active ${currency} wallet`
      );
    }

    return walletRepository.create({
      user_id: userId,
      currency,
      balance: 0,
      status: 'ACTIVE'
    });
  }

  async getWallet(userId, walletId) {
    const wallet = await walletRepository.findById(walletId);

    if (!wallet) {
      throw new NotFoundError('Wallet not found');
    }

    if (wallet.user_id !== userId) {
      throw new ForbiddenError('This wallet does not belong to you');
    }

    return wallet;
  }

  async listMyWallets(userId) {
    return walletRepository.findAllByUser(userId);
  }

  async deposit(userId, walletId, { amount, idempotencyKey }) {
    if (idempotencyKey) {
      const existing = await transactionRepository.findByIdempotencyKey(idempotencyKey);
      if (existing) return existing;
    }

    const wallet = await this.getWallet(userId, walletId);
    this._validateAmount(amount);

    if (wallet.status !== 'ACTIVE') {
      throw new BusinessRuleError('Wallet is not active');
    }

    if (amount > walletConfig.deposit.maxSingleAmount) {
      throw new BusinessRuleError(
        `Amount exceeds maximum single deposit of ${walletConfig.deposit.maxSingleAmount}`
      );
    }

    const reference = await generateTransactionReference();

    return sequelize.transaction(async (t) => {
      const newBalance = Number(wallet.balance) + Number(amount);
      await walletRepository.updateBalance(wallet, newBalance, { transaction: t });

      return transactionRepository.create(
        {
          reference,
          idempotency_key: idempotencyKey || null,
          type: 'DEPOSIT',
          status: 'COMPLETED',
          amount,
          currency: wallet.currency,
          destination_wallet_id: wallet.id,
          description: 'Wallet deposit'
        },
        { transaction: t }
      );
    });
  }

  async withdraw(userId, walletId, { amount, idempotencyKey }) {
    if (idempotencyKey) {
      const existing = await transactionRepository.findByIdempotencyKey(idempotencyKey);
      if (existing) return existing;
    }

    const wallet = await this.getWallet(userId, walletId);
    this._validateAmount(amount);

    if (wallet.status !== 'ACTIVE') {
      throw new BusinessRuleError('Wallet is not active');
    }

    if (amount > walletConfig.withdrawal.maxSingleAmount) {
      throw new BusinessRuleError(
        `Amount exceeds maximum single withdrawal of ${walletConfig.withdrawal.maxSingleAmount}`
      );
    }

    const withdrawnToday = await transactionRepository.sumTodayByWalletAndType(
      wallet.id,
      'WITHDRAWAL',
      'source_wallet_id'
    );
    if (withdrawnToday + Number(amount) > walletConfig.withdrawal.maxDailyAmount) {
      throw new BusinessRuleError('Daily withdrawal limit exceeded');
    }

    if (Number(wallet.balance) < Number(amount)) {
      throw new BusinessRuleError('Insufficient balance');
    }

    const reference = await generateTransactionReference();

    return sequelize.transaction(async (t) => {
      const newBalance = Number(wallet.balance) - Number(amount);
      await walletRepository.updateBalance(wallet, newBalance, { transaction: t });

      return transactionRepository.create(
        {
          reference,
          idempotency_key: idempotencyKey || null,
          type: 'WITHDRAWAL',
          status: 'COMPLETED',
          amount,
          currency: wallet.currency,
          source_wallet_id: wallet.id,
          description: 'Wallet withdrawal'
        },
        { transaction: t }
      );
    });
  }

  async transfer(userId, senderWalletId, { recipientWalletId, amount, description, idempotencyKey }) {
    if (idempotencyKey) {
      const existing = await transactionRepository.findByIdempotencyKey(idempotencyKey);
      if (existing) return existing;
    }

    this._validateAmount(amount);

    if (!recipientWalletId) {
      throw new ValidationError('recipientWalletId is required');
    }

    const sender = await this.getWallet(userId, senderWalletId);

    const receiver = await walletRepository.findById(recipientWalletId);
    if (!receiver) {
      throw new NotFoundError('Recipient wallet not found');
    }

    if (sender.id === receiver.id) {
      throw new BusinessRuleError('Cannot transfer to your own wallet');
    }

    if (sender.status !== 'ACTIVE') {
      throw new BusinessRuleError('Your wallet is not active');
    }
    if (receiver.status !== 'ACTIVE') {
      throw new BusinessRuleError('Recipient wallet is not active');
    }

    if (sender.currency !== receiver.currency) {
      throw new BusinessRuleError('Sender and recipient wallets must use the same currency');
    }

    if (amount > walletConfig.transfer.maxSingleAmount) {
      throw new BusinessRuleError(
        `Amount exceeds maximum single transfer of ${walletConfig.transfer.maxSingleAmount}`
      );
    }

    const transferredToday = await transactionRepository.sumTodayByWalletAndType(
      sender.id,
      'TRANSFER',
      'source_wallet_id'
    );
    if (transferredToday + Number(amount) > walletConfig.transfer.maxDailyAmount) {
      throw new BusinessRuleError('Daily transfer limit exceeded');
    }

    if (Number(sender.balance) < Number(amount)) {
      throw new BusinessRuleError('Insufficient balance');
    }

    const reference = await generateTransactionReference();

    return sequelize.transaction(async (t) => {
      const senderNewBalance = Number(sender.balance) - Number(amount);
      const receiverNewBalance = Number(receiver.balance) + Number(amount);

      await walletRepository.updateBalance(sender, senderNewBalance, { transaction: t });
      await walletRepository.updateBalance(receiver, receiverNewBalance, { transaction: t });

      return transactionRepository.create(
        {
          reference,
          idempotency_key: idempotencyKey || null,
          type: 'TRANSFER',
          status: 'COMPLETED',
          amount,
          currency: sender.currency,
          source_wallet_id: sender.id,
          destination_wallet_id: receiver.id,
          description: description || 'Wallet transfer'
        },
        { transaction: t }
      );
    });
  }

  _validateAmount(amount) {
    const num = Number(amount);
    if (!amount || isNaN(num) || num <= 0) {
      throw new ValidationError('amount must be a positive number');
    }
  }
}

module.exports = new WalletService();