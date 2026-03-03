const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const db = require('../database');

router.get('/', auth, (req, res) => {
  try {
    const habits = db.find('habits', h => h.userId === req.user.id && !h.isArchived);
    const logs = db.find('habit_logs', l => l.userId === req.user.id);
    const result = habits.map(h => ({ ...h, logs: logs.filter(l => l.habitId === h.id) }));
    res.json(result);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, (req, res) => {
  try {
    const { name, description, category, color, icon, frequency, targetCount, unit } = req.body;
    const habit = db.insert('habits', { id: uuidv4(), userId: req.user.id, name, description: description || '', category: category || 'Custom', color: color || '#6366f1', icon: icon || '⭐', frequency: frequency || 'daily', targetCount: targetCount || 1, unit: unit || 'times', currentStreak: 0, longestStreak: 0, totalCompletions: 0, isArchived: false, createdAt: new Date().toISOString() });
    res.status(201).json({ ...habit, logs: [] });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.put('/:id', auth, (req, res) => {
  try {
    const { name, description, category, color, icon, frequency, targetCount, unit } = req.body;
    const habit = db.update('habits', h => h.id === req.params.id && h.userId === req.user.id, { name, description, category, color, icon, frequency, targetCount, unit });
    const logs = db.find('habit_logs', l => l.habitId === req.params.id);
    res.json({ ...habit, logs });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/:id', auth, (req, res) => {
  try {
    db.remove('habits', h => h.id === req.params.id && h.userId === req.user.id);
    db.remove('habit_logs', l => l.habitId === req.params.id);
    res.json({ message: 'Habit deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/:id/log', auth, (req, res) => {
  try {
    const { date, completed, count, note } = req.body;
    const habit = db.findOne('habits', h => h.id === req.params.id && h.userId === req.user.id);
    if (!habit) return res.status(404).json({ message: 'Habit not found' });

    db.upsert('habit_logs',
      l => l.habitId === req.params.id && l.date === date,
      { id: uuidv4(), habitId: req.params.id, userId: req.user.id, date, completed: !!completed, count: count || 0, note: note || '' }
    );

    // Recalculate streak
    const logs = db.find('habit_logs', l => l.habitId === req.params.id && l.completed)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    let streak = 0;
    const today = new Date(); today.setHours(0,0,0,0);
    let check = new Date(today);
    for (const log of logs) {
      const d = new Date(log.date); d.setHours(0,0,0,0);
      if (d.getTime() === check.getTime()) { streak++; check.setDate(check.getDate() - 1); }
      else break;
    }
    const longest = Math.max(habit.longestStreak || 0, streak);
    db.update('habits', h => h.id === req.params.id, { currentStreak: streak, longestStreak: longest, totalCompletions: logs.length });

    const updatedHabit = db.findOne('habits', h => h.id === req.params.id);
    const allLogs = db.find('habit_logs', l => l.habitId === req.params.id);
    res.json({ ...updatedHabit, logs: allLogs });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
