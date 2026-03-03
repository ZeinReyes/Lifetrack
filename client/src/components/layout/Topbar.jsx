import { format } from 'date-fns';
import { Bell, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './Topbar.css';

export default function Topbar({ title }) {
  const { user } = useAuth();
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h1 className="topbar-title">{title}</h1>
        <span className="topbar-date">{format(now, 'EEEE, MMMM d')}</span>
      </div>
      <div className="topbar-right">
        <div className="topbar-greeting">
          {greeting}, <strong>{user?.name?.split(' ')[0]}</strong> 👋
        </div>
      </div>
    </header>
  );
}
