import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format, differenceInDays } from 'date-fns';
import { Plus, X, Edit2, Trash2, Target, CheckCircle, Circle } from 'lucide-react';

const STATUS_CONFIG = { 'not-started': { color: 'var(--text-muted)', bg: 'var(--bg-hover)' }, 'in-progress': { color: 'var(--blue)', bg: 'var(--blue-dim)' }, completed: { color: 'var(--green)', bg: 'var(--green-dim)' }, paused: { color: 'var(--yellow)', bg: 'var(--yellow-dim)' } };
const PRIORITY_COLOR = { low: 'var(--green)', medium: 'var(--yellow)', high: 'var(--red)' };
const COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#3b82f6','#a855f7','#ec4899','#f97316'];
const defaultForm = { title: '', description: '', category: 'Personal', targetDate: '', progress: 0, status: 'not-started', priority: 'medium', color: '#6366f1', notes: '', milestones: [] };

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [msInput, setMsInput] = useState('');

  const fetchGoals = () => api.get('/goals').then(r => { setGoals(r.data); setLoading(false); });
  useEffect(() => { fetchGoals(); }, []);

  const openCreate = () => { setEditing(null); setForm(defaultForm); setMsInput(''); setModal(true); };
  const openEdit = g => { setEditing(g.id); setForm({ title: g.title, description: g.description || '', category: g.category, targetDate: g.targetDate ? format(new Date(g.targetDate), 'yyyy-MM-dd') : '', progress: g.progress, status: g.status, priority: g.priority, color: g.color, notes: g.notes || '', milestones: g.milestones || [] }); setMsInput(''); setModal(true); };

  const handleSave = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const r = await api.put(`/goals/${editing}`, form);
        setGoals(prev => prev.map(g => g.id === editing ? r.data : g));
        toast.success('Goal updated');
      } else {
        const r = await api.post('/goals', form);
        setGoals(prev => [r.data, ...prev]);
        toast.success('Goal created!');
      }
      setModal(false);
    } catch { toast.error('Error saving goal'); }
    setSaving(false);
  };

  const handleDelete = async id => {
    if (!window.confirm('Delete this goal?')) return;
    try { await api.delete(`/goals/${id}`); setGoals(prev => prev.filter(g => g.id !== id)); toast.success('Goal deleted'); }
    catch { toast.error('Error deleting'); }
  };

  const updateProgress = async (id, progress) => {
    try {
      const status = progress === 100 ? 'completed' : progress > 0 ? 'in-progress' : 'not-started';
      const r = await api.put(`/goals/${id}`, { progress, status });
      setGoals(prev => prev.map(g => g.id === id ? r.data : g));
      if (progress === 100) toast.success('Goal completed! 🎉');
    } catch { toast.error('Error'); }
  };

  const toggleMilestone = async (goal, msIdx) => {
    const updated = goal.milestones.map((m, i) => i === msIdx ? { ...m, isCompleted: !m.isCompleted, completedAt: !m.isCompleted ? new Date() : null } : m);
    const completedCount = updated.filter(m => m.isCompleted).length;
    const progress = updated.length > 0 ? Math.round((completedCount / updated.length) * 100) : goal.progress;
    try {
      const r = await api.put(`/goals/${goal.id}`, { milestones: updated, progress });
      setGoals(prev => prev.map(g => g.id === goal.id ? r.data : g));
    } catch { toast.error('Error'); }
  };

  const addMilestone = () => {
    if (!msInput.trim()) return;
    setForm(p => ({ ...p, milestones: [...p.milestones, { title: msInput.trim(), isCompleted: false }] }));
    setMsInput('');
  };

  const h = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  if (loading) return null;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Goals</h1>
          <p className="page-subtitle">{goals.filter(g => g.status !== 'completed').length} active · {goals.filter(g => g.status === 'completed').length} completed</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> New Goal</button>
      </div>

      {goals.length === 0 ? (
        <div className="empty-state">
          <Target size={48} />
          <h3>No goals yet</h3>
          <p>Set goals and track your progress</p>
          <button className="btn btn-primary" onClick={openCreate} style={{ marginTop: 16 }}><Plus size={16} /> Create Goal</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {goals.map(goal => {
            const daysLeft = goal.targetDate ? differenceInDays(new Date(goal.targetDate), new Date()) : null;
            const sc = STATUS_CONFIG[goal.status];
            return (
              <div key={goal.id} className="card" style={{ borderLeft: `4px solid ${goal.color}` }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>{goal.title}</h3>
                      <span style={{ fontSize: '0.72rem', padding: '2px 10px', borderRadius: 100, background: sc.bg, color: sc.color, fontWeight: 600 }}>
                        {goal.status.replace('-', ' ')}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: PRIORITY_COLOR[goal.priority] }}>{goal.priority} priority</span>
                      {daysLeft !== null && (
                        <span style={{ fontSize: '0.72rem', color: daysLeft < 7 ? 'var(--red)' : daysLeft < 30 ? 'var(--yellow)' : 'var(--text-muted)' }}>
                          {daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : `${daysLeft}d left`}
                        </span>
                      )}
                    </div>
                    {goal.description && <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginBottom: 10 }}>{goal.description}</p>}

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                      <input type="range" min="0" max="100" value={goal.progress}
                        onChange={e => updateProgress(goal.id, parseInt(e.target.value))}
                        style={{ flex: 1, accentColor: goal.color, cursor: 'pointer' }} />
                      <span style={{ fontSize: '0.875rem', fontWeight: 700, color: goal.color, minWidth: 40 }}>{goal.progress}%</span>
                    </div>
                    <div className="progress-bar" style={{ marginBottom: 12 }}>
                      <div className="progress-fill" style={{ width: `${goal.progress}%`, background: goal.color }} />
                    </div>

                    {goal.milestones?.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {goal.milestones.map((m, i) => (
                          <div key={i} onClick={() => toggleMilestone(goal, i)}
                            style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '4px 0' }}>
                            {m.isCompleted ? <CheckCircle size={15} color="var(--green)" /> : <Circle size={15} color="var(--text-muted)" />}
                            <span style={{ fontSize: '0.82rem', textDecoration: m.isCompleted ? 'line-through' : 'none', color: m.isCompleted ? 'var(--text-muted)' : 'var(--text-primary)' }}>{m.title}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn-icon" onClick={() => openEdit(goal)}><Edit2 size={15} /></button>
                    <button className="btn-icon" onClick={() => handleDelete(goal.id)} style={{ color: 'var(--red)' }}><Trash2 size={15} /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ✅ Portal renders modal directly on document.body, escaping the sidebar layout */}
      {modal && createPortal(
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" style={{ maxWidth: 580 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Goal' : 'New Goal'}</h2>
              <button className="btn-icon" onClick={() => setModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Goal Title</label>
                <input className="input" name="title" placeholder="What do you want to achieve?" value={form.title} onChange={h} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="textarea" name="description" placeholder="Describe your goal..." value={form.description} onChange={h} style={{ minHeight: 70 }} />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input className="input" name="category" placeholder="Personal, Career, Health..." value={form.category} onChange={h} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Date</label>
                  <input className="input" type="date" name="targetDate" value={form.targetDate} onChange={h} />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="select" name="priority" value={form.priority} onChange={h}>
                    {['low','medium','high'].map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" name="status" value={form.status} onChange={h}>
                    {['not-started','in-progress','completed','paused'].map(s => <option key={s} value={s}>{s.replace('-',' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {COLORS.map(c => <button key={c} type="button" onClick={() => setForm(p => ({ ...p, color: c }))} style={{ width: 28, height: 28, background: c, border: `3px solid ${form.color === c ? 'white' : 'transparent'}`, borderRadius: '50%', cursor: 'pointer', outline: form.color === c ? `2px solid ${c}` : 'none' }} />)}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Initial Progress: {form.progress}%</label>
                <input type="range" min="0" max="100" name="progress" value={form.progress} onChange={h} style={{ accentColor: form.color }} />
              </div>
              <div className="form-group">
                <label className="form-label">Milestones</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="input" placeholder="Add a milestone..." value={msInput} onChange={e => setMsInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addMilestone())} />
                  <button type="button" className="btn btn-secondary" onClick={addMilestone}><Plus size={15} /></button>
                </div>
                {form.milestones.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8 }}>
                    {form.milestones.map((m, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: 'var(--bg-hover)', borderRadius: 6 }}>
                        <Circle size={13} color="var(--text-muted)" />
                        <span style={{ flex: 1, fontSize: '0.83rem' }}>{m.title}</span>
                        <button type="button" className="btn-icon" style={{ padding: 2 }} onClick={() => setForm(p => ({ ...p, milestones: p.milestones.filter((_, j) => j !== i) }))}><X size={13} /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)} style={{ flex: 1 }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ flex: 2, justifyContent: 'center' }}>
                  {saving ? 'Saving...' : editing ? 'Update Goal' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body  // ✅ Renders outside the sidebar-shifted layout
      )}
    </div>
  );
}