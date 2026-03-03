const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const db = require('../database');

router.get('/', auth, (req, res) => {
  try {
    const { status, priority, search } = req.query;
    let tasks = db.find('tasks', t => t.userId === req.user.id);
    if (status) tasks = tasks.filter(t => t.status === status);
    if (priority) tasks = tasks.filter(t => t.priority === priority);
    if (search) tasks = tasks.filter(t => t.title.toLowerCase().includes(search.toLowerCase()));
    tasks.sort((a, b) => (a.dueDate || '9999') > (b.dueDate || '9999') ? 1 : -1);
    res.json(tasks);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, (req, res) => {
  try {
    const { title, description, priority, category, dueDate, tags, subtasks } = req.body;
    const task = db.insert('tasks', { id: uuidv4(), userId: req.user.id, title, description: description || '', status: 'todo', priority: priority || 'medium', category: category || 'General', dueDate: dueDate || null, tags: tags || [], subtasks: subtasks || [], createdAt: new Date().toISOString() });
    res.status(201).json(task);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.put('/:id', auth, (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.status === 'done') updates.completedAt = new Date().toISOString();
    const task = db.update('tasks', t => t.id === req.params.id && t.userId === req.user.id, updates);
    res.json(task);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/:id', auth, (req, res) => {
  try {
    db.remove('tasks', t => t.id === req.params.id && t.userId === req.user.id);
    res.json({ message: 'Task deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
