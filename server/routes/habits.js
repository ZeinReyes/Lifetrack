import express from 'express';
import { Habit, HabitLog } from '../models/index.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// GET /api/habits
router.get('/', auth, async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user._id, isArchived: false });
    const logs = await HabitLog.find({ userId: req.user._id });
    const result = habits.map(h => ({
      ...h.toObject(),
      logs: logs.filter(l => l.habitId.toString() === h._id.toString()),
    }));
    res.json(result);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/habits
router.post('/', auth, async (req, res) => {
  try {
    const { name, description, category, color, icon, frequency, targetCount, unit } = req.body;
    const habit = await Habit.create({
      userId: req.user._id, name, description, category, color, icon, frequency, targetCount, unit,
    });
    res.status(201).json({ ...habit.toObject(), logs: [] });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// PUT /api/habits/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, description, category, color, icon, frequency, targetCount, unit } = req.body;
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { name, description, category, color, icon, frequency, targetCount, unit },
      { new: true }
    );
    const logs = await HabitLog.find({ habitId: req.params.id });
    res.json({ ...habit.toObject(), logs });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// DELETE /api/habits/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await Habit.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    await HabitLog.deleteMany({ habitId: req.params.id });
    res.json({ message: 'Habit deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/habits/:id/log
router.post('/:id/log', auth, async (req, res) => {
  try {
    const { date, completed, count, note } = req.body;
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.user._id });
    if (!habit) return res.status(404).json({ message: 'Habit not found' });

    await HabitLog.findOneAndUpdate(
      { habitId: req.params.id, date },
      { habitId: req.params.id, userId: req.user._id, date, completed: !!completed, count: count || 0, note: note || '' },
      { upsert: true, new: true }
    );

    // Recalculate streak
    const logs = await HabitLog.find({ habitId: req.params.id, completed: true }).sort({ date: -1 });
    let streak = 0;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    let check = new Date(today);
    for (const log of logs) {
      const d = new Date(log.date); d.setHours(0, 0, 0, 0);
      if (d.getTime() === check.getTime()) { streak++; check.setDate(check.getDate() - 1); }
      else break;
    }
    const longest = Math.max(habit.longestStreak || 0, streak);
    const updatedHabit = await Habit.findByIdAndUpdate(
      req.params.id,
      { currentStreak: streak, longestStreak: longest, totalCompletions: logs.length },
      { new: true }
    );
    const allLogs = await HabitLog.find({ habitId: req.params.id });
    res.json({ ...updatedHabit.toObject(), logs: allLogs });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
