const transactionService = require('../../services/transaction.service');

class TransactionController {
  async listForWallet(req, res, next) {
    try {
      const result = await transactionService.listForWallet(
        req.user.id,
        req.params.walletId,
        req.query
      );
      res.status(200).json({ data: result.transactions, pagination: result.pagination });
    } catch (err) {
      next(err);
    }
  }

  async getOne(req, res, next) {
    try {
      const transaction = await transactionService.getById(req.user.id, req.params.id);
      res.status(200).json({ data: transaction });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new TransactionController();