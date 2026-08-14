const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/user.repository');
const { ConflictError, UnauthorizedError, ValidationError } = require('../utils/errors');

const SALT_ROUNDS = 10;

class AuthService {
  async signup({ name, email, password, role }) {
    if (!name || !email || !password) {
      throw new ValidationError('name, email and password are required');
    }

    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

    // Role can only be CUSTOMER via public signup. Admin accounts should be
    // created through a separate, protected process (e.g. seeded manually),
    // never chosen by the client at signup time.
    const user = await userRepository.create({
      name,
      email,
      password_hash,
      role: 'CUSTOMER'
    });

    return this._sanitize(user);
  }

  async login({ email, password }) {
    if (!email || !password) {
      throw new ValidationError('email and password are required');
    }

    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedError('Account is suspended');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = this._generateToken(user);

    return { token, user: this._sanitize(user) };
  }

  _generateToken(user) {
    return jwt.sign(
      { sub: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );
  }

  _sanitize(user) {
    const { id, name, email, role, status, created_at } = user;
    return { id, name, email, role, status, created_at };
  }
}

module.exports = new AuthService();
