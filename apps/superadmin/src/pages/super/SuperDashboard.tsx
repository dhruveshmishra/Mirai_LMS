import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Users, Building2, Globe, Activity, Code2, Trophy } from 'lucide-react';

export function SuperDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalColleges: 0,
    totalContests: 0,
    totalProblems: 0,
    totalSubmissions: 0,
    submissionsToday: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        // Use the correct /super/analytics and /super/metrics routes
        const [analyticsRes, metricsRes] = await Promise.allSettled([
          api.get('/super/analytics'),
          api.get('/super/metrics')
        ]);

        const analytics = analyticsRes.status === 'fulfilled' ? analyticsRes.value.data : {};
        const metrics = metricsRes.status === 'fulfilled' ? metricsRes.value.data : {};

        setStats({
          totalUsers: metrics.users || analytics.totalUsers || 0,
          totalColleges: metrics.colleges || analytics.totalColleges || 0,
          totalContests: metrics.contests || analytics.totalContests || 0,
          totalProblems: analytics.totalProblems || 0,
          totalSubmissions: metrics.submissions || 0,
          submissionsToday: metrics.submissionsToday || 0
        });
      } catch (err) {
        console.error('Failed to load super stats', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="font-headline-lg font-bold text-on-background mb-2">Platform Overview</h1>
        <p className="text-on-surface-variant font-body-md">Global metrics and system status — live from the database.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {[
          { label: 'Total Institutions', value: stats.totalColleges, icon: Building2, color: 'text-primary', bg: 'bg-primary-container/20' },
          { label: 'Global Users', value: stats.totalUsers.toLocaleString(), icon: Users, color: 'text-secondary', bg: 'bg-secondary-container/20' },
          { label: 'Total Contests', value: stats.totalContests, icon: Trophy, color: 'text-tertiary', bg: 'bg-tertiary-container/20' },
          { label: 'Total Problems', value: stats.totalProblems, icon: Code2, color: 'text-primary', bg: 'bg-primary-container/20' },
          { label: 'Total Submissions', value: stats.totalSubmissions.toLocaleString(), icon: Globe, color: 'text-secondary', bg: 'bg-secondary-container/20' },
          { label: 'Submissions Today', value: stats.submissionsToday.toLocaleString(), icon: Activity, color: 'text-[green]', bg: 'bg-[green]/10' },
        ].map((stat, i) => (
          <div key={i} className="bg-surface border border-outline-variant p-6 rounded-xl flex items-center gap-4">
            <div className={`p-4 rounded-lg ${stat.bg}`}>
              <stat.icon size={24} className={stat.color} />
            </div>
            <div>
              <p className="text-on-surface-variant font-label-caps">{stat.label}</p>
              <h3 className="font-headline-md font-bold text-on-surface">{loading ? '...' : stat.value}</h3>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
