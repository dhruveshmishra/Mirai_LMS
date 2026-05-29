import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/axios';
import { ArrowLeft, Clock, ShieldAlert, Play, Send } from 'lucide-react';

export function ContestArena() {
  const { id } = useParams();
  const [problem, setProblem] = useState<any>(null);
  const [code, setCode] = useState('// Write your code here\n');

  useEffect(() => {
    // Mocking problem fetch
    setProblem({
      title: 'Merge K Sorted Lists',
      description: 'You are given an array of k linked-lists lists, each linked-list is sorted in ascending order.\n\nMerge all the linked-lists into one sorted linked-list and return it.',
    });
  }, [id]);

  if (!problem) return <div className="p-8">Loading Arena...</div>;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-background">
      <header className="shrink-0 p-4 border-b border-outline-variant bg-surface flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Link to="/app/contests" className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant rounded-full transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="font-headline-sm font-bold text-on-surface">{problem.title}</h1>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-error font-code-md font-bold">
            <Clock size={18} /> 01:45:20
          </div>
          <div className="flex items-center gap-2 text-tertiary text-sm px-3 py-1 bg-tertiary-container/10 border border-tertiary/20 rounded-full">
            <ShieldAlert size={14} /> Proctoring Active
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-2 bg-surface border border-outline-variant rounded-lg font-label-caps flex items-center gap-2 hover:bg-surface-variant transition-colors">
              <Play size={16} /> Run Code
            </button>
            <button className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-caps flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-sm">
              <Send size={16} /> Submit
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left pane: Problem Description */}
        <div className="w-1/3 border-r border-outline-variant flex flex-col bg-surface overflow-y-auto p-6">
          <div className="prose prose-invert max-w-none">
            <h2 className="text-xl font-bold mb-4">{problem.title}</h2>
            <p className="whitespace-pre-wrap text-on-surface-variant leading-relaxed">
              {problem.description}
            </p>
          </div>
        </div>

        {/* Right pane: Monaco Editor Mock */}
        <div className="w-2/3 flex flex-col bg-[#1e1e1e]">
          <div className="p-2 border-b border-[#333] flex gap-2">
            <select className="bg-[#2d2d2d] text-white border-none text-sm px-3 py-1 rounded outline-none">
              <option>C++ (GCC 9.2.0)</option>
              <option>Python (3.8.1)</option>
              <option>Java (OpenJDK 13)</option>
            </select>
          </div>
          <textarea 
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="flex-1 w-full bg-[#1e1e1e] text-[#d4d4d4] font-code-md p-4 outline-none resize-none"
            spellCheck={false}
          />
        </div>
      </div>
    </div>
  );
}
