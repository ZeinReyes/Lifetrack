const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const db = require('../database');

router.get('/transactions', auth, (req, res) => {
  try {
    const { type, month, year, limit = 50 } = req.query;
    let txs = db.find('transactions', t => t.userId === req.user.id);
    if (type) txs = txs.filter(t => t.type === type);
    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0, 23, 59, 59);
      txs = txs.filter(t => new Date(t.date) >= start && new Date(t.date) <= end);
    }
    txs.sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json(txs.slice(0, parseInt(limit)));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/transactions', auth, (req, res) => {
  try {
    const { type, amount, category, description, date, paymentMethod, tags } = req.body;
    const tx = db.insert('transactions', { id: uuidv4(), userId: req.user.id, type, amount: parseFloat(amount), category, description: description || '', date: date || new Date().toISOString(), paymentMethod: paymentMethod || 'cash', tags: tags || [], createdAt: new Date().toISOString() });
    res.status(201).json(tx);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.put('/transactions/:id', auth, (req, res) => {
  try {
    const tx = db.update('transactions', t => t.id === req.params.id && t.userId === req.user.id, { ...req.body, amount: parseFloat(req.body.amount) });
    res.json(tx);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/transactions/:id', auth, (req, res) => {
  try {
    db.remove('transactions', t => t.id === req.params.id && t.userId === req.user.id);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/budgets', auth, (req, res) => {
  try { res.json(db.find('budgets', b => b.userId === req.user.id)); }
  catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/budgets', auth, (req, res) => {
  try {
    const budget = db.insert('budgets', { id: uuidv4(), userId: req.user.id, ...req.body, limit: parseFloat(req.body.limit) });
    res.status(201).json(budget);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/budgets/:id', auth, (req, res) => {
  try {
    db.remove('budgets', b => b.id === req.params.id && b.userId === req.user.id);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/summary', auth, (req, res) => {
  try {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const txs = db.find('transactions', t => t.userId === req.user.id && new Date(t.date) >= start && new Date(t.date) <= end);
    const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const byCategory = Object.entries(txs.filter(t => t.type === 'expense').reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + t.amount; return acc; }, {})).map(([_id, total]) => ({ _id, total })).sort((a, b) => b.total - a.total);
    res.json({ income, expenses, balance: income - expenses, byCategory });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
