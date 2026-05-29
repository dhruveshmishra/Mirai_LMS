import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/axios';
import { ArrowLeft, Save, Play, Upload } from 'lucide-react';

export function ProblemEditor() {
  const { id } = useParams();
  const [problem, setProblem] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id === 'new') {
      setProblem({
        title: '',
        description: '',
        difficulty: 'EASY',
        tags: [],
        testcases: []
      });
      setLoading(false);
    } else {
      fetchProblem();
    }
  }, [id]);

  const fetchProblem = async () => {
    try {
      const { data } = await api.get(`/admin/problems/${id}`);
      setProblem(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      if (id === 'new') {
        await api.post('/admin/problems', problem);
      } else {
        await api.patch(`/admin/problems/${id}`, problem);
      }
      alert('Problem saved successfully');
    } catch (err) {
      alert('Failed to save problem');
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      <header className="shrink-0 p-4 border-b border-outline-variant bg-surface flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/admin/problems" className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant rounded-full transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <input
            type="text"
            value={problem.title}
            onChange={(e) => setProblem({...problem, title: e.target.value})}
            placeholder="Problem Title"
            className="font-headline-sm font-bold text-on-surface bg-transparent border-none outline-none focus:ring-0 placeholder:text-outline"
          />
        </div>
        <div className="flex items-center gap-3">
          <button className="px-4 py-2 bg-surface border border-outline-variant rounded-lg font-label-caps flex items-center gap-2 hover:bg-surface-variant transition-colors">
            <Play size={16} /> Preview
          </button>
          <button 
            onClick={handleSave}
            className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-caps flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-sm"
          >
            <Save size={16} /> Save Changes
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left pane: Description Editor */}
        <div className="w-1/2 border-r border-outline-variant flex flex-col bg-surface">
          <div className="p-4 border-b border-outline-variant bg-surface-container-lowest flex justify-between items-center">
            <span className="font-label-caps text-on-surface-variant">Markdown Description</span>
            <select 
              value={problem.difficulty}
              onChange={(e) => setProblem({...problem, difficulty: e.target.value})}
              className="bg-surface border border-outline-variant rounded px-2 py-1 text-sm text-on-surface outline-none focus:border-primary"
            >
              <option value="EASY">EASY</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HARD">HARD</option>
            </select>
          </div>
          <textarea
            value={problem.description}
            onChange={(e) => setProblem({...problem, description: e.target.value})}
            placeholder="# Problem Description..."
            className="flex-1 p-4 bg-surface text-on-surface font-code-md border-none outline-none resize-none placeholder:text-outline"
          />
        </div>

        {/* Right pane: Testcases & Constraints */}
        <div className="w-1/2 flex flex-col bg-surface-container-lowest overflow-y-auto p-6">
          <h2 className="font-headline-sm font-bold text-on-surface mb-6">Testcase Manager</h2>
          
          <div className="border border-dashed border-outline-variant rounded-xl p-8 flex flex-col items-center justify-center text-center hover:bg-surface-variant/30 transition-colors cursor-pointer mb-8">
            <Upload size={32} className="text-on-surface-variant mb-4" />
            <h3 className="font-body-md font-semibold text-on-surface mb-1">Upload ZIP Archive</h3>
            <p className="font-body-sm text-on-surface-variant max-w-sm">
              Upload standard format testcases (in/, out/ directories) to automatically generate I/O pairs.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-label-caps text-on-surface-variant">Manual Testcases</h3>
              <button className="text-primary text-sm font-semibold hover:underline">+ Add Case</button>
            </div>
            
            {/* Example testcase row */}
            <div className="border border-outline-variant rounded-lg p-4 bg-surface">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-label-caps text-[10px] text-on-surface-variant mb-1">Standard Input</label>
                  <textarea className="w-full h-24 bg-surface-container-low border border-outline-variant rounded p-2 font-code-sm text-on-surface outline-none focus:border-primary resize-none" defaultValue="1\n2" />
                </div>
                <div>
                  <label className="block font-label-caps text-[10px] text-on-surface-variant mb-1">Expected Output</label>
                  <textarea className="w-full h-24 bg-surface-container-low border border-outline-variant rounded p-2 font-code-sm text-on-surface outline-none focus:border-primary resize-none" defaultValue="3" />
                </div>
              </div>
              <div className="mt-3 flex justify-end">
                <label className="flex items-center gap-2 font-body-sm text-on-surface-variant">
                  <input type="checkbox" className="rounded border-outline-variant text-primary focus:ring-primary bg-surface-container" />
                  Is Hidden Case
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
