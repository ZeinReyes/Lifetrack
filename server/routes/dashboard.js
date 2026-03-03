const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const db = require('../database');

router.get('/', auth, (req, res) => {
  try {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const habits = db.find('habits', h => h.userId === req.user.id && !h.isArchived);
    const loggedToday = db.find('habit_logs', l => l.userId === req.user.id && l.date === todayStr && l.completed);
    const loggedIds = new Set(loggedToday.map(l => l.habitId));
    const pendingHabits = habits.filter(h => !loggedIds.has(h.id)).slice(0, 5);

    const allTasks = db.find('tasks', t => t.userId === req.user.id && t.status !== 'done');
    const todayTasks = allTasks.filter(t => t.dueDate && t.dueDate.startsWith(todayStr));
    const overdueTasks = allTasks.filter(t => t.dueDate && t.dueDate < todayStr).slice(0, 5);

    const totalNotes = db.find('notes', n => n.userId === req.user.id && !n.isArchived).length;
    const goals = db.find('goals', g => g.userId === req.user.id && !g.isArchived && g.status !== 'completed').slice(0, 5);
    const recentJournal = db.find('journal_entries', e => e.userId === req.user.id).sort((a, b) => new Date(b.date) - new Date(a.date))[0];

    const txs = db.find('transactions', t => t.userId === req.user.id && new Date(t.date) >= monthStart && new Date(t.date) <= monthEnd);
    const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const maxStreak = habits.reduce((max, h) => Math.max(max, h.currentStreak || 0), 0);

    res.json({
      stats: {
        totalHabits: habits.length,
        habitsCompletedToday: loggedIds.size,
        tasksDueToday: todayTasks.length,
        overdueTasks: overdueTasks.length,
        totalNotes,
        activeGoals: goals.length,
        monthlyBalance: income - expenses,
        currentStreak: maxStreak
      },
      pendingHabits,
      todayTasks,
      overdueTasks,
      goals,
      recentMood: recentJournal?.mood || null,
      finance: { income, expenses, balance: income - expenses }
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
