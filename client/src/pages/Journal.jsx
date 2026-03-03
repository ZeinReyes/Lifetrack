import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { Plus, X, Edit2, Trash2, BookOpen, Heart } from 'lucide-react';

const MOODS = [
  { key: 'amazing', emoji: '🤩', label: 'Amazing', color: '#10b981' },
  { key: 'good', emoji: '😊', label: 'Good', color: '#6366f1' },
  { key: 'okay', emoji: '😐', label: 'Okay', color: '#f59e0b' },
  { key: 'bad', emoji: '😔', label: 'Bad', color: '#f97316' },
  { key: 'terrible', emoji: '😢', label: 'Terrible', color: '#ef4444' },
];

const defaultForm = { title: '', content: '', mood: 'okay', tags: '', gratitude: ['', '', ''], date: format(new Date(), 'yyyy-MM-dd') };

export default function Journal() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState(null);

  const fetchEntries = () => api.get('/journal').then(r => { setEntries(r.data); setLoading(false); });
  useEffect(() => { fetchEntries(); }, []);

  const openCreate = () => { setEditing(null); setForm({ ...defaultForm, date: format(new Date(), 'yyyy-MM-dd') }); setModal(true); };
  const openEdit = e => { setEditing(e.id); setForm({ title: e.title || '', content: e.content, mood: e.mood, tags: e.tags?.join(', ') || '', gratitude: e.gratitude?.length ? [...e.gratitude, ...Array(3).fill('')].slice(0, 3) : ['', '', ''], date: format(new Date(e.date), 'yyyy-MM-dd') }); setModal(true); };

  const handleSave = async ev => {
    ev.preventDefault();
    setSaving(true);
    const payload = { ...form, tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [], gratitude: form.gratitude.filter(Boolean) };
    try {
      if (editing) {
        const r = await api.put(`/journal/${editing}`, payload);
        setEntries(prev => prev.map(e => e.id === editing ? r.data : e));
        if (selected?.id === editing) setSelected(r.data);
        toast.success('Entry updated');
      } else {
        const r = await api.post('/journal', payload);
        setEntries(prev => [r.data, ...prev]);
        toast.success('Entry saved!');
      }
      setModal(false);
    } catch { toast.error('Error saving'); }
    setSaving(false);
  };

  const handleDelete = async id => {
    if (!window.confirm('Delete this entry?')) return;
    try {
      await api.delete(`/journal/${id}`);
      setEntries(prev => prev.filter(e => e.id !== id));
      if (selected?.id === id) setSelected(null);
      toast.success('Entry deleted');
    } catch { toast.error('Error'); }
  };

  const moodData = entries.slice(0, 14).reverse().map(e => ({ date: format(new Date(e.date), 'MMM d'), mood: MOODS.find(m => m.key === e.mood)?.emoji || '😐', score: MOODS.findIndex(m => m.key === e.mood) + 1 }));

  const h = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  if (loading) return null;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Journal</h1>
          <p className="page-subtitle">{entries.length} entries · track your thoughts and mood</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> New Entry</button>
      </div>

      {moodData.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: '0.9rem', marginBottom: 12 }}>Recent Mood</h3>
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
            {moodData.map((d, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                <span style={{ fontSize: 20 }}>{d.mood}</span>
                <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{d.date}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {entries.length === 0 ? (
        <div className="empty-state">
          <BookOpen size={48} />
          <h3>Your journal is empty</h3>
          <p>Write your first entry to start tracking your thoughts and feelings</p>
          <button className="btn btn-primary" onClick={openCreate} style={{ marginTop: 16 }}><Plus size={16} /> Write First Entry</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 400px' : '1fr', gap: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14, alignContent: 'start' }}>
            {entries.map(entry => {
              const mood = MOODS.find(m => m.key === entry.mood);
              return (
                <div key={entry.id} onClick={() => setSelected(selected?.id === entry.id ? null : entry)}
                  className="card card-sm" style={{ cursor: 'pointer', border: selected?.id === entry.id ? '1px solid var(--accent)' : undefined }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                        <span style={{ fontSize: 18 }}>{mood?.emoji}</span>
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: mood?.color }}>{mood?.label}</span>
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{format(new Date(entry.date), 'EEEE, MMM d, yyyy')}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 2 }}>
                      <button className="btn-icon" style={{ padding: 4 }} onClick={e => { e.stopPropagation(); openEdit(entry); }}><Edit2 size={13} /></button>
                      <button className="btn-icon" style={{ padding: 4, color: 'var(--red)' }} onClick={e => { e.stopPropagation(); handleDelete(entry.id); }}><Trash2 size={13} /></button>
                    </div>
                  </div>
                  {entry.title && <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 6 }}>{entry.title}</h3>}
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>{entry.content}</p>
                  {entry.tags?.length > 0 && (
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 8 }}>
                      {entry.tags.slice(0, 3).map(t => <span key={t} className="tag" style={{ fontSize: '0.65rem' }}>#{t}</span>)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {selected && (
            <div>
              <div className="card" style={{ position: 'sticky', top: 80 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <span style={{ fontSize: 24 }}>{MOODS.find(m => m.key === selected.mood)?.emoji}</span>
                      <div>
                        <div style={{ fontWeight: 600 }}>{MOODS.find(m => m.key === selected.mood)?.label}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{format(new Date(selected.date), 'EEEE, MMMM d, yyyy')}</div>
                      </div>
                    </div>
                  </div>
                  <button className="btn-icon" onClick={() => setSelected(null)}><X size={16} /></button>
                </div>
                {selected.title && <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>{selected.title}</h2>}
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.8, marginBottom: 16 }}>{selected.content}</p>
                {selected.gratitude?.length > 0 && (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                      <Heart size={14} color="var(--pink)" />
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Grateful for</span>
                    </div>
                    {selected.gratitude.map((g, i) => g && <div key={i} style={{ fontSize: '0.82rem', padding: '4px 0', borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>• {g}</div>)}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {modal && createPortal(
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" style={{ maxWidth: 600 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Entry' : "Today's Entry"}</h2>
              <button className="btn-icon" onClick={() => setModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">How are you feeling?</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {MOODS.map(m => (
                    <button key={m.key} type="button" onClick={() => setForm(p => ({ ...p, mood: m.key }))}
                      style={{ flex: 1, padding: '10px 4px', border: `2px solid ${form.mood === m.key ? m.color : 'var(--border)'}`, borderRadius: 10, background: form.mood === m.key ? `${m.color}22` : 'var(--bg-hover)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, transition: 'all 0.15s' }}>
                      <span style={{ fontSize: 22 }}>{m.emoji}</span>
                      <span style={{ fontSize: '0.65rem', color: form.mood === m.key ? m.color : 'var(--text-muted)', fontWeight: 600 }}>{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Title (optional)</label>
                  <input className="input" name="title" placeholder="Entry title..." value={form.title} onChange={h} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input className="input" type="date" name="date" value={form.date} onChange={h} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">What's on your mind?</label>
                <textarea className="textarea" name="content" placeholder="Write freely..." value={form.content} onChange={h} required style={{ minHeight: 120 }} />
              </div>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Heart size={12} color="var(--pink)" /> Gratitude (3 things)</label>
                {form.gratitude.map((g, i) => (
                  <input key={i} className="input" style={{ marginBottom: i < 2 ? 6 : 0 }} placeholder={`I'm grateful for...`} value={g} onChange={e => { const arr = [...form.gratitude]; arr[i] = e.target.value; setForm(p => ({ ...p, gratitude: arr })); }} />
                ))}
              </div>
              <div className="form-group">
                <label className="form-label">Tags</label>
                <input className="input" name="tags" placeholder="work, personal, health..." value={form.tags} onChange={h} />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)} style={{ flex: 1 }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ flex: 2, justifyContent: 'center' }}>
                  {saving ? 'Saving...' : editing ? 'Update Entry' : 'Save Entry'}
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