import express from 'express';
import { Habit, HabitLog, Task, Note, Goal, Transaction, JournalEntry } from '../models/index.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// GET /api/dashboard
router.get('/', auth, async (req, res) => {
  try {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();

    const [habits, loggedToday, allTasks, totalNotes, goals, recentJournal, txs] = await Promise.all([
      Habit.find({ userId: req.user._id, isArchived: false }),
      HabitLog.find({ userId: req.user._id, date: todayStr, completed: true }),
      Task.find({ userId: req.user._id, status: { $ne: 'done' } }),
      Note.countDocuments({ userId: req.user._id, isArchived: false }),
      Goal.find({ userId: req.user._id, isArchived: false, status: { $ne: 'completed' } }).limit(5),
      JournalEntry.findOne({ userId: req.user._id }).sort({ date: -1 }),
      Transaction.find({ userId: req.user._id, date: { $gte: monthStart, $lte: monthEnd } }),
    ]);

    const loggedIds = new Set(loggedToday.map(l => l.habitId.toString()));
    const pendingHabits = habits.filter(h => !loggedIds.has(h._id.toString())).slice(0, 5);
    const todayTasks = allTasks.filter(t => t.dueDate?.startsWith(todayStr));
    const overdueTasks = allTasks.filter(t => t.dueDate && t.dueDate < todayStr).slice(0, 5);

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
        currentStreak: maxStreak,
      },
      pendingHabits,
      todayTasks,
      overdueTasks,
      goals,
      recentMood: recentJournal?.mood || null,
      finance: { income, expenses, balance: income - expenses },
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
