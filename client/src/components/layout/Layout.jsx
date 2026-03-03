import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/habits': 'Habit Tracker',
  '/tasks': 'Tasks',
  '/notes': 'Notes',
  '/goals': 'Goals',
  '/finance': 'Finance',
  '/journal': 'Journal',
  '/profile': 'Profile',
};

export default function Layout() {
  const { pathname } = useLocation();
  const title = pageTitles[pathname] || 'LifeTrack';

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Topbar title={title} />
        <div className="page-wrapper">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
