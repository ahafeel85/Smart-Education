import { useEffect, useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { examService } from '../services/examService';

export default function EvaluationResults() {
  const {
    darkMode,
    role,
    user,
    isAuthenticated,
    navigate,
    setActiveOverlay,
    showToast,
    lastEvaluation,
    setLastEvaluation,
  } = useApp();

  const [reviewMarks, setReviewMarks] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [resultsLoading, setResultsLoading] = useState(true);
  const [resultsError, setResultsError] = useState('');

  useEffect(() => {
    if (!lastEvaluation && isAuthenticated) {
      examService
        .listResults()
        .then((rows) => {
          if (Array.isArray(rows) && rows.length > 0) {
            setLastEvaluation(rows[0]);
          }
        })
        .catch((err) => setResultsError(err?.message || 'Could not load your evaluation results.'))
        .finally(() => setResultsLoading(false));
    }
  }, [isAuthenticated, lastEvaluation, setLastEvaluation]);

  const ev = lastEvaluation || null;
  // A fresh evaluate call wraps the scored fields in `result`; rows loaded from
  // Supabase are flat. Normalize both shapes before rendering.
  const evalObj = ev?.result || ev?.evaluation || ev;
  const evaluationId = ev?.evaluation_id || ev?.id || evalObj?.id;
  const totalMarks = evalObj?.final_total_marks ?? evalObj?.total_marks ?? evalObj?.ai_total_marks ?? null;
  const maxMarks = evalObj?.maximum_marks ?? null;
  const pct = Math.round(evalObj?.percentage ?? (maxMarks ? (totalMarks / maxMarks) * 100 : 0));
  const grade = evalObj?.grade || '—';
  const reviewStatus = evalObj?.review_status || evalObj?.evaluation_status || ev?.evaluation_status || (evalObj?.requires_teacher_review ? 'pending_review' : 'completed');

  const rubricBars =
    Array.isArray(evalObj?.marking_breakdown) && evalObj.marking_breakdown.length > 0
      ? evalObj.marking_breakdown.map((b, idx) => ({
          label: b.criterion || `Criterion ${idx + 1}`,
          pct: b.max_marks ? Math.round((Number(b.awarded_marks) / Number(b.max_marks)) * 100) : 0,
          color: idx === 0 ? 'bg-[#7979f4]' : idx === 1 ? 'bg-[#10b981]' : 'bg-[#eaa74a]',
        }))
      : [];

  const feedbackInsights = [
    {
      title: '✓  Correct Concepts',
      body:
        evalObj?.correct_points?.join(' · ') ||
        'No correct-point details were recorded for this evaluation.',
      light: 'bg-[#e8f8ef] text-[#087653] border-[#e3e8f0]',
      dark: 'bg-[#132f28] text-[#6ee7b7] border-[#1f4d41]',
    },
    {
      title: '!  Missing Concepts',
      body:
        evalObj?.missing_points?.join(' · ') ||
        'No missing-point details were recorded for this evaluation.',
      light: 'bg-[#fff5db] text-[#8a590b] border-[#e3e8f0]',
      dark: 'bg-[#332714] text-[#fcd34d] border-[#523d1d]',
    },
    {
      title: '×  Incorrect Information',
      body:
        evalObj?.incorrect_points?.length
          ? evalObj.incorrect_points.join(' · ')
          : 'No incorrect-point details were recorded for this evaluation.',
      light: 'bg-[#fff0f0] text-[#a3373a] border-[#e3e8f0]',
      dark: 'bg-[#361922] text-[#fca5a5] border-[#572634]',
    },
    {
      title: '↗  Improvement Suggestions',
      body:
        evalObj?.improvement_suggestions?.join(' · ') ||
        evalObj?.feedback || evalObj?.final_feedback || evalObj?.ai_feedback ||
        'No improvement suggestions were recorded for this evaluation.',
      light: 'bg-[#eaf3ff] text-[#29548f] border-[#e3e8f0]',
      dark: 'bg-[#172844] text-[#93c5fd] border-[#243d66]',
    },
  ];

  if (!ev) {
    return (
      <WorkspaceLayout workspace={role === 'admin' ? 'teacher' : role} breadcrumb="Assessment Studio   /   Evaluation Results">
        <div className="mx-auto flex min-h-[360px] max-w-[620px] flex-col items-center justify-center gap-4 text-center">
          <h1 className={`font-display text-[30px] font-extrabold ${darkMode ? 'text-white' : 'text-[#172033]'}`}>
            {resultsLoading ? 'Loading your results…' : 'No evaluation results yet'}
          </h1>
          <p className={`text-[14px] ${darkMode ? 'text-[#9aa0c4]' : 'text-[#64748b]'}`}>
            {resultsError || 'Evaluations submitted by your account will appear here after processing.'}
          </p>
          <button type="button" onClick={() => navigate('evaluator', role)} className="rounded-[9px] bg-[#5b5fef] px-4 py-3 text-[13px] font-semibold text-white">
            Open exam evaluator
          </button>
        </div>
      </WorkspaceLayout>
    );
  }

  const handleTeacherApprove = async (statusValue) => {
    const evalId = evaluationId;
    if (!evalId) {
      showToast('Sign in and run a live evaluation to submit teacher review.');
      return;
    }
    setReviewing(true);
    try {
      const updated = await examService.reviewResult(evalId, {
        final_total_marks: reviewMarks !== '' ? Number(reviewMarks) : Number(totalMarks),
        final_feedback: reviewFeedback.trim() || evalObj?.feedback || evalObj?.final_feedback || evalObj?.ai_feedback || 'Reviewed and finalized.',
        evaluation_status: statusValue,
      });
      setLastEvaluation(updated);
      showToast(`Evaluation ${statusValue === 'approved' ? 'approved' : 'updated'} by teacher.`);
    } catch (err) {
      showToast(err?.message || 'Teacher review failed.');
    } finally {
      setReviewing(false);
    }
  };

  const handleDownloadReport = () => {
    const blob = new Blob([JSON.stringify(ev, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `edumind-evaluation-${evaluationId || 'report'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded Evaluation Report');
  };

  const cardClass = darkMode
    ? 'bg-[#171835] border-[#272950]'
    : 'bg-white border-[#e3e8f0]';
  const inputClass = darkMode
    ? 'bg-[#222447] border-[#313363] text-white'
    : 'bg-[#f8fafc] border-[#e3e8f0] text-[#172033]';
  const headingText = darkMode ? 'text-white' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#9aa0c4]' : 'text-[#64748b]';
  const pillBtn = darkMode
    ? 'bg-[#272950] hover:bg-[#313363] text-[#bfc0ff]'
    : 'bg-[#eeedff] hover:bg-[#e1dfff] text-[#454ac7]';

  return (
    <WorkspaceLayout
      workspace={role === 'admin' ? 'teacher' : role}
      breadcrumb={`Assessment Studio   /   Evaluation #${String(evaluationId || '').slice(0, 8)}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-[5px]">
          <p className="font-mono text-[11px] leading-[15px] text-[#5b5fef] whitespace-pre">
            {'✦   ASSESSMENT INTELLIGENCE'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[38px] leading-[1.3] ${headingText}`}>
            Evaluation Results
          </h1>
          <p className={`font-sans text-[14px] leading-[19px] ${mutedText} whitespace-pre-wrap`}>
            {`${ev?.subject || 'Assessment'}  /  ${ev?.topic || 'Evaluation'}  /  ${user?.full_name || user?.email || 'Account'}`}
          </p>
        </div>

        <span className={`px-[12px] py-[8px] rounded-[9px] font-sans font-semibold text-[12px] whitespace-pre ${pillBtn}`}>
          {reviewStatus === 'approved' ? '✓  Teacher Approved' : '●  Provisional · Pending Teacher Review'}
        </span>
      </div>

      {/* Score & Rubric Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[18px]">
        <div
          className={`lg:col-span-4 border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}
        >
          <p className="font-mono text-[11px] text-[#5b5fef] whitespace-pre">
            {'01  /  SCORE OVERVIEW'}
          </p>

          <div className="relative flex items-center justify-center py-2">
            <div
              aria-label={`${pct} percent score`}
              className="size-[132px] rounded-full"
              style={{ background: `conic-gradient(#5b5fef ${Math.min(100, Math.max(0, pct))}%, #eeedff 0)` }}
            />
            <span className={`absolute font-display font-extrabold text-[28px] leading-[39px] ${headingText}`}>
              {pct}%
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className={`font-display font-extrabold text-[28px] leading-[39px] ${headingText}`}>
              {totalMarks === null ? '—' : `${totalMarks} / ${maxMarks ?? '—'}`}
            </p>
            <span className={`px-[12px] py-[8px] rounded-[9px] font-sans font-semibold text-[12px] ${pillBtn}`}>
              {grade}
            </span>
          </div>

          <p className={`font-sans text-[12px] ${mutedText}`}>
            Marks awarded / maximum marks
          </p>
        </div>

        <div
          className={`lg:col-span-8 border rounded-[16px] p-[20px] flex flex-col gap-[14px] ${cardClass}`}
        >
          <p className="font-mono text-[11px] text-[#5b5fef] whitespace-pre">
            {'02  /  RUBRIC ANALYTICS'}
          </p>
          <h2 className={`font-display font-extrabold text-[22px] leading-[30px] ${headingText}`}>
            How the answer scored
          </h2>

          {rubricBars.map((bar) => (
            <div key={bar.label} className="flex flex-col gap-[6px]">
              <div className="flex items-center justify-between">
                <span className={`font-sans font-semibold text-[13px] ${headingText}`}>
                  {bar.label}
                </span>
                <span className={`font-mono text-[12px] ${mutedText}`}>
                  {bar.pct}%
                </span>
              </div>
              <div
                className={`w-full h-[6px] rounded-[4px] overflow-hidden ${
                  darkMode ? 'bg-[#272950]' : 'bg-[#eeedff]'
                }`}
              >
                <div
                  className={`${bar.color} h-full rounded-[4px]`}
                  style={{ width: `${Math.min(100, Math.max(0, bar.pct))}%` }}
                />
              </div>
            </div>
          ))}

          {rubricBars.length === 0 && (
            <p className={`text-[13px] ${mutedText}`}>This evaluation has no rubric breakdown.</p>
          )}

          <div className="flex flex-wrap gap-[12px] pt-2">
            <button
              type="button"
              onClick={() => setActiveOverlay('breakdown')}
              className={`cursor-pointer p-[12px] rounded-[9px] font-sans font-semibold text-[12px] ${pillBtn}`}
            >
              View Marking Breakdown
            </button>
            <button
              type="button"
              onClick={() => setActiveOverlay('compare')}
              className={`cursor-pointer p-[12px] rounded-[9px] font-sans font-semibold text-[12px] ${pillBtn}`}
            >
              Compare with Model Answer
            </button>
          </div>
        </div>
      </div>

      {/* Report Navigation Row */}
      <div className="flex flex-wrap items-center gap-[12px]">
        <button
          type="button"
          onClick={() => navigate('evaluator', role)}
          className={`cursor-pointer p-[12px] rounded-[9px] font-sans font-semibold text-[12px] ${pillBtn}`}
        >
          ← Re-evaluate Answer
        </button>
        <button
          type="button"
          onClick={handleDownloadReport}
          className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] p-[12px] rounded-[9px] font-sans font-semibold text-[12px] text-white transition-colors"
        >
          ↓ Download Evaluation Report
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className={`cursor-pointer p-[12px] rounded-[9px] font-sans font-semibold text-[12px] ${pillBtn}`}
        >
          Export PDF
        </button>
      </div>

      {/* Teacher Review Controls */}
      {(role === 'teacher' || role === 'admin') && (
        <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}>
          <p className="font-mono text-[11px] text-[#5b5fef]">03  /  TEACHER REVIEW & APPROVAL</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="number"
              step="0.5"
              min="0"
              max={maxMarks}
              placeholder={`Final marks (0–${maxMarks})`}
              value={reviewMarks}
              onChange={(e) => setReviewMarks(e.target.value)}
              className={`border rounded-[8px] p-[11px] font-sans text-[13px] outline-none focus:border-[#5b5fef] ${inputClass}`}
            />
            <input
              type="text"
              placeholder="Teacher comment or feedback override"
              value={reviewFeedback}
              onChange={(e) => setReviewFeedback(e.target.value)}
              className={`md:col-span-2 border rounded-[8px] p-[11px] font-sans text-[13px] outline-none focus:border-[#5b5fef] ${inputClass}`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={reviewing}
              onClick={() => handleTeacherApprove('approved')}
              className="cursor-pointer disabled:opacity-60 bg-[#10b981] hover:bg-[#059669] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[12px] text-white"
            >
              {reviewing ? 'Saving…' : '✓ Approve & Release Marks'}
            </button>
            <button
              type="button"
              disabled={reviewing}
              onClick={() => handleTeacherApprove('rejected')}
              className={`cursor-pointer disabled:opacity-60 px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[12px] ${pillBtn}`}
            >
              Reject AI Evaluation
            </button>
          </div>
        </div>
      )}

      {/* Detailed AI Feedback */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <h2 className={`font-display font-extrabold text-[24px] md:text-[27px] leading-[37px] ${headingText}`}>
          Detailed AI feedback
        </h2>
        <span className={`px-[12px] py-[8px] rounded-[9px] font-sans font-semibold text-[12px] ${pillBtn}`}>
          {feedbackInsights.length} feedback sections
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px]">
        {feedbackInsights.map((item) => (
          <article
            key={item.title}
            className={`border rounded-[16px] p-[20px] min-h-[112px] flex flex-col gap-[12px] ${
              darkMode ? item.dark : item.light
            }`}
          >
            <h3 className="font-sans font-semibold text-[15px] leading-[21px] whitespace-pre">
              {item.title}
            </h3>
            <p className="font-sans font-normal text-[13px] leading-[18px]">
              {item.body}
            </p>
          </article>
        ))}
      </div>
    </WorkspaceLayout>
  );
}
