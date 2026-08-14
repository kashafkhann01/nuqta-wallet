const express = require('express');
const router = express.Router();
const walletController = require('../controllers/wallet.controller');
const { createWalletRules, amountRules, transferRules } = require('../validators/wallet.validator');
const { authenticate } = require('../middlewares/auth.middleware');

// Every wallet route requires a valid JWT
router.use(authenticate);

// POST /api/wallet          -> create a wallet
router.post('/', createWalletRules, walletController.create);

// GET /api/wallet           -> list my wallets
router.get('/', walletController.listMine);

// GET /api/wallet/:id       -> view a single wallet (must belong to me)
router.get('/:id', walletController.getOne);

// POST /api/wallet/:id/deposit
router.post('/:id/deposit', amountRules, walletController.deposit);

// POST /api/wallet/:id/withdraw
router.post('/:id/withdraw', amountRules, walletController.withdraw);

// POST /api/wallet/:id/transfer
router.post('/:id/transfer', transferRules, walletController.transfer);

module.exports = router;