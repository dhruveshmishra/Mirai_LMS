import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Users, Building2, Globe, Activity } from 'lucide-react';

export function SuperDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalColleges: 0,
    activeContests: 0,
    systemHealth: '100%'
  });

  useEffect(() => {
    // This would fetch real stats in production
    // api.get('/super/stats').then(res => setStats(res.data));
    setStats({
      totalUsers: 14230,
      totalColleges: 45,
      activeContests: 12,
      systemHealth: '99.9%'
    });
  }, []);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="font-headline-lg font-bold text-on-background mb-2">Platform Overview</h1>
        <p className="text-on-surface-variant font-body-md">Global metrics and system status.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Total Institutions', value: stats.totalColleges, icon: Building2, color: 'text-primary', bg: 'bg-primary-container/20' },
          { label: 'Global Users', value: stats.totalUsers.toLocaleString(), icon: Users, color: 'text-secondary', bg: 'bg-secondary-container/20' },
          { label: 'Active Contests', value: stats.activeContests, icon: Globe, color: 'text-tertiary', bg: 'bg-tertiary-container/20' },
          { label: 'System Health', value: stats.systemHealth, icon: Activity, color: 'text-[green]', bg: 'bg-[green]/10' },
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

      <div className="bg-surface border border-outline-variant rounded-xl p-6 h-96 flex items-center justify-center">
        <p className="text-on-surface-variant">Platform Analytics Chart Placeholder</p>
      </div>
    </div>
  );
}
