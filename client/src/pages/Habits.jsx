import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format, addDays, subDays, startOfWeek, isSameDay, isFuture, isToday } from 'date-fns';
import { Plus, Zap, Edit2, Trash2, X, Check, Flame, Trophy, ChevronLeft, ChevronRight } from 'lucide-react';

const CATEGORIES = ['Health & Fitness','Mental & Mindfulness','Productivity & Learning','Lifestyle & Nutrition','Finance','Social','Custom'];
const COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#3b82f6','#a855f7','#ec4899','#f97316'];
const ICONS = ['⭐','💪','🧘','📚','💧','🏃','🍎','😴','✍️','🎯','💰','🌿','🧠','❤️','🎨','🎵'];
const defaultForm = { name: '', description: '', category: 'Health & Fitness', color: '#6366f1', icon: '⭐', frequency: 'daily', targetCount: 1, unit: 'times' };

export default function Habits() {
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));

  const today = new Date(); today.setHours(0,0,0,0);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const fetchHabits = () => api.get('/habits').then(r => { setHabits(r.data); setLoading(false); });
  useEffect(() => { fetchHabits(); }, []);

  const openCreate = () => { setEditing(null); setForm(defaultForm); setModal(true); };
  const openEdit = h => { setEditing(h.id); setForm({ name: h.name, description: h.description || '', category: h.category, color: h.color, icon: h.icon, frequency: h.frequency, targetCount: h.targetCount, unit: h.unit }); setModal(true); };
  const closeModal = () => { setModal(false); setEditing(null); };

  const handleSave = async e => {
    e.preventDefault(); setSaving(true);
    try {
      if (editing) {
        const r = await api.put(`/habits/${editing}`, form);
        setHabits(prev => prev.map(h => h.id === editing ? r.data : h));
        toast.success('Habit updated');
      } else {
        const r = await api.post('/habits', form);
        setHabits(prev => [r.data, ...prev]);
        toast.success('Habit created!');
      }
      closeModal();
    } catch (err) { toast.error(err.response?.data?.message || 'Error saving'); }
    setSaving(false);
  };

  const handleDelete = async id => {
    if (!window.confirm('Delete this habit?')) return;
    try { await api.delete(`/habits/${id}`); setHabits(prev => prev.filter(h => h.id !== id)); toast.success('Deleted'); }
    catch { toast.error('Error deleting'); }
  };

  const isLogged = (habit, day) => habit.logs?.some(l => isSameDay(new Date(l.date), day) && l.completed);
  const isDayFuture = day => { const d = new Date(day); d.setHours(0,0,0,0); return d > today; };

  const toggleLog = async (habit, day) => {
    if (isDayFuture(day)) return;
    const dateStr = format(day, 'yyyy-MM-dd');
    const completed = !isLogged(habit, day);
    try {
      const r = await api.post(`/habits/${habit.id}/log`, { date: dateStr, completed, count: completed ? 1 : 0 });
      setHabits(prev => prev.map(h => h.id === habit.id ? r.data : h));
      if (completed) toast.success('Logged! 🎉', { duration: 1200 });
    } catch { toast.error('Error logging'); }
  };

  const prevWeek = () => setWeekStart(d => subDays(d, 7));
  const nextWeek = () => { const next = addDays(weekStart, 7); if (next <= today) setWeekStart(next); };
  const goToday = () => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const isCurrentWeek = isSameDay(weekStart, startOfWeek(new Date(), { weekStartsOn: 1 }));

  const h = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300 }}><div className="spinner" /></div>;

  const completedToday = habits.filter(h => isLogged(h, today)).length;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Habit Tracker</h1>
          <p className="page-subtitle">{habits.length} habits · {completedToday}/{habits.length} done today</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> New Habit</button>
      </div>

      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:20 }}>
        <button className="btn btn-secondary btn-sm" onClick={prevWeek}><ChevronLeft size={15} /></button>
        <div style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:'0.95rem', minWidth:220, textAlign:'center' }}>
          {format(weekStart, 'MMM d')} — {format(addDays(weekStart, 6), 'MMM d, yyyy')}
        </div>
        <button className="btn btn-secondary btn-sm" onClick={nextWeek} disabled={isCurrentWeek} style={{ opacity: isCurrentWeek ? 0.3 : 1, cursor: isCurrentWeek ? 'not-allowed' : 'pointer' }}>
          <ChevronRight size={15} />
        </button>
        {!isCurrentWeek && (
          <button className="btn btn-sm" onClick={goToday} style={{ background:'var(--accent-dim)', color:'var(--accent-light)', border:'1px solid var(--accent)' }}>
            This Week
          </button>
        )}
      </div>

      {habits.length === 0 ? (
        <div className="empty-state">
          <Zap size={48} />
          <h3>No habits yet</h3>
          <p>Start building positive routines</p>
          <button className="btn btn-primary" onClick={openCreate} style={{ marginTop:16 }}><Plus size={16} /> Create First Habit</button>
        </div>
      ) : (
        <div className="habit-table-wrap">
          <table className="habit-table">
            <thead>
              <tr>
                <th style={{ textAlign:'left' }}>Habit</th>
                {weekDays.map(day => {
                  const future = isDayFuture(day);
                  const todayDay = isToday(day);
                  return (
                    <th key={day.toISOString()} className={todayDay ? 'today-col' : ''} style={{ opacity: future ? 0.4 : 1 }}>
                      <div>{format(day, 'EEE')}</div>
                      <div style={{ fontSize:'1rem', fontWeight:800, color: todayDay ? 'var(--accent-light)' : 'var(--text-primary)' }}>
                        {format(day, 'd')}
                      </div>
                    </th>
                  );
                })}
                <th style={{ textAlign:'center' }}>Week</th>
                <th style={{ textAlign:'center', width:80 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {habits.map(habit => {
                const weekDone = weekDays.filter(d => isLogged(habit, d)).length;
                const validDays = weekDays.filter(d => !isDayFuture(d)).length;
                const pct = validDays > 0 ? Math.round((weekDone / validDays) * 100) : 0;
                return (
                  <tr key={habit.id}>
                    <td className="habit-name-cell">
                      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                        <div style={{ width:34, height:34, borderRadius:8, background:`${habit.color}22`, border:`2px solid ${habit.color}44`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, flexShrink:0 }}>
                          {habit.icon}
                        </div>
                        <div style={{ minWidth:0 }}>
                          <div style={{ fontSize:'0.875rem', fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{habit.name}</div>
                          <div style={{ display:'flex', alignItems:'center', gap:4, marginTop:2 }}>
                            {habit.currentStreak > 0 && (
                              <span style={{ fontSize:'0.68rem', color:'var(--orange)', display:'flex', alignItems:'center', gap:2 }}>
                                <Flame size={10} />{habit.currentStreak}d
                              </span>
                            )}
                            <span style={{ fontSize:'0.68rem', color:'var(--text-muted)' }}>{habit.category?.split(' ')[0]}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    {weekDays.map(day => {
                      const logged = isLogged(habit, day);
                      const future = isDayFuture(day);
                      const todayDay = isToday(day);
                      return (
                        <td key={day.toISOString()} className="day-cell" style={{ background: todayDay ? 'rgba(99,102,241,0.04)' : undefined }}>
                          <div
                            className={`habit-check ${logged ? 'checked' : ''} ${future ? 'future' : ''}`}
                            onClick={() => toggleLog(habit, day)}
                            title={future ? 'Future date' : format(day, 'MMM d')}
                            style={{ borderColor: logged ? habit.color : todayDay ? `${habit.color}66` : undefined, background: logged ? habit.color : undefined }}
                          >
                            {logged && <Check size={14} color="white" strokeWidth={3} />}
                          </div>
                        </td>
                      );
                    })}
                    <td style={{ textAlign:'center', minWidth:80 }}>
                      <div style={{ fontSize:'0.75rem', fontWeight:700, color: pct === 100 ? 'var(--green)' : pct >= 50 ? 'var(--accent-light)' : 'var(--text-secondary)', marginBottom:4 }}>
                        {weekDone}/{validDays}
                      </div>
                      <div className="progress-bar" style={{ height:4 }}>
                        <div className="progress-fill" style={{ width:`${pct}%`, background: habit.color }} />
                      </div>
                    </td>
                    <td style={{ textAlign:'center' }}>
                      <div style={{ display:'flex', gap:2, justifyContent:'center' }}>
                        <button className="btn-icon" onClick={() => openEdit(habit)}><Edit2 size={14} /></button>
                        <button className="btn-icon" onClick={() => handleDelete(habit.id)} style={{ color:'var(--red)' }}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modal && createPortal(
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Habit' : 'New Habit'}</h2>
              <button className="btn-icon" onClick={closeModal}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div className="form-group">
                <label className="form-label">Habit Name</label>
                <input className="input" name="name" placeholder="e.g. Exercise 30 minutes" value={form.name} onChange={h} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="input" name="description" placeholder="Optional details" value={form.description} onChange={h} />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="select" name="category" value={form.category} onChange={h}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Icon</label>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                    {ICONS.map(icon => (
                      <button key={icon} type="button" onClick={() => setForm(p => ({ ...p, icon }))}
                        style={{ width:32, height:32, border:`2px solid ${form.icon===icon ? 'var(--accent)' : 'var(--border)'}`, borderRadius:6, background: form.icon===icon ? 'var(--accent-dim)' : 'var(--bg-hover)', cursor:'pointer', fontSize:16 }}>
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <div style={{ display:'flex', gap:8 }}>
                  {COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setForm(p => ({ ...p, color:c }))}
                      style={{ width:28, height:28, borderRadius:'50%', background:c, border: form.color===c ? '3px solid white' : '3px solid transparent', cursor:'pointer', outline: form.color===c ? `2px solid ${c}` : 'none' }} />
                  ))}
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Target Count</label>
                  <input className="input" type="number" name="targetCount" min="1" value={form.targetCount} onChange={h} />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input className="input" name="unit" placeholder="times, minutes..." value={form.unit} onChange={h} />
                </div>
              </div>
              <div style={{ display:'flex', gap:10, marginTop:8 }}>
                <button type="button" className="btn btn-secondary" onClick={closeModal} style={{ flex:1 }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ flex:2, justifyContent:'center' }}>
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Habit'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}