import express from 'express';
import { JournalEntry } from '../models/index.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// GET /api/journal
router.get('/', auth, async (req, res) => {
  try {
    const entries = await JournalEntry.find({ userId: req.user._id }).sort({ date: -1 }).limit(50);
    res.json(entries);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/journal
router.post('/', auth, async (req, res) => {
  try {
    const { title, content, mood, tags, gratitude, date } = req.body;
    const entry = await JournalEntry.create({
      userId: req.user._id, title, content, mood, tags, gratitude, date,
    });
    res.status(201).json(entry);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// PUT /api/journal/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const entry = await JournalEntry.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true }
    );
    res.json(entry);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// DELETE /api/journal/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await JournalEntry.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ message: 'Entry deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
