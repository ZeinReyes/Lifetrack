import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import {
  Zap, CheckSquare, StickyNote, Target, DollarSign,
  TrendingUp, AlertCircle, ArrowRight, Calendar, Flame
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const MOOD_EMOJI = { amazing: '🤩', good: '😊', okay: '😐', bad: '😔', terrible: '😢' };
const PRIORITY_COLOR = { low: 'var(--green)', medium: 'var(--yellow)', high: 'var(--red)', urgent: 'var(--red)' };

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(r => { setData(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}><div className="spinner" /></div>;
  if (!data) return null;

  const { stats, pendingHabits, todayTasks, overdueTasks, goals, recentMood, finance } = data;

  const statCards = [
    { label: 'Habits Today', value: `${stats.habitsCompletedToday}/${stats.totalHabits}`, icon: Zap, color: 'var(--accent)', bg: 'var(--accent-dim)', link: '/habits' },
    { label: 'Tasks Due Today', value: stats.tasksDueToday, icon: CheckSquare, color: 'var(--green)', bg: 'var(--green-dim)', link: '/tasks' },
    { label: 'Active Goals', value: stats.activeGoals, icon: Target, color: 'var(--purple)', bg: 'var(--purple-dim)', link: '/goals' },
    { label: 'Current Streak', value: `${stats.currentStreak}d`, icon: Flame, color: 'var(--orange)', bg: 'rgba(249,115,22,0.15)', link: '/habits' },
    { label: 'Monthly Balance', value: `$${stats.monthlyBalance?.toFixed(0) || 0}`, icon: DollarSign, color: stats.monthlyBalance >= 0 ? 'var(--green)' : 'var(--red)', bg: stats.monthlyBalance >= 0 ? 'var(--green-dim)' : 'var(--red-dim)', link: '/finance' },
    { label: 'Total Notes', value: stats.totalNotes, icon: StickyNote, color: 'var(--blue)', bg: 'var(--blue-dim)', link: '/notes' },
  ];

  const pieData = finance.income > 0 || finance.expenses > 0 ? [
    { name: 'Income', value: finance.income },
    { name: 'Expenses', value: finance.expenses },
  ] : null;

  return (
    <div className="fade-in">
      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16, marginBottom: 28 }}>
        {statCards.map(({ label, value, icon: Icon, color, bg, link }) => (
          <Link key={label} to={link} style={{ textDecoration: 'none' }}>
            <div className="stat-card" style={{ '--card-accent': color }}>
              <div className="stat-icon" style={{ background: bg, color }}>
                <Icon size={18} />
              </div>
              <div className="stat-value" style={{ color }}>{value}</div>
              <div className="stat-label">{label}</div>
            </div>
          </Link>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20 }}>
        {/* Today's Habits */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ fontSize: '0.95rem' }}>Pending Habits</h3>
            <Link to="/habits" style={{ fontSize: '0.75rem', color: 'var(--accent-light)', display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {pendingHabits.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--green)' }}>
              <span style={{ fontSize: 24 }}>🎉</span>
              <p style={{ fontSize: '0.85rem', marginTop: 8 }}>All habits done today!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pendingHabits.map(h => (
                <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: 'var(--bg-hover)', borderRadius: 8 }}>
                  <span style={{ fontSize: 16 }}>{h.icon || '⭐'}</span>
                  <span style={{ fontSize: '0.85rem', flex: 1 }}>{h.name}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{h.category?.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Today's Tasks */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ fontSize: '0.95rem' }}>Today's Tasks</h3>
            <Link to="/tasks" style={{ fontSize: '0.75rem', color: 'var(--accent-light)', display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {overdueTasks.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', background: 'var(--red-dim)', borderRadius: 6, marginBottom: 10, fontSize: '0.78rem', color: 'var(--red)' }}>
              <AlertCircle size={13} />
              {overdueTasks.length} overdue task{overdueTasks.length > 1 ? 's' : ''}
            </div>
          )}
          {todayTasks.length === 0 && overdueTasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No tasks due today
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {todayTasks.slice(0, 5).map(t => (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', background: 'var(--bg-hover)', borderRadius: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: PRIORITY_COLOR[t.priority], flexShrink: 0 }} />
                  <span style={{ fontSize: '0.85rem', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Goals Progress */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ fontSize: '0.95rem' }}>Active Goals</h3>
            <Link to="/goals" style={{ fontSize: '0.75rem', color: 'var(--accent-light)', display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {goals.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No active goals</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {goals.slice(0, 4).map(g => (
                <div key={g.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{g.title}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-light)', flexShrink: 0, marginLeft: 8 }}>{g.progress}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${g.progress}%`, background: g.color || 'var(--accent)' }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Finance & Mood Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginTop: 20 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ fontSize: '0.95rem' }}>Monthly Finance</h3>
            <Link to="/finance" style={{ fontSize: '0.75rem', color: 'var(--accent-light)', display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={12} />
            </Link>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            {pieData ? (
              <ResponsiveContainer width={120} height={120}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={30} outerRadius={50} dataKey="value">
                    <Cell fill="var(--green)" />
                    <Cell fill="var(--red)" />
                  </Pie>
                  <Tooltip formatter={(v) => `$${v.toFixed(2)}`} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ width: 120, height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>No data yet</div>
            )}
            <div style={{ flex: 1 }}>
              {[
                { label: 'Income', value: finance.income, color: 'var(--green)' },
                { label: 'Expenses', value: finance.expenses, color: 'var(--red)' },
                { label: 'Balance', value: finance.balance, color: finance.balance >= 0 ? 'var(--green)' : 'var(--red)' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{label}</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color }}>${Math.abs(value).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
          <Calendar size={20} color="var(--text-muted)" />
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Today's Date</div>
          <div style={{ fontSize: '2rem', fontFamily: 'var(--font-display)', fontWeight: 800 }}>{format(new Date(), 'd')}</div>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{format(new Date(), 'MMMM yyyy')}</div>
          {recentMood && (
            <>
              <div className="divider" style={{ width: '100%', margin: '8px 0' }} />
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Last mood</div>
              <div style={{ fontSize: '2rem' }}>{MOOD_EMOJI[recentMood]}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{recentMood}</div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
