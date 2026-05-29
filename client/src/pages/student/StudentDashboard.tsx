import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Flame, Lightbulb, Rocket, TrendingUp, ArrowRight, Code2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export function StudentDashboard() {
  const { user } = useAuth();
  const [joinCode, setJoinCode] = useState('');

  const handleJoinClassroom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode) return;
    alert(`Joined classroom: ${joinCode}`);
    setJoinCode('');
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
      <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
        <header className="flex justify-between items-start">
          <div className="flex flex-col">
            <h1 className="font-headline-lg font-bold text-on-background">Good morning, {user?.name || 'Student'}</h1>
            <p className="font-body-md text-on-surface-variant">Ready to conquer today's challenges?</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 bg-tertiary-container/20 border border-tertiary-container/30 px-3 py-1.5 rounded-full">
              <Flame className="text-tertiary" size={18} />
              <span className="font-label-caps text-tertiary font-bold">12 DAYS</span>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Rating Card */}
            <div className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col relative overflow-hidden group">
              <div className="flex justify-between items-start mb-6 z-10">
                <div className="font-label-caps text-on-surface-variant tracking-wider">CURRENT RATING</div>
                <div className="bg-primary-container/20 text-primary border border-primary-container/30 px-2 py-0.5 rounded font-label-caps text-[10px]">EXPERT</div>
              </div>
              <div className="z-10">
                <div className="font-headline-lg font-bold text-on-surface text-5xl mb-1">1650</div>
                <div className="font-body-sm text-on-surface-variant flex items-center gap-1">
                  Global Rank: <span className="text-on-surface font-semibold">#12,401</span>
                  <TrendingUp className="text-[green] ml-2" size={14} />
                  <span className="text-[green]">+42 this week</span>
                </div>
              </div>
            </div>

            {/* Upcoming Contest */}
            <div className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col relative overflow-hidden">
              <div className="font-label-caps text-on-surface-variant tracking-wider mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Rocket size={16} /> NEXT CONTEST
                </div>
              </div>
              <div className="flex-1 flex flex-col justify-center items-center text-center py-4">
                <h3 className="font-headline-sm font-bold text-on-surface mb-1">Weekly Challenge #45</h3>
                <div className="font-code-md text-on-surface text-2xl font-bold tracking-widest bg-surface-container-low border border-outline-variant px-4 py-2 rounded-lg mt-2">
                  02:14:10
                </div>
              </div>
              <Link to="/app/contests" className="w-full py-2 bg-primary text-on-primary hover:bg-primary/90 rounded-lg font-body-sm transition-colors font-bold mt-auto text-center">
                View Contests
              </Link>
            </div>
          </div>

          <div className="md:col-span-4 flex flex-col gap-6">
            {/* Join Classroom */}
            <div className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col">
              <h2 className="font-headline-sm font-bold text-on-surface mb-2">Join Classroom</h2>
              <p className="text-on-surface-variant font-body-sm mb-4">Enter your code to access private problem sets.</p>
              <form onSubmit={handleJoinClassroom} className="flex gap-2">
                <input 
                  type="text" 
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="CODE"
                  className="flex-1 bg-surface-container-low border border-outline-variant rounded-lg px-3 font-code-sm outline-none focus:border-primary uppercase"
                />
                <button type="submit" className="bg-surface-variant hover:bg-surface-container-high text-on-surface px-4 py-2 rounded-lg font-body-sm font-bold transition-colors">
                  Join
                </button>
              </form>
            </div>

            {/* Quick Links */}
            <div className="bg-surface border border-outline-variant rounded-xl p-6 flex-1 flex flex-col justify-center gap-3">
              <Link to="/app/practice" className="flex items-center justify-between p-3 rounded-lg hover:bg-surface-variant transition-colors border border-outline-variant">
                <div className="flex items-center gap-3">
                  <Code2 className="text-primary" size={20} />
                  <span className="font-body-md font-semibold">Practice Archive</span>
                </div>
                <ArrowRight size={16} className="text-on-surface-variant" />
              </Link>
              <Link to="/app/submissions" className="flex items-center justify-between p-3 rounded-lg hover:bg-surface-variant transition-colors border border-outline-variant">
                <div className="flex items-center gap-3">
                  <Lightbulb className="text-secondary" size={20} />
                  <span className="font-body-md font-semibold">My Submissions</span>
                </div>
                <ArrowRight size={16} className="text-on-surface-variant" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
