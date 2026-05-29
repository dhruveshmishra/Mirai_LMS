import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';

export function SubmissionDetail() {
  const { id } = useParams();
  const [submission, setSubmission] = useState<any>(null);

  useEffect(() => {
    // Mock fetch submission
    setSubmission({
      id,
      problemTitle: 'Merge K Sorted Lists',
      status: 'ACCEPTED',
      language: 'C++',
      time: '42ms',
      memory: '12MB',
      submittedAt: new Date().toISOString(),
      code: 'class Solution {\npublic:\n    ListNode* mergeKLists(vector<ListNode*>& lists) {\n        // ...\n    }\n};',
      testcasesPassed: 132,
      totalTestcases: 132
    });
  }, [id]);

  if (!submission) return <div className="p-8">Loading...</div>;

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
      <div className="p-8 max-w-5xl mx-auto w-full flex flex-col gap-6">
        <header className="flex flex-col gap-4 shrink-0">
          <Link to="/app/submissions" className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-body-sm w-fit">
            <ArrowLeft size={16} /> Back to Submissions
          </Link>
          <div className="flex justify-between items-start">
            <div>
              <h1 className="font-headline-lg font-bold text-on-background mb-2">
                {submission.problemTitle}
              </h1>
              <p className="text-on-surface-variant font-body-md">Submission ID: {submission.id}</p>
            </div>
            <div className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold ${
              submission.status === 'ACCEPTED' ? 'bg-[green]/10 text-[green]' : 'bg-error-container text-on-error-container'
            }`}>
              {submission.status === 'ACCEPTED' ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
              {submission.status.replace('_', ' ')}
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
            <div>
              <p className="font-label-caps text-on-surface-variant">Language</p>
              <p className="font-body-md font-semibold text-on-surface">{submission.language}</p>
            </div>
            <div>
              <p className="font-label-caps text-on-surface-variant">Runtime</p>
              <p className="font-code-md text-on-surface">{submission.time}</p>
            </div>
            <div>
              <p className="font-label-caps text-on-surface-variant">Memory</p>
              <p className="font-code-md text-on-surface">{submission.memory}</p>
            </div>
            <div>
              <p className="font-label-caps text-on-surface-variant">Testcases</p>
              <p className="font-body-md font-semibold text-on-surface">{submission.testcasesPassed} / {submission.totalTestcases}</p>
            </div>
          </div>

          <div className="md:col-span-2 bg-[#1e1e1e] border border-outline-variant/30 rounded-xl overflow-hidden flex flex-col">
            <div className="bg-[#2d2d2d] px-4 py-2 font-label-caps text-outline border-b border-[#333]">
              Submitted Code
            </div>
            <textarea 
              readOnly
              value={submission.code}
              className="flex-1 w-full bg-transparent text-[#d4d4d4] font-code-md p-4 outline-none resize-none"
              spellCheck={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
