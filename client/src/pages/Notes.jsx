import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { Plus, Search, Pin, Star, Archive, Trash2, X, Edit2, Tag, StickyNote } from 'lucide-react';

const COLORS = ['#1e293b','#1e1b3a','#0f2922','#1f1a0f','#1f0f1a','#0f1f2a'];
const COLOR_LABELS = ['Dark','Purple','Green','Amber','Pink','Blue'];

const defaultForm = { title: '', content: '', category: 'General', tags: '', color: '#1e293b', isPinned: false };

export default function Notes() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [activeNote, setActiveNote] = useState(null);
  const searchTimer = useRef(null);

  const fetchNotes = (q = '') => {
    const params = q ? `?search=${q}` : '';
    api.get(`/notes${params}`).then(r => { setNotes(r.data); setLoading(false); });
  };

  useEffect(() => { fetchNotes(); }, []);

  const handleSearch = (val) => {
    setSearch(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => fetchNotes(val), 400);
  };

  const openCreate = () => { setEditing(null); setForm(defaultForm); setModal(true); };
  const openEdit = (n, e) => { e?.stopPropagation(); setEditing(n.id); setForm({ title: n.title, content: n.content, category: n.category, tags: n.tags?.join(', ') || '', color: n.color, isPinned: n.isPinned }); setModal(true); };

  const handleSave = async e => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...form, tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [] };
    try {
      if (editing) {
        const r = await api.put(`/notes/${editing}`, payload);
        setNotes(prev => prev.map(n => n.id === editing ? r.data : n));
        toast.success('Note saved');
      } else {
        const r = await api.post('/notes', payload);
        setNotes(prev => [r.data, ...prev]);
        toast.success('Note created!');
      }
      setModal(false);
    } catch { toast.error('Error saving note'); }
    setSaving(false);
  };

  const togglePin = async (note, e) => {
    e.stopPropagation();
    try {
      const r = await api.put(`/notes/${note.id}`, { isPinned: !note.isPinned });
      setNotes(prev => prev.map(n => n.id === note.id ? r.data : n));
    } catch { toast.error('Error'); }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this note?')) return;
    try {
      await api.delete(`/notes/${id}`);
      setNotes(prev => prev.filter(n => n.id !== id));
      if (activeNote?.id === id) setActiveNote(null);
      toast.success('Note deleted');
    } catch { toast.error('Error deleting'); }
  };

  const h = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const pinned = notes.filter(n => n.isPinned);
  const unpinned = notes.filter(n => !n.isPinned);

  const NoteCard = ({ note }) => (
    <div onClick={() => setActiveNote(activeNote?.id === note.id ? null : note)}
      style={{ background: note.color, border: `1px solid ${activeNote?.id === note.id ? 'var(--accent)' : 'rgba(255,255,255,0.06)'}`, borderRadius: 12, padding: 16, cursor: 'pointer', transition: 'all 0.2s', position: 'relative' }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 600, flex: 1, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{note.title}</h3>
        <div style={{ display: 'flex', gap: 2, flexShrink: 0, marginLeft: 6 }}>
          <button className="btn-icon" style={{ padding: 4, color: note.isPinned ? 'var(--yellow)' : 'var(--text-muted)' }} onClick={e => togglePin(note, e)}><Pin size={13} /></button>
          <button className="btn-icon" style={{ padding: 4 }} onClick={e => openEdit(note, e)}><Edit2 size={13} /></button>
          <button className="btn-icon" style={{ padding: 4, color: 'var(--red)' }} onClick={e => handleDelete(note.id, e)}><Trash2 size={13} /></button>
        </div>
      </div>
      <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', marginBottom: 10 }}>
        {note.content || 'No content'}
      </p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{format(new Date(note.updatedAt), 'MMM d')}</span>
        <span style={{ fontSize: '0.68rem', background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: 100, color: 'var(--text-muted)' }}>{note.category}</span>
      </div>
      {note.tags?.length > 0 && (
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 8 }}>
          {note.tags.slice(0, 3).map(t => <span key={t} style={{ fontSize: '0.65rem', background: 'rgba(99,102,241,0.2)', color: 'var(--accent-light)', padding: '1px 6px', borderRadius: 100 }}>#{t}</span>)}
        </div>
      )}
    </div>
  );

  if (loading) return null;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notes</h1>
          <p className="page-subtitle">{notes.length} notes</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="input" style={{ paddingLeft: 32, width: 220 }} placeholder="Search notes..." value={search} onChange={e => handleSearch(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> New Note</button>
        </div>
      </div>

      {notes.length === 0 ? (
        <div className="empty-state">
          <StickyNote size={48} />
          <h3>No notes yet</h3>
          <p>Capture your thoughts, ideas, and more</p>
          <button className="btn btn-primary" onClick={openCreate} style={{ marginTop: 16 }}><Plus size={16} /> Create Note</button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 24 }}>
          <div style={{ flex: 1 }}>
            {pinned.length > 0 && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12, color: 'var(--yellow)', fontSize: '0.8rem', fontWeight: 600 }}>
                  <Pin size={13} /> PINNED
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12, marginBottom: 24 }}>
                  {pinned.map(n => <NoteCard key={n.id} note={n} />)}
                </div>
                {unpinned.length > 0 && <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 12 }}>OTHER NOTES</div>}
              </>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
              {unpinned.map(n => <NoteCard key={n.id} note={n} />)}
            </div>
          </div>

          {activeNote && (
            <div style={{ width: 340, flexShrink: 0 }}>
              <div className="card" style={{ position: 'sticky', top: 80, background: activeNote.color, border: '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <h2 style={{ fontSize: '1.1rem' }}>{activeNote.title}</h2>
                  <button className="btn-icon" onClick={() => setActiveNote(null)}><X size={16} /></button>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{activeNote.content || 'No content'}</p>
                {activeNote.tags?.length > 0 && (
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 14 }}>
                    {activeNote.tags.map(t => <span key={t} className="tag">#{t}</span>)}
                  </div>
                )}
                <div style={{ marginTop: 16, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Updated {format(new Date(activeNote.updatedAt), 'MMM d, yyyy h:mm a')}
                </div>
                <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center', marginTop: 16 }} onClick={e => openEdit(activeNote, e)}>
                  <Edit2 size={14} /> Edit Note
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {modal && createPortal(
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" style={{ maxWidth: 600 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Note' : 'New Note'}</h2>
              <button className="btn-icon" onClick={() => setModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="input" name="title" placeholder="Note title" value={form.title} onChange={h} required />
              </div>
              <div className="form-group">
                <label className="form-label">Content</label>
                <textarea className="textarea" name="content" placeholder="Write your note..." value={form.content} onChange={h} style={{ minHeight: 160 }} />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input className="input" name="category" placeholder="General, Work, Ideas..." value={form.category} onChange={h} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tags</label>
                  <input className="input" name="tags" placeholder="tag1, tag2, tag3" value={form.tags} onChange={h} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {COLORS.map((c, i) => (
                    <button key={c} type="button" onClick={() => setForm(p => ({ ...p, color: c }))}
                      style={{ width: 32, height: 32, background: c, border: `3px solid ${form.color === c ? 'white' : 'transparent'}`, borderRadius: 8, cursor: 'pointer', outline: form.color === c ? '2px solid var(--accent)' : 'none' }}
                      title={COLOR_LABELS[i]} />
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input type="checkbox" id="pin" checked={form.isPinned} onChange={e => setForm(p => ({ ...p, isPinned: e.target.checked }))} style={{ width: 16, height: 16, accentColor: 'var(--accent)' }} />
                <label htmlFor="pin" style={{ fontSize: '0.875rem', cursor: 'pointer' }}>Pin this note</label>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)} style={{ flex: 1 }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ flex: 2, justifyContent: 'center' }}>
                  {saving ? 'Saving...' : editing ? 'Save Note' : 'Create Note'}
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