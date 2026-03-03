const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const db = require('../database');
const auth = require('../middleware/auth');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });
const safeUser = (u) => ({ id: u.id, name: u.name, email: u.email, avatar: u.avatar, theme: u.theme, createdAt: u.createdAt });

router.post('/register', [
  body('name').trim().notEmpty(),
  body('email').isEmail(),
  body('password').isLength({ min: 6 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  try {
    const { name, email, password } = req.body;
    if (db.findOne('users', u => u.email === email))
      return res.status(400).json({ message: 'Email already registered' });
    const hashed = await bcrypt.hash(password, 12);
    const user = db.insert('users', { id: uuidv4(), name, email, password: hashed, avatar: '', theme: 'dark', createdAt: new Date().toISOString() });
    res.status(201).json({ token: generateToken(user.id), user: safeUser(user) });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/login', [body('email').isEmail(), body('password').notEmpty()], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  try {
    const { email, password } = req.body;
    const user = db.findOne('users', u => u.email === email);
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: 'Invalid email or password' });
    db.update('users', u => u.id === user.id, { lastLogin: new Date().toISOString() });
    res.json({ token: generateToken(user.id), user: safeUser(user) });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const user = db.findOne('users', u => u.email === req.body.email);
    if (!user) return res.status(404).json({ message: 'No account with that email' });
    const token = crypto.randomBytes(20).toString('hex');
    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    db.update('users', u => u.id === user.id, { resetPasswordToken: hashed, resetPasswordExpire: Date.now() + 10 * 60 * 1000 });
    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/reset-password/${token}`;
    res.json({ message: 'Reset link generated', resetUrl });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/reset-password/:token', async (req, res) => {
  try {
    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = db.findOne('users', u => u.resetPasswordToken === hashed && u.resetPasswordExpire > Date.now());
    if (!user) return res.status(400).json({ message: 'Invalid or expired token' });
    const newHashed = await bcrypt.hash(req.body.password, 12);
    db.update('users', u => u.id === user.id, { password: newHashed, resetPasswordToken: null, resetPasswordExpire: null });
    res.json({ message: 'Password reset successful', token: generateToken(user.id) });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/me', auth, (req, res) => res.json({ user: req.user }));

router.put('/update-profile', auth, (req, res) => {
  try {
    const { name, avatar, timezone, theme } = req.body;
    const user = db.update('users', u => u.id === req.user.id, { name, avatar: avatar || '', timezone: timezone || 'UTC', theme: theme || 'dark' });
    res.json({ user: safeUser(user) });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/change-password', auth, async (req, res) => {
  try {
    const user = db.findOne('users', u => u.id === req.user.id);
    if (!(await bcrypt.compare(req.body.currentPassword, user.password)))
      return res.status(401).json({ message: 'Current password is incorrect' });
    const hashed = await bcrypt.hash(req.body.newPassword, 12);
    db.update('users', u => u.id === req.user.id, { password: hashed });
    res.json({ message: 'Password updated' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
