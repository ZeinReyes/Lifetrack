import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format, isPast, isToday } from 'date-fns';
import { Plus, X, Edit2, Trash2, CheckSquare, Clock, AlertCircle, ChevronDown } from 'lucide-react';

const STATUSES = [
  { key: 'todo', label: 'To Do', color: 'var(--text-muted)' },
  { key: 'in-progress', label: 'In Progress', color: 'var(--blue)' },
  { key: 'done', label: 'Done', color: 'var(--green)' },
];

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const PRIORITY_COLOR = { low: 'var(--green)', medium: 'var(--yellow)', high: 'var(--orange)', urgent: 'var(--red)' };
const PRIORITY_BG = { low: 'var(--green-dim)', medium: 'var(--yellow-dim)', high: 'rgba(249,115,22,0.15)', urgent: 'var(--red-dim)' };

const defaultForm = { title: '', description: '', priority: 'medium', category: 'General', dueDate: '', tags: '' };

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('all');

  const fetchTasks = () => api.get('/tasks').then(r => { setTasks(r.data); setLoading(false); });
  useEffect(() => { fetchTasks(); }, []);

  const byStatus = (status) => tasks.filter(t => {
    const matchStatus = t.status === status;
    if (filter === 'all') return matchStatus;
    if (filter === 'overdue') return matchStatus && t.dueDate && isPast(new Date(t.dueDate)) && status !== 'done';
    if (filter === 'today') return matchStatus && t.dueDate && isToday(new Date(t.dueDate));
    return matchStatus && t.priority === filter;
  });

  const openCreate = () => { setEditing(null); setForm(defaultForm); setModal(true); };
  const openEdit = (t) => { setEditing(t.id); setForm({ title: t.title, description: t.description || '', priority: t.priority, category: t.category, dueDate: t.dueDate ? format(new Date(t.dueDate), 'yyyy-MM-dd') : '', tags: t.tags?.join(', ') || '' }); setModal(true); };

  const handleSave = async e => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...form, tags: form.tags ? form.tags.split(',').map(t => t.trim()) : [] };
    try {
      if (editing) {
        const r = await api.put(`/tasks/${editing}`, payload);
        setTasks(prev => prev.map(t => t.id === editing ? r.data : t));
        toast.success('Task updated');
      } else {
        const r = await api.post('/tasks', payload);
        setTasks(prev => [r.data, ...prev]);
        toast.success('Task created!');
      }
      setModal(false);
    } catch (err) { toast.error('Error saving task'); }
    setSaving(false);
  };

  const updateStatus = async (id, status) => {
    try {
      const r = await api.put(`/tasks/${id}`, { status });
      setTasks(prev => prev.map(t => t.id === id ? r.data : t));
      if (status === 'done') toast.success('Task completed! ✅', { duration: 1500 });
    } catch { toast.error('Error updating'); }
  };

  const handleDelete = async id => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      setTasks(prev => prev.filter(t => t.id !== id));
      toast.success('Task deleted');
    } catch { toast.error('Error deleting'); }
  };

  const h = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const TaskCard = ({ task }) => {
    const isOverdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'done';
    const isDueToday = task.dueDate && isToday(new Date(task.dueDate));
    return (
      <div className="card card-sm" style={{ marginBottom: 10, cursor: 'default', border: isOverdue ? '1px solid rgba(239,68,68,0.3)' : undefined }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: PRIORITY_COLOR[task.priority], flexShrink: 0, marginTop: 6 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: '0.875rem', fontWeight: 500, marginBottom: 4, textDecoration: task.status === 'done' ? 'line-through' : 'none', color: task.status === 'done' ? 'var(--text-muted)' : undefined }}>{task.title}</p>
            {task.description && <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6 }}>{task.description}</p>}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {task.dueDate && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: '0.7rem', color: isOverdue ? 'var(--red)' : isDueToday ? 'var(--yellow)' : 'var(--text-muted)' }}>
                  {isOverdue ? <AlertCircle size={10} /> : <Clock size={10} />}
                  {format(new Date(task.dueDate), 'MMM d')}
                </span>
              )}
              <span style={{ fontSize: '0.7rem', padding: '1px 7px', borderRadius: 100, background: PRIORITY_BG[task.priority], color: PRIORITY_COLOR[task.priority] }}>{task.priority}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 2 }}>
            <button className="btn-icon" style={{ padding: 4 }} onClick={() => openEdit(task)}><Edit2 size={13} /></button>
            <button className="btn-icon" style={{ padding: 4, color: 'var(--red)' }} onClick={() => handleDelete(task.id)}><Trash2 size={13} /></button>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4, marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
          {STATUSES.map(s => (
            <button key={s.key} onClick={() => updateStatus(task.id, s.key)}
              style={{ flex: 1, padding: '4px 0', fontSize: '0.68rem', border: 'none', borderRadius: 5, cursor: 'pointer', fontWeight: task.status === s.key ? 700 : 400, background: task.status === s.key ? s.color : 'var(--bg-hover)', color: task.status === s.key ? 'white' : 'var(--text-muted)', transition: 'all 0.15s' }}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
    );
  };

  if (loading) return null;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">{tasks.filter(t => t.status !== 'done').length} remaining · {tasks.filter(t => t.status === 'done').length} completed</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="select" style={{ width: 'auto', paddingRight: 28 }} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">All Tasks</option>
            <option value="today">Due Today</option>
            <option value="overdue">Overdue</option>
            <option value="urgent">Urgent</option>
            <option value="high">High Priority</option>
          </select>
          <button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> New Task</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
        {STATUSES.map(({ key, label, color }) => {
          const cols = byStatus(key);
          return (
            <div key={key}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, paddingBottom: 12, borderBottom: `2px solid ${color}` }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 700 }}>{label}</span>
                <span style={{ fontSize: '0.75rem', background: `${color}22`, color, padding: '2px 8px', borderRadius: 100, fontWeight: 600 }}>{cols.length}</span>
              </div>
              <div>
                {cols.map(t => <TaskCard key={t.id} task={t} />)}
                {cols.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: '0.8rem', border: '1px dashed var(--border)', borderRadius: 10 }}>
                    No tasks here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {modal && createPortal(
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Task' : 'New Task'}</h2>
              <button className="btn-icon" onClick={() => setModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="input" name="title" placeholder="Task title" value={form.title} onChange={h} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="textarea" name="description" placeholder="Details (optional)" value={form.description} onChange={h} style={{ minHeight: 70 }} />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="select" name="priority" value={form.priority} onChange={h}>
                    {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input className="input" type="date" name="dueDate" value={form.dueDate} onChange={h} />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input className="input" name="category" placeholder="Work, Personal..." value={form.category} onChange={h} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tags</label>
                  <input className="input" name="tags" placeholder="tag1, tag2" value={form.tags} onChange={h} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)} style={{ flex: 1 }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ flex: 2, justifyContent: 'center' }}>
                  {saving ? 'Saving...' : editing ? 'Update Task' : 'Create Task'}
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