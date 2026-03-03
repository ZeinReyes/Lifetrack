import express from 'express';
import { Note } from '../models/index.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// GET /api/notes
router.get('/', auth, async (req, res) => {
  try {
    const { search, tag, category } = req.query;
    const query = { userId: req.user._id, isArchived: false };
    if (category) query.category = category;
    if (tag) query.tags = tag;
    if (search) query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { content: { $regex: search, $options: 'i' } },
    ];
    const notes = await Note.find(query).sort({ isPinned: -1, updatedAt: -1 });
    res.json(notes);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/notes
router.post('/', auth, async (req, res) => {
  try {
    const { title, content, category, tags, color, isPinned } = req.body;
    const note = await Note.create({
      userId: req.user._id, title, content, category, tags, color, isPinned,
    });
    res.status(201).json(note);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// PUT /api/notes/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const { title, content, category, tags, color, isPinned } = req.body;
    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { title, content: content || '', category: category || 'General', tags: tags || [], color: color || '#1e293b', isPinned: !!isPinned },
      { new: true }
    );
    res.json(note);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// DELETE /api/notes/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await Note.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ message: 'Note deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
