const adminService = require('../../services/admin.service');

class AdminController {
  async listUsers(req, res, next) {
    try {
      const result = await adminService.listUsers(req.query);
      res.status(200).json({ data: result.users, pagination: result.pagination });
    } catch (err) {
      next(err);
    }
  }

  async listWallets(req, res, next) {
    try {
      const result = await adminService.listWallets(req.query);
      res.status(200).json({ data: result.wallets, pagination: result.pagination });
    } catch (err) {
      next(err);
    }
  }

  async listTransactions(req, res, next) {
    try {
      const result = await adminService.listAllTransactions(req.query);
      res.status(200).json({ data: result.transactions, pagination: result.pagination });
    } catch (err) {
      next(err);
    }
  }

  async freezeWallet(req, res, next) {
    try {
      const wallet = await adminService.freezeWallet(req.params.id);
      res.status(200).json({ data: wallet });
    } catch (err) {
      next(err);
    }
  }

  async unfreezeWallet(req, res, next) {
    try {
      const wallet = await adminService.unfreezeWallet(req.params.id);
      res.status(200).json({ data: wallet });
    } catch (err) {
      next(err);
    }
  }

  async adjustBalance(req, res, next) {
    try {
      const transaction = await adminService.adjustBalance(req.params.id, req.body);
      res.status(201).json({ data: transaction });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AdminController();