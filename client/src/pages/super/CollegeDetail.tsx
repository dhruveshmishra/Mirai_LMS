import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/axios';
import { Building2, ArrowLeft, Shield } from 'lucide-react';

export function CollegeDetail() {
  const { id } = useParams();
  const [college, setCollege] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCollege();
  }, [id]);

  const fetchCollege = async () => {
    try {
      // In a real scenario, there'd be an endpoint to fetch a single tenant
      const { data } = await api.get('/super/tenants');
      const found = data.data.find((c: any) => c.id === id);
      setCollege(found);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const provisionAdmin = async () => {
    const email = prompt('Enter Admin Email:');
    const password = prompt('Enter Admin Initial Password:');
    if (!email || !password) return;
    try {
      // Mocking provision logic
      alert(`Admin provisioned for ${email}`);
    } catch (err) {
      alert('Failed to provision admin');
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!college) return <div className="p-8">College not found.</div>;

  return (
    <div className="p-8 flex flex-col h-full max-w-5xl mx-auto w-full">
      <Link to="/super/colleges" className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors mb-6 font-body-sm w-fit">
        <ArrowLeft size={16} /> Back to Institutions
      </Link>

      <div className="flex justify-between items-start mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-surface-variant rounded-xl border border-outline-variant">
              <Building2 className="text-tertiary" size={28} />
            </div>
            <div>
              <h1 className="font-headline-lg font-bold text-on-background">{college.name}</h1>
              <p className="font-code-sm text-on-surface-variant">{college.domain}</p>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="px-4 py-2 bg-surface border border-outline-variant rounded-lg font-body-sm hover:bg-surface-variant transition-colors">
            Suspend College
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface border border-outline-variant rounded-xl p-6">
          <h2 className="font-headline-sm font-bold text-on-surface mb-4 flex items-center gap-2">
            <Shield size={20} className="text-primary" /> Admins
          </h2>
          <div className="space-y-4">
            <div className="p-4 border border-outline-variant rounded-lg bg-surface-container-low flex justify-between items-center">
              <div>
                <p className="font-body-sm font-semibold">admin@{college.domain}</p>
                <p className="font-label-caps text-on-surface-variant">Primary Admin</p>
              </div>
              <button className="text-error font-body-sm hover:underline">Revoke</button>
            </div>
          </div>
          <button 
            onClick={provisionAdmin}
            className="w-full mt-4 py-2 border border-dashed border-outline hover:border-tertiary hover:text-tertiary hover:bg-tertiary/5 rounded-lg transition-colors font-body-sm"
          >
            + Provision New Admin
          </button>
        </div>
      </div>
    </div>
  );
}
