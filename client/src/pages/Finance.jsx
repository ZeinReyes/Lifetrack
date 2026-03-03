import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { Plus, X, Edit2, Trash2, TrendingUp, TrendingDown, DollarSign, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const EXPENSE_CATEGORIES = ['Food & Dining','Transportation','Shopping','Entertainment','Health','Bills & Utilities','Education','Travel','Personal Care','Other'];
const INCOME_CATEGORIES = ['Salary','Freelance','Investment','Business','Gift','Refund','Other'];
const PIE_COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#3b82f6','#a855f7','#ec4899','#f97316','#14b8a6','#8b5cf6'];

const defaultForm = { type: 'expense', amount: '', category: 'Food & Dining', description: '', date: format(new Date(), 'yyyy-MM-dd'), paymentMethod: 'card' };

export default function Finance() {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expenses: 0, balance: 0, byCategory: [] });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('all');

  const fetchAll = async () => {
    const [txRes, sumRes] = await Promise.all([api.get('/finance/transactions?limit=50'), api.get('/finance/summary')]);
    setTransactions(txRes.data);
    setSummary(sumRes.data);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const openCreate = (type = 'expense') => { setEditing(null); setForm({ ...defaultForm, type }); setModal(true); };
  const openEdit = t => { setEditing(t.id); setForm({ type: t.type, amount: t.amount, category: t.category, description: t.description || '', date: format(new Date(t.date), 'yyyy-MM-dd'), paymentMethod: t.paymentMethod || 'card' }); setModal(true); };

  const handleSave = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const r = await api.put(`/finance/transactions/${editing}`, form);
        setTransactions(prev => prev.map(t => t.id === editing ? r.data : t));
        toast.success('Transaction updated');
      } else {
        const r = await api.post('/finance/transactions', form);
        setTransactions(prev => [r.data, ...prev]);
        toast.success('Transaction added!');
      }
      await api.get('/finance/summary').then(r => setSummary(r.data));
      setModal(false);
    } catch { toast.error('Error saving'); }
    setSaving(false);
  };

  const handleDelete = async id => {
    if (!window.confirm('Delete this transaction?')) return;
    try {
      await api.delete(`/finance/transactions/${id}`);
      setTransactions(prev => prev.filter(t => t.id !== id));
      await api.get('/finance/summary').then(r => setSummary(r.data));
      toast.success('Deleted');
    } catch { toast.error('Error deleting'); }
  };

  const filtered = tab === 'all' ? transactions : transactions.filter(t => t.type === tab);
  const h = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const pieData = summary.byCategory.slice(0, 8).map(c => ({ name: c._id, value: c.total }));

  if (loading) return null;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Finance</h1>
          <p className="page-subtitle">Track income, expenses & budgets</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => openCreate('income')}><ArrowUpRight size={16} color="var(--green)" /> Income</button>
          <button className="btn btn-primary" onClick={() => openCreate('expense')}><ArrowDownRight size={16} /> Expense</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Monthly Income', value: summary.income, color: 'var(--green)', icon: TrendingUp, bg: 'var(--green-dim)' },
          { label: 'Monthly Expenses', value: summary.expenses, color: 'var(--red)', icon: TrendingDown, bg: 'var(--red-dim)' },
          { label: 'Net Balance', value: summary.balance, color: summary.balance >= 0 ? 'var(--green)' : 'var(--red)', icon: DollarSign, bg: summary.balance >= 0 ? 'var(--green-dim)' : 'var(--red-dim)' },
        ].map(({ label, value, color, icon: Icon, bg }) => (
          <div key={label} className="stat-card" style={{ '--card-accent': color }}>
            <div className="stat-icon" style={{ background: bg, color }}><Icon size={18} /></div>
            <div className="stat-value" style={{ color }}>{value < 0 ? '-' : ''}${Math.abs(value).toFixed(2)}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      {pieData.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
          <div className="card">
            <h3 style={{ fontSize: '0.9rem', marginBottom: 16 }}>Spending by Category</h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75}>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={v => `$${v.toFixed(2)}`} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Legend formatter={(v) => <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="card">
            <h3 style={{ fontSize: '0.9rem', marginBottom: 16 }}>Top Expense Categories</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={pieData.slice(0, 6)} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} tickFormatter={v => `$${v}`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} width={90} />
                <Tooltip formatter={v => `$${v.toFixed(2)}`} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" fill="var(--accent)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h3 style={{ fontSize: '0.95rem' }}>Transactions</h3>
          <div style={{ display: 'flex', gap: 4 }}>
            {['all','income','expense'].map(t => (
              <button key={t} onClick={() => setTab(t)}
                style={{ padding: '5px 14px', fontSize: '0.8rem', border: 'none', borderRadius: 6, cursor: 'pointer', background: tab === t ? 'var(--accent)' : 'var(--bg-hover)', color: tab === t ? 'white' : 'var(--text-secondary)', fontWeight: tab === t ? 600 : 400 }}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No transactions yet</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {filtered.map(tx => (
              <div key={tx.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 8, background: 'var(--bg-hover)', transition: 'background 0.15s' }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: tx.type === 'income' ? 'var(--green-dim)' : 'var(--red-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {tx.type === 'income' ? <ArrowUpRight size={16} color="var(--green)" /> : <ArrowDownRight size={16} color="var(--red)" />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 500 }}>{tx.description || tx.category}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{tx.category} · {format(new Date(tx.date), 'MMM d, yyyy')}</div>
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', color: tx.type === 'income' ? 'var(--green)' : 'var(--red)', flexShrink: 0 }}>
                  {tx.type === 'income' ? '+' : '-'}${parseFloat(tx.amount).toFixed(2)}
                </div>
                <div style={{ display: 'flex', gap: 2 }}>
                  <button className="btn-icon" style={{ padding: 4 }} onClick={() => openEdit(tx)}><Edit2 size={13} /></button>
                  <button className="btn-icon" style={{ padding: 4, color: 'var(--red)' }} onClick={() => handleDelete(tx.id)}><Trash2 size={13} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modal && createPortal(
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Transaction' : `Add ${form.type}`}</h2>
              <button className="btn-icon" onClick={() => setModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', gap: 4 }}>
                {['expense','income'].map(t => (
                  <button key={t} type="button" onClick={() => setForm(p => ({ ...p, type: t, category: t === 'expense' ? 'Food & Dining' : 'Salary' }))}
                    style={{ flex: 1, padding: '10px', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600, background: form.type === t ? (t === 'income' ? 'var(--green)' : 'var(--red)') : 'var(--bg-hover)', color: form.type === t ? 'white' : 'var(--text-secondary)' }}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>
              <div className="form-group">
                <label className="form-label">Amount ($)</label>
                <input className="input" type="number" name="amount" step="0.01" min="0" placeholder="0.00" value={form.amount} onChange={h} required />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="select" name="category" value={form.category} onChange={h}>
                    {(form.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input className="input" type="date" name="date" value={form.date} onChange={h} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="input" name="description" placeholder="What was this for?" value={form.description} onChange={h} />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <select className="select" name="paymentMethod" value={form.paymentMethod} onChange={h}>
                  {['cash','card','bank transfer','digital wallet','check','other'].map(m => <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)} style={{ flex: 1 }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ flex: 2, justifyContent: 'center' }}>
                  {saving ? 'Saving...' : editing ? 'Update' : 'Add Transaction'}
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