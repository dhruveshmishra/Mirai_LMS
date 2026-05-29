import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { History, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';

export function MySubmissions() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Mock fetch submissions
    setSubmissions([
      { id: 'sub_1', problemTitle: 'Merge K Sorted Lists', status: 'ACCEPTED', language: 'C++', time: '42ms', memory: '12MB', submittedAt: new Date().toISOString() },
      { id: 'sub_2', problemTitle: 'Two Sum', status: 'WRONG_ANSWER', language: 'Python', time: '-', memory: '-', submittedAt: new Date(Date.now() - 86400000).toISOString() },
    ]);
    setLoading(false);
  }, []);

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
      <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
        <header className="flex justify-between items-end shrink-0">
          <div>
            <h1 className="font-headline-lg font-bold text-on-background mb-2 flex items-center gap-2">
              <History className="text-secondary" /> My Submissions
            </h1>
            <p className="text-on-surface-variant font-body-md">Review your past solutions and their execution results.</p>
          </div>
        </header>

        <div className="bg-surface border border-outline-variant rounded-xl flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-auto">
            <table className="w-full text-left whitespace-nowrap">
              <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Time Submitted</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Problem</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Status</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Runtime / Memory</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Language</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {submissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-surface-container-lowest transition-colors group">
                    <td className="px-6 py-4 font-body-sm text-on-surface-variant">
                      {new Date(sub.submittedAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 font-body-md font-semibold text-on-surface">
                      {sub.problemTitle}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`font-code-sm font-bold ${
                        sub.status === 'ACCEPTED' ? 'text-[green]' : 'text-error'
                      }`}>
                        {sub.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-code-sm text-on-surface-variant">
                      {sub.time} / {sub.memory}
                    </td>
                    <td className="px-6 py-4 font-label-caps text-on-surface-variant">
                      {sub.language}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link 
                        to={`/app/submissions/${sub.id}`}
                        className="inline-flex items-center gap-1 text-on-surface-variant hover:text-primary transition-colors font-body-sm"
                      >
                        <Eye size={16} /> View
                      </Link>
                    </td>
                  </tr>
                ))}
                {submissions.length === 0 && !loading && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-on-surface-variant">
                      No submissions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
