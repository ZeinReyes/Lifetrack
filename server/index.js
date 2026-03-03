import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import connectDB from './database.js';

dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '10mb' }));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use('/api/', limiter);

// Routes
import authRoutes      from './routes/auth.js';
import habitRoutes     from './routes/habits.js';
import noteRoutes      from './routes/notes.js';
import goalRoutes      from './routes/goals.js';
import taskRoutes      from './routes/tasks.js';
import financeRoutes   from './routes/finance.js';
import journalRoutes   from './routes/journal.js';
import dashboardRoutes from './routes/dashboard.js';

app.use('/api/auth',      authRoutes);
app.use('/api/habits',    habitRoutes);
app.use('/api/notes',     noteRoutes);
app.use('/api/goals',     goalRoutes);
app.use('/api/tasks',     taskRoutes);
app.use('/api/finance',   financeRoutes);
app.use('/api/journal',   journalRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', db: 'mongodb', timestamp: new Date() }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
