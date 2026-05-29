import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Users, BookOpen, Trophy, GraduationCap } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    activeStudents: 0,
    totalProblems: 0,
    upcomingContests: 0,
    activeClassrooms: 0
  });

  useEffect(() => {
    // Mocking stats for the college dashboard
    setStats({
      activeStudents: 450,
      totalProblems: 120,
      upcomingContests: 3,
      activeClassrooms: 15
    });
  }, []);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="font-headline-lg font-bold text-on-background mb-2">Institution Dashboard</h1>
        <p className="text-on-surface-variant font-body-md">Welcome back, {user?.name}. Here is what's happening today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Active Students', value: stats.activeStudents, icon: Users, color: 'text-primary', bg: 'bg-primary-container/20' },
          { label: 'Bank Problems', value: stats.totalProblems, icon: BookOpen, color: 'text-secondary', bg: 'bg-secondary-container/20' },
          { label: 'Upcoming Contests', value: stats.upcomingContests, icon: Trophy, color: 'text-tertiary', bg: 'bg-tertiary-container/20' },
          { label: 'Active Classrooms', value: stats.activeClassrooms, icon: GraduationCap, color: 'text-[green]', bg: 'bg-[green]/10' },
        ].map((stat, i) => (
          <div key={i} className="bg-surface border border-outline-variant p-6 rounded-xl flex items-center gap-4">
            <div className={`p-4 rounded-lg ${stat.bg}`}>
              <stat.icon size={24} className={stat.color} />
            </div>
            <div>
              <p className="text-on-surface-variant font-label-caps">{stat.label}</p>
              <h3 className="font-headline-md font-bold text-on-surface">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface border border-outline-variant rounded-xl p-6 h-96 flex flex-col">
          <h2 className="font-headline-sm font-bold text-on-surface mb-4">Student Activity Map</h2>
          <div className="flex-1 flex items-center justify-center border border-dashed border-outline-variant rounded-lg">
            <p className="text-on-surface-variant">Heatmap Placeholder</p>
          </div>
        </div>
        
        <div className="bg-surface border border-outline-variant rounded-xl p-6 h-96 flex flex-col">
          <h2 className="font-headline-sm font-bold text-on-surface mb-4">Recent Submissions</h2>
          <div className="flex-1 flex items-center justify-center border border-dashed border-outline-variant rounded-lg">
            <p className="text-on-surface-variant">Live Feed Placeholder</p>
          </div>
        </div>
      </div>
    </div>
  );
}
