import mongoose from 'mongoose';

const { Schema } = mongoose;

// ── User ──────────────────────────────────────────────────────────────────────
const userSchema = new Schema({
  name:                 { type: String, required: true, trim: true },
  email:                { type: String, required: true, unique: true, lowercase: true },
  password:             { type: String, required: true },
  avatar:               { type: String, default: '' },
  theme:                { type: String, default: 'dark' },
  timezone:             { type: String, default: 'UTC' },
  lastLogin:            { type: Date },
  resetPasswordToken:   { type: String },
  resetPasswordExpire:  { type: Date },
}, { timestamps: true });

// ── Habit ─────────────────────────────────────────────────────────────────────
const habitSchema = new Schema({
  userId:           { type: Schema.Types.ObjectId, ref: 'User', required: true },
  name:             { type: String, required: true },
  description:      { type: String, default: '' },
  category:         { type: String, default: 'Custom' },
  color:            { type: String, default: '#6366f1' },
  icon:             { type: String, default: '⭐' },
  frequency:        { type: String, default: 'daily' },
  targetCount:      { type: Number, default: 1 },
  unit:             { type: String, default: 'times' },
  currentStreak:    { type: Number, default: 0 },
  longestStreak:    { type: Number, default: 0 },
  totalCompletions: { type: Number, default: 0 },
  isArchived:       { type: Boolean, default: false },
}, { timestamps: true });

// ── Habit Log ─────────────────────────────────────────────────────────────────
const habitLogSchema = new Schema({
  habitId:   { type: Schema.Types.ObjectId, ref: 'Habit', required: true },
  userId:    { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date:      { type: String, required: true }, // 'YYYY-MM-DD'
  completed: { type: Boolean, default: false },
  count:     { type: Number, default: 0 },
  note:      { type: String, default: '' },
}, { timestamps: true });

// ── Task ──────────────────────────────────────────────────────────────────────
const taskSchema = new Schema({
  userId:      { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title:       { type: String, required: true },
  description: { type: String, default: '' },
  status:      { type: String, default: 'todo' },
  priority:    { type: String, default: 'medium' },
  category:    { type: String, default: 'General' },
  dueDate:     { type: String, default: null },
  tags:        [String],
  subtasks:    [Schema.Types.Mixed],
  completedAt: { type: Date },
}, { timestamps: true });

// ── Note ──────────────────────────────────────────────────────────────────────
const noteSchema = new Schema({
  userId:     { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title:      { type: String, required: true },
  content:    { type: String, default: '' },
  category:   { type: String, default: 'General' },
  tags:       [String],
  color:      { type: String, default: '#1e293b' },
  isPinned:   { type: Boolean, default: false },
  isArchived: { type: Boolean, default: false },
}, { timestamps: true });

// ── Goal ──────────────────────────────────────────────────────────────────────
const goalSchema = new Schema({
  userId:      { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title:       { type: String, required: true },
  description: { type: String, default: '' },
  category:    { type: String, default: 'Personal' },
  targetDate:  { type: String, default: null },
  progress:    { type: Number, default: 0 },
  status:      { type: String, default: 'not-started' },
  priority:    { type: String, default: 'medium' },
  color:       { type: String, default: '#6366f1' },
  milestones:  [Schema.Types.Mixed],
  notes:       { type: String, default: '' },
  isArchived:  { type: Boolean, default: false },
}, { timestamps: true });

// ── Transaction ───────────────────────────────────────────────────────────────
const transactionSchema = new Schema({
  userId:        { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type:          { type: String, required: true }, // 'income' | 'expense'
  amount:        { type: Number, required: true },
  category:      { type: String, required: true },
  description:   { type: String, default: '' },
  date:          { type: String, default: () => new Date().toISOString() },
  paymentMethod: { type: String, default: 'cash' },
  tags:          [String],
}, { timestamps: true });

// ── Budget ────────────────────────────────────────────────────────────────────
const budgetSchema = new Schema({
  userId:   { type: Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, required: true },
  limit:    { type: Number, required: true },
}, { timestamps: true });

// ── Journal Entry ─────────────────────────────────────────────────────────────
const journalEntrySchema = new Schema({
  userId:    { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title:     { type: String, default: '' },
  content:   { type: String, required: true },
  mood:      { type: String, default: 'okay' },
  tags:      [String],
  gratitude: [String],
  date:      { type: String, default: () => new Date().toISOString() },
}, { timestamps: true });

export const User         = mongoose.model('User',         userSchema);
export const Habit        = mongoose.model('Habit',        habitSchema);
export const HabitLog     = mongoose.model('HabitLog',     habitLogSchema);
export const Task         = mongoose.model('Task',         taskSchema);
export const Note         = mongoose.model('Note',         noteSchema);
export const Goal         = mongoose.model('Goal',         goalSchema);
export const Transaction  = mongoose.model('Transaction',  transactionSchema);
export const Budget       = mongoose.model('Budget',       budgetSchema);
export const JournalEntry = mongoose.model('JournalEntry', journalEntrySchema);
