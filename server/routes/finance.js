import express from 'express';
import { Transaction, Budget } from '../models/index.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// GET /api/finance/transactions
router.get('/transactions', auth, async (req, res) => {
  try {
    const { type, month, year, limit = 50 } = req.query;
    const query = { userId: req.user._id };
    if (type) query.type = type;
    if (month && year) {
      const start = new Date(year, month - 1, 1).toISOString();
      const end = new Date(year, month, 0, 23, 59, 59).toISOString();
      query.date = { $gte: start, $lte: end };
    }
    const txs = await Transaction.find(query).sort({ date: -1 }).limit(parseInt(limit));
    res.json(txs);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/finance/transactions
router.post('/transactions', auth, async (req, res) => {
  try {
    const { type, amount, category, description, date, paymentMethod, tags } = req.body;
    const tx = await Transaction.create({
      userId: req.user._id, type, amount: parseFloat(amount), category,
      description, date, paymentMethod, tags,
    });
    res.status(201).json(tx);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// PUT /api/finance/transactions/:id
router.put('/transactions/:id', auth, async (req, res) => {
  try {
    const tx = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { ...req.body, amount: parseFloat(req.body.amount) },
      { new: true }
    );
    res.json(tx);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// DELETE /api/finance/transactions/:id
router.delete('/transactions/:id', auth, async (req, res) => {
  try {
    await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/finance/budgets
router.get('/budgets', auth, async (req, res) => {
  try {
    res.json(await Budget.find({ userId: req.user._id }));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/finance/budgets
router.post('/budgets', auth, async (req, res) => {
  try {
    const budget = await Budget.create({
      userId: req.user._id, ...req.body, limit: parseFloat(req.body.limit),
    });
    res.status(201).json(budget);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// DELETE /api/finance/budgets/:id
router.delete('/budgets/:id', auth, async (req, res) => {
  try {
    await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/finance/summary
router.get('/summary', auth, async (req, res) => {
  try {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();

    const txs = await Transaction.find({ userId: req.user._id, date: { $gte: start, $lte: end } });
    const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const byCategory = Object.entries(
      txs.filter(t => t.type === 'expense').reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {})
    ).map(([_id, total]) => ({ _id, total })).sort((a, b) => b.total - a.total);

    res.json({ income, expenses, balance: income - expenses, byCategory });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
