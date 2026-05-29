import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Activity, Users, AlertTriangle } from 'lucide-react';

export function LiveMonitor() {
  const { id } = useParams();
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    // In a real app, this would connect to a WebSocket to stream proctoring/submission events
    setLogs([
      { id: 1, time: '10:42:01', type: 'SUBMISSION', user: 'alice@stanford.edu', message: 'Passed all testcases for "Merge K Lists"' },
      { id: 2, time: '10:45:12', type: 'PROCTOR', user: 'bob@stanford.edu', message: 'Warning: Tab switch detected' },
      { id: 3, time: '10:46:05', type: 'SUBMISSION', user: 'charlie@stanford.edu', message: 'Failed hidden testcase on "Two Sum"' },
    ]);
  }, [id]);

  return (
    <div className="flex flex-col h-full bg-background">
      <header className="shrink-0 p-6 border-b border-outline-variant bg-surface flex justify-between items-center">
        <div>
          <Link to="/admin/contests" className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors mb-2 font-body-sm w-fit">
            <ArrowLeft size={16} /> Back to Contests
          </Link>
          <h1 className="font-headline-md font-bold text-on-background flex items-center gap-3">
            <Activity className="text-tertiary" /> Live Monitor: Contest #{id}
          </h1>
        </div>
        <div className="flex gap-4">
          <div className="bg-surface-variant px-4 py-2 rounded-lg flex flex-col items-center">
            <span className="font-label-caps text-on-surface-variant">Active Coders</span>
            <span className="font-headline-sm font-bold text-on-surface flex items-center gap-2"><Users size={16} /> 124</span>
          </div>
        </div>
      </header>

      <div className="flex-1 p-6 overflow-hidden flex flex-col">
        <h2 className="font-headline-sm font-bold text-on-surface mb-4">Event Stream</h2>
        <div className="flex-1 bg-[#0b1c30] rounded-xl border border-outline-variant/30 overflow-y-auto p-4 font-code-sm">
          {logs.map((log) => (
            <div key={log.id} className="mb-2 pb-2 border-b border-outline-variant/10 flex items-start gap-4 hover:bg-white/5 p-2 rounded transition-colors">
              <span className="text-outline shrink-0">[{log.time}]</span>
              <span className={`shrink-0 font-bold ${log.type === 'PROCTOR' ? 'text-error' : 'text-[green]'}`}>
                {log.type === 'PROCTOR' ? <AlertTriangle size={14} className="inline mr-1" /> : null}
                {log.type}
              </span>
              <span className="text-secondary-fixed-dim shrink-0">{log.user}</span>
              <span className="text-on-primary-container">{log.message}</span>
            </div>
          ))}
          <div className="text-outline animate-pulse mt-4">Waiting for new events...</div>
        </div>
      </div>
    </div>
  );
}
