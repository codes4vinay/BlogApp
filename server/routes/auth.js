const express = require('express');
const { body } = require('express-validator');
const User = require('../models/user');
const AppError = require('../utils/AppError');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

const router = express.Router();

router.post(
  '/register',
  [
    body('fullName').trim().isLength({ min: 2, max: 80 }).withMessage('Full name must be 2-80 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('role').optional().isIn(['USER', 'ADMIN']).withMessage('Role must be USER or ADMIN'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { fullName, email, password, role } = req.body;
      const existingUser = await User.findOne({ email });
      if (existingUser) throw new AppError('Email is already registered', 409);

      const user = await User.create({ fullName, email, password, role });
      const { token } = await User.matchPasswordAndGenerateToken(email, password);

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        token,
        user: user.toSafeJSON(),
      });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const payload = await User.matchPasswordAndGenerateToken(email, password);
      res.json({
        success: true,
        message: 'Logged in successfully',
        ...payload,
      });
    } catch (error) {
      next(new AppError('Invalid email or password', 401));
    }
  },
);

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) throw new AppError('User not found', 404);
    res.json({ success: true, user: user.toSafeJSON() });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/users', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      count: users.length,
      users: users.map((user) => user.toSafeJSON()),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
