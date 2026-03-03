import express from 'express';
import { Task } from '../models/index.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// GET /api/tasks
router.get('/', auth, async (req, res) => {
  try {
    const { status, priority, search } = req.query;
    const query = { userId: req.user._id };
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (search) query.title = { $regex: search, $options: 'i' };
    const tasks = await Task.find(query).sort({ dueDate: 1 });
    res.json(tasks);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/tasks
router.post('/', auth, async (req, res) => {
  try {
    const { title, description, priority, category, dueDate, tags, subtasks } = req.body;
    const task = await Task.create({
      userId: req.user._id, title, description, priority, category, dueDate, tags, subtasks,
    });
    res.status(201).json(task);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// PUT /api/tasks/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.status === 'done') updates.completedAt = new Date();
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      updates,
      { new: true }
    );
    res.json(task);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// DELETE /api/tasks/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ message: 'Task deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
