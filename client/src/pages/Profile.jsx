import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { User, Lock, Save, Shield, Bell } from 'lucide-react';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [passForm, setPassForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  const saveProfile = async e => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const r = await api.put('/auth/update-profile', { name: profileForm.name });
      updateUser({ name: r.data.user.name });
      toast.success('Profile updated!');
    } catch { toast.error('Error updating profile'); }
    setSavingProfile(false);
  };

  const savePassword = async e => {
    e.preventDefault();
    if (passForm.newPassword !== passForm.confirm) return toast.error('Passwords do not match');
    if (passForm.newPassword.length < 6) return toast.error('Password must be at least 6 characters');
    setSavingPass(true);
    try {
      await api.put('/auth/change-password', { currentPassword: passForm.currentPassword, newPassword: passForm.newPassword });
      toast.success('Password changed!');
      setPassForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) { toast.error(err.response?.data?.message || 'Error changing password'); }
    setSavingPass(false);
  };

  const pf = e => setProfileForm(p => ({ ...p, [e.target.name]: e.target.value }));
  const pw = e => setPassForm(p => ({ ...p, [e.target.name]: e.target.value }));

  return (
    <div className="fade-in" style={{ maxWidth: 700 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile</h1>
          <p className="page-subtitle">Manage your account settings</p>
        </div>
      </div>

      {/* Avatar / info */}
      <div className="card" style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 20 }}>
        <div style={{ width: 72, height: 72, background: 'var(--accent)', borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 800, color: 'white', flexShrink: 0, boxShadow: 'var(--glow)' }}>
          {initials}
        </div>
        <div>
          <h2 style={{ fontSize: '1.2rem', marginBottom: 4 }}>{user?.name}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{user?.email}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 4 }}>
            Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'recently'}
          </p>
        </div>
      </div>

      {/* Profile form */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div style={{ width: 36, height: 36, background: 'var(--accent-dim)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <User size={16} color="var(--accent)" />
          </div>
          <div>
            <h3 style={{ fontSize: '0.95rem' }}>Personal Information</h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Update your name and display preferences</p>
          </div>
        </div>
        <form onSubmit={saveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="input" name="name" value={profileForm.name} onChange={pf} required />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input className="input" name="email" value={profileForm.email} disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Email cannot be changed</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              <Save size={15} />{savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Password form */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div style={{ width: 36, height: 36, background: 'var(--yellow-dim)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Lock size={16} color="var(--yellow)" />
          </div>
          <div>
            <h3 style={{ fontSize: '0.95rem' }}>Change Password</h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Choose a strong password for your account</p>
          </div>
        </div>
        <form onSubmit={savePassword} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input className="input" type="password" name="currentPassword" placeholder="••••••••" value={passForm.currentPassword} onChange={pw} required />
          </div>
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input className="input" type="password" name="newPassword" placeholder="Min. 6 characters" value={passForm.newPassword} onChange={pw} required minLength={6} />
          </div>
          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input className="input" type="password" name="confirm" placeholder="••••••••" value={passForm.confirm} onChange={pw} required style={{ borderColor: passForm.confirm && passForm.confirm !== passForm.newPassword ? 'var(--red)' : undefined }} />
            {passForm.confirm && passForm.confirm !== passForm.newPassword && (
              <span className="form-error">Passwords don't match</span>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={savingPass}>
              <Shield size={15} />{savingPass ? 'Changing...' : 'Change Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
