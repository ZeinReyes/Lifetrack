const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const db = require('../database');

router.get('/', auth, (req, res) => {
  try {
    const entries = db.find('journal_entries', e => e.userId === req.user.id).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 50);
    res.json(entries);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, (req, res) => {
  try {
    const { title, content, mood, tags, gratitude, date } = req.body;
    const entry = db.insert('journal_entries', { id: uuidv4(), userId: req.user.id, title: title || '', content, mood: mood || 'okay', tags: tags || [], gratitude: gratitude || [], date: date || new Date().toISOString(), createdAt: new Date().toISOString() });
    res.status(201).json(entry);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.put('/:id', auth, (req, res) => {
  try {
    const entry = db.update('journal_entries', e => e.id === req.params.id && e.userId === req.user.id, req.body);
    res.json(entry);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/:id', auth, (req, res) => {
  try {
    db.remove('journal_entries', e => e.id === req.params.id && e.userId === req.user.id);
    res.json({ message: 'Entry deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
