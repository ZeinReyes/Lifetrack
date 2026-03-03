import express from 'express';
import { Goal } from '../models/index.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// GET /api/goals
router.get('/', auth, async (req, res) => {
  try {
    const goals = await Goal.find({ userId: req.user._id, isArchived: false }).sort({ createdAt: -1 });
    res.json(goals);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/goals
router.post('/', auth, async (req, res) => {
  try {
    const { title, description, category, targetDate, progress, status, priority, color, milestones, notes } = req.body;
    const goal = await Goal.create({
      userId: req.user._id, title, description, category, targetDate, progress, status, priority, color, milestones, notes,
    });
    res.status(201).json(goal);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// PUT /api/goals/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true }
    );
    res.json(goal);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// DELETE /api/goals/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await Goal.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ message: 'Goal deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
