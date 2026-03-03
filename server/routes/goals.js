const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const db = require('../database');

router.get('/', auth, (req, res) => {
  try {
    res.json(db.find('goals', g => g.userId === req.user.id && !g.isArchived).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, (req, res) => {
  try {
    const { title, description, category, targetDate, progress, status, priority, color, milestones, notes } = req.body;
    const goal = db.insert('goals', { id: uuidv4(), userId: req.user.id, title, description: description || '', category: category || 'Personal', targetDate: targetDate || null, progress: progress || 0, status: status || 'not-started', priority: priority || 'medium', color: color || '#6366f1', milestones: milestones || [], notes: notes || '', isArchived: false, createdAt: new Date().toISOString() });
    res.status(201).json(goal);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.put('/:id', auth, (req, res) => {
  try {
    const goal = db.update('goals', g => g.id === req.params.id && g.userId === req.user.id, req.body);
    res.json(goal);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/:id', auth, (req, res) => {
  try {
    db.remove('goals', g => g.id === req.params.id && g.userId === req.user.id);
    res.json({ message: 'Goal deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
