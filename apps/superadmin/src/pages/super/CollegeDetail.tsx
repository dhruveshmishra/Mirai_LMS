import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/axios';
import { Building2, ArrowLeft, Shield, Sparkles, UserCheck } from 'lucide-react';

export function CollegeDetail() {
  const { id } = useParams();
  const [college, setCollege] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [admins, setAdmins] = useState<any[]>([]);

  useEffect(() => {
    fetchCollege();
  }, [id]);

  const fetchCollege = async () => {
    try {
      const { data } = await api.get('/super/colleges');
      const found = data.find((c: any) => c.id === id);
      setCollege(found);
      
      // Let's seed mock admins list based on the college slug for rendering
      if (found) {
        setAdmins([
          { id: 'admin-1', name: 'Primary Administrator', email: `admin@${found.slug.toLowerCase()}.edu`, role: 'ADMIN' }
        ]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const provisionAdmin = async () => {
    const name = prompt('Enter Admin Full Name:');
    if (!name) return;
    const email = prompt('Enter Admin Email:');
    if (!email) return;
    const password = prompt('Enter Admin Password (min 6 chars):');
    if (!password) return;

    try {
      const { data } = await api.post(`/super/colleges/${id}/admins`, {
        name,
        email,
        password
      });
      alert(`Admin successfully provisioned in DB: ${data.name} (${data.email})`);
      setAdmins(prev => [...prev, { id: data.id, name: data.name, email: data.email, role: 'ADMIN' }]);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to provision administrative credentials. Please verify details.');
    }
  };

  const handleSuspend = async () => {
    const nextStatus = college.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const { data } = await api.patch(`/super/colleges/${id}`, {
        status: nextStatus
      });
      setCollege(data);
      alert(`Institution status updated successfully to ${nextStatus}!`);
    } catch (err) {
      alert('Failed to update college status');
    }
  };

  if (loading) return <div className="p-8 bg-[#0a0f1d] text-white min-h-screen flex items-center justify-center">Loading...</div>;
  if (!college) return <div className="p-8 bg-[#0a0f1d] text-white min-h-screen">College not found.</div>;

  return (
    <div className="p-8 flex flex-col h-full bg-[#0a0f1d] text-white min-h-screen w-full grid-bg">
      <Link to="/super/colleges" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-6 font-body-sm w-fit">
        <ArrowLeft size={16} /> Back to Institutions
      </Link>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 bg-gradient-to-r from-primary/10 to-transparent p-6 rounded-2xl border border-primary/20 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <Building2 className="text-primary-container" size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2 text-white">
              {college.name} <Sparkles size={18} className="text-yellow-500" />
            </h1>
            <p className="font-mono text-xs text-gray-400 mt-1">Tenant ID: {college.id} • Slug: {college.slug}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleSuspend}
            className={`px-5 py-2.5 rounded-xl font-bold transition-all shadow-md ${
              college.status === 'ACTIVE' 
                ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20' 
                : 'bg-green-500/10 hover:bg-green-500/20 text-green-400 border border-green-500/20'
            }`}
          >
            {college.status === 'ACTIVE' ? 'Suspend College' : 'Activate College'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#111827]/80 backdrop-blur-md border border-[#2d3748] rounded-2xl p-6">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Shield size={20} className="text-primary-container" /> Institutional Administrators
          </h2>
          <div className="space-y-4">
            {admins.map((adm) => (
              <div key={adm.id} className="p-4 border border-[#2d3748] rounded-xl bg-[#1f2937]/30 flex justify-between items-center text-xs">
                <div>
                  <p className="font-bold text-white text-sm flex items-center gap-1.5">
                    <UserCheck size={14} className="text-primary-container" /> {adm.name}
                  </p>
                  <p className="text-gray-400 font-mono mt-1">{adm.email}</p>
                </div>
                <span className="font-bold text-[10px] bg-primary/10 text-primary-container border border-primary/20 px-2 py-0.5 rounded">
                  {adm.role}
                </span>
              </div>
            ))}
          </div>
          <button 
            onClick={provisionAdmin}
            className="w-full mt-6 py-3 border border-dashed border-[#475569] hover:border-primary-container hover:text-primary-container hover:bg-primary/5 rounded-xl transition-all font-bold text-sm"
          >
            + Provision New Admin
          </button>
        </div>
      </div>
    </div>
  );
}

