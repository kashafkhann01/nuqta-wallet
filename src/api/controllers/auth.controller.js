const authService = require('../../services/auth.service');

class AuthController {
  async signup(req, res, next) {
    try {
      const user = await authService.signup(req.body);
      res.status(201).json({ data: user });
    } catch (err) {
      next(err);
    }
  }

  async login(req, res, next) {
    try {
      const result = await authService.login(req.body);
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AuthController();
