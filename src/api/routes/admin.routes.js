const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

router.use(authenticate, authorize('ADMIN'));

router.get('/users', adminController.listUsers);
router.get('/wallets', adminController.listWallets);
router.get('/transactions', adminController.listTransactions);
router.post('/wallets/:id/freeze', adminController.freezeWallet);
router.post('/wallets/:id/unfreeze', adminController.unfreezeWallet);
router.post('/wallets/:id/adjust-balance', adminController.adjustBalance);

module.exports = router;