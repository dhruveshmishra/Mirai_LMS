import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Trophy, Plus, Settings, Play, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';

export function ContestManager() {
  const [contests, setContests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchContests();
  }, []);

  const fetchContests = async () => {
    try {
      const { data } = await api.get('/admin/contests');
      setContests(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 flex flex-col h-full">
      <div className="flex justify-between items-end mb-8 shrink-0">
        <div>
          <h1 className="font-headline-lg font-bold text-on-background mb-2 flex items-center gap-2">
            <Trophy className="text-tertiary" /> Contests
          </h1>
          <p className="text-on-surface-variant font-body-md">Create and manage institutional coding competitions.</p>
        </div>
        <button 
          className="bg-primary text-on-primary px-4 py-2 rounded-lg font-label-caps flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus size={16} /> Create Contest
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {contests.map((contest) => (
          <div key={contest.id} className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col hover:border-outline transition-colors">
            <div className="flex justify-between items-start mb-4">
              <span className={`inline-flex items-center px-2 py-1 rounded font-label-caps text-[10px] ${
                contest.status === 'ACTIVE' ? 'bg-[green]/10 text-[green]' :
                contest.status === 'UPCOMING' ? 'bg-tertiary-container/30 text-tertiary' :
                'bg-surface-variant text-on-surface-variant'
              }`}>
                {contest.status}
              </span>
              <button className="text-on-surface-variant hover:text-on-surface">
                <Settings size={18} />
              </button>
            </div>
            
            <h3 className="font-headline-sm font-bold text-on-surface mb-2">{contest.title}</h3>
            <div className="flex items-center gap-2 text-on-surface-variant font-body-sm mb-6">
              <Calendar size={14} />
              {new Date(contest.startTime).toLocaleDateString()}
            </div>

            <div className="mt-auto pt-4 border-t border-outline-variant/50 flex gap-3">
              <Link 
                to={`/admin/contests/${contest.id}/monitor`}
                className="flex-1 text-center py-2 bg-surface-variant text-on-surface hover:bg-surface-container-high rounded-lg font-body-sm font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <Play size={16} className="text-tertiary" /> Live Monitor
              </Link>
            </div>
          </div>
        ))}
        {contests.length === 0 && !loading && (
          <div className="col-span-full py-12 text-center text-on-surface-variant border border-dashed border-outline-variant rounded-xl bg-surface">
            No contests scheduled. Create your first competition!
          </div>
        )}
      </div>
    </div>
  );
}
