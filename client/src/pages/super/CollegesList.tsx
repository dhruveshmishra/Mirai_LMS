import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Building2, Search, Plus, MoreVertical, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

export function CollegesList() {
  const [colleges, setColleges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchColleges();
  }, []);

  const fetchColleges = async () => {
    try {
      const { data } = await api.get('/super/tenants');
      setColleges(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    const name = prompt('Enter College Name:');
    if (!name) return;
    try {
      await api.post('/super/tenants', {
        name,
        domain: name.toLowerCase().replace(/\s+/g, '') + '.edu',
        type: 'UNIVERSITY',
        status: 'ACTIVE'
      });
      fetchColleges();
    } catch (err) {
      alert('Failed to create college');
    }
  };

  return (
    <div className="p-8 flex flex-col h-full">
      <div className="flex justify-between items-end mb-8 shrink-0">
        <div>
          <h1 className="font-headline-lg font-bold text-on-background mb-2 flex items-center gap-2">
            <Building2 className="text-tertiary" /> Institutions
          </h1>
          <p className="text-on-surface-variant font-body-md">Manage all registered colleges across the platform.</p>
        </div>
        <button 
          onClick={handleCreate}
          className="bg-tertiary text-on-tertiary px-4 py-2 rounded-lg font-label-caps flex items-center gap-2 hover:bg-tertiary/90 transition-colors shadow-sm"
        >
          <Plus size={16} /> New College
        </button>
      </div>

      <div className="bg-surface border border-outline-variant rounded-xl flex-1 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-outline-variant flex gap-4 bg-surface-container-low">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" size={18} />
            <input 
              type="text"
              placeholder="Search institutions..."
              className="w-full pl-9 pr-4 py-2 bg-surface border border-outline-variant rounded-lg text-sm focus:ring-1 focus:ring-tertiary focus:border-tertiary outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant">
              <tr>
                <th className="px-6 py-3 font-label-caps text-on-surface-variant">Name</th>
                <th className="px-6 py-3 font-label-caps text-on-surface-variant">Domain</th>
                <th className="px-6 py-3 font-label-caps text-on-surface-variant">Status</th>
                <th className="px-6 py-3 font-label-caps text-on-surface-variant text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {colleges.map((college) => (
                <tr key={college.id} className="hover:bg-surface-container-lowest transition-colors group">
                  <td className="px-6 py-4">
                    <div className="font-body-md font-semibold text-on-surface">{college.name}</div>
                    <div className="font-code-sm text-on-surface-variant mt-1">{college.id}</div>
                  </td>
                  <td className="px-6 py-4 font-body-md text-on-surface">{college.domain}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2 py-1 rounded font-label-caps text-[10px] ${
                      college.status === 'ACTIVE' ? 'bg-[green]/10 text-[green]' : 'bg-error-container text-on-error-container'
                    }`}>
                      {college.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link 
                      to={`/super/colleges/${college.id}`}
                      className="text-tertiary hover:underline font-body-sm mr-4 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      Manage
                    </Link>
                    <button className="text-on-surface-variant hover:text-on-surface transition-colors p-1 rounded hover:bg-surface-variant opacity-0 group-hover:opacity-100">
                      <MoreVertical size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {colleges.length === 0 && !loading && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-on-surface-variant">
                    No colleges found. Create one to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
