const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { signupRules, loginRules } = require('../validators/auth.validator');

// POST /api/auth/signup
router.post('/signup', signupRules, authController.signup);

// POST /api/auth/login
router.post('/login', loginRules, authController.login);

module.exports = router;
