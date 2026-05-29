import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LogOut, Bell, Terminal, User } from 'lucide-react';

export function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/auth/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="sticky top-0 z-50 flex justify-between items-center px-6 h-16 bg-surface/95 backdrop-blur-md border-b border-outline-variant">
        <div className="flex items-center gap-8">
          <Link to="/app" className="font-headline-sm text-headline-sm font-bold text-primary">
            AlgoNexus
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/app" className="font-body-md text-on-surface-variant hover:text-primary transition-colors">Dashboard</Link>
            <Link to="/app/practice" className="font-body-md text-on-surface-variant hover:text-primary transition-colors">Practice</Link>
            <Link to="/app/contests" className="font-body-md text-on-surface-variant hover:text-primary transition-colors">Contests</Link>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <button className="text-on-surface-variant hover:text-primary transition-colors p-2 rounded-full">
            <Bell size={20} />
          </button>
          <div className="flex items-center gap-3 ml-2 border-l border-outline-variant pl-4">
            <div className="flex flex-col items-end">
              <span className="font-body-sm font-semibold">{user?.name || 'Student'}</span>
              <span className="font-label-caps text-[10px] text-on-surface-variant">STUDENT</span>
            </div>
            <button onClick={handleLogout} className="text-error hover:text-error/80 transition-colors p-2" title="Logout">
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>
      
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>
    </div>
  );
}
