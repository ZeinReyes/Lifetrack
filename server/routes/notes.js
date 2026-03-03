const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const db = require('../database');

router.get('/', auth, (req, res) => {
  try {
    const { search, tag, category } = req.query;
    let notes = db.find('notes', n => n.userId === req.user.id && !n.isArchived);
    if (search) notes = notes.filter(n => n.title.toLowerCase().includes(search.toLowerCase()) || n.content.toLowerCase().includes(search.toLowerCase()));
    if (tag) notes = notes.filter(n => n.tags?.includes(tag));
    if (category) notes = notes.filter(n => n.category === category);
    notes.sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0) || new Date(b.updatedAt) - new Date(a.updatedAt));
    res.json(notes);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, (req, res) => {
  try {
    const { title, content, category, tags, color, isPinned } = req.body;
    const now = new Date().toISOString();
    const note = db.insert('notes', { id: uuidv4(), userId: req.user.id, title, content: content || '', category: category || 'General', tags: tags || [], color: color || '#1e293b', isPinned: !!isPinned, isArchived: false, updatedAt: now, createdAt: now });
    res.status(201).json(note);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.put('/:id', auth, (req, res) => {
  try {
    const { title, content, category, tags, color, isPinned } = req.body;
    const note = db.update('notes', n => n.id === req.params.id && n.userId === req.user.id, { title, content: content || '', category: category || 'General', tags: tags || [], color: color || '#1e293b', isPinned: !!isPinned, updatedAt: new Date().toISOString() });
    res.json(note);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/:id', auth, (req, res) => {
  try {
    db.remove('notes', n => n.id === req.params.id && n.userId === req.user.id);
    res.json({ message: 'Note deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
