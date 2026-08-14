const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transaction.controller');
const { authenticate } = require('../middlewares/auth.middleware');

router.use(authenticate);

router.get('/wallet/:walletId', transactionController.listForWallet);
router.get('/:id', transactionController.getOne);

module.exports = router;