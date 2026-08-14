const walletService = require('../../services/wallet.service');

class WalletController {
  async create(req, res, next) {
    try {
      const wallet = await walletService.createWallet(req.user.id, req.body);
      res.status(201).json({ data: wallet });
    } catch (err) {
      next(err);
    }
  }

  async getOne(req, res, next) {
    try {
      const wallet = await walletService.getWallet(req.user.id, req.params.id);
      res.status(200).json({ data: wallet });
    } catch (err) {
      next(err);
    }
  }

  async listMine(req, res, next) {
    try {
      const wallets = await walletService.listMyWallets(req.user.id);
      res.status(200).json({ data: wallets });
    } catch (err) {
      next(err);
    }
  }

  async deposit(req, res, next) {
    try {
      const idempotencyKey = req.headers['idempotency-key'];
      const transaction = await walletService.deposit(req.user.id, req.params.id, {
        amount: req.body.amount,
        idempotencyKey
      });
      res.status(201).json({ data: transaction });
    } catch (err) {
      next(err);
    }
  }

  async withdraw(req, res, next) {
    try {
      const idempotencyKey = req.headers['idempotency-key'];
      const transaction = await walletService.withdraw(req.user.id, req.params.id, {
        amount: req.body.amount,
        idempotencyKey
      });
      res.status(201).json({ data: transaction });
    } catch (err) {
      next(err);
    }
  }

  async transfer(req, res, next) {
    try {
      const idempotencyKey = req.headers['idempotency-key'];
      const transaction = await walletService.transfer(req.user.id, req.params.id, {
        recipientWalletId: req.body.recipient_wallet_id,
        amount: req.body.amount,
        description: req.body.description,
        idempotencyKey
      });
      res.status(201).json({ data: transaction });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new WalletController();