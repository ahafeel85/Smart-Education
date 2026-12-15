import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';

export default function AppModals() {
  const {
    activeOverlay,
    setActiveOverlay,
    period,
    setPeriod,
    showToast,
    darkMode,
    lastEvaluation,
  } = useApp();
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState('Student');

  useEffect(() => {
    if (!activeOverlay) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveOverlay(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeOverlay, setActiveOverlay]);

  if (!activeOverlay) return null;

  const cardBg = darkMode
    ? 'bg-[#171835] border-[#272950] text-white'
    : 'bg-white border-[#e3e8f0] text-[#172033]';
  const muted = darkMode ? 'text-[#9aa0c4]' : 'text-[#64748b]';

  const close = () => setActiveOverlay(null);
  const evaluation = lastEvaluation?.result || lastEvaluation?.evaluation || lastEvaluation || {};
  const breakdown = Array.isArray(evaluation.marking_breakdown) ? evaluation.marking_breakdown : [];
  const maximumMarks = evaluation.maximum_marks;
  const awardedMarks = evaluation.final_total_marks ?? evaluation.total_marks ?? evaluation.ai_total_marks;
  const modelAnswer = lastEvaluation?.model_answer;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171835]/60 backdrop-blur-xs p-4"
      onClick={close}
    >
      <div
        className={`w-full max-w-[520px] border rounded-[16px] p-[22px] shadow-xl flex flex-col gap-4 ${cardBg}`}
        onClick={(e) => e.stopPropagation()}
      >
        {activeOverlay === 'notifications' && (
          <>
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] text-[#5b5fef]">
                NOTIFICATIONS  /  RECENT ACTIVITY
              </p>
              <button type="button" onClick={close} className="cursor-pointer text-sm">
                ✕
              </button>
            </div>
            <h3 className="font-display font-extrabold text-[20px]">
              Notifications
            </h3>
            <div className="flex flex-col gap-2.5 text-[13px]">
              <div className={`p-3 rounded-[10px] border ${darkMode ? 'bg-[#222447] border-[#313363]' : 'bg-[#f8fafc] border-[#e3e8f0]'}`}>
                <p className="font-semibold">Evaluation #EM-1042 completed</p>
                <p className={muted}>Algorithms — Unit 2 scored 8.5 / 10 (85%).</p>
              </div>
              <div className={`p-3 rounded-[10px] border ${darkMode ? 'bg-[#222447] border-[#313363]' : 'bg-[#f8fafc] border-[#e3e8f0]'}`}>
                <p className="font-semibold">New AI practice plan ready</p>
                <p className={muted}>Integration & Differential Equations added to your week.</p>
              </div>
            </div>
          </>
        )}

        {activeOverlay === 'period' && (
          <>
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] text-[#5b5fef]">
                ANALYTICS RANGE
              </p>
              <button type="button" onClick={close} className="cursor-pointer text-sm">
                ✕
              </button>
            </div>
            <h3 className="font-display font-extrabold text-[20px]">
              Choose a period
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {['This week', 'This month', 'This term'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setPeriod(opt);
                    showToast(`Updated analytics period to ${opt}`);
                    close();
                  }}
                  className={`cursor-pointer px-3 py-2.5 rounded-[9px] text-[13px] font-semibold transition-colors ${
                    period === opt
                      ? 'bg-[#5b5fef] text-white'
                      : darkMode
                        ? 'bg-[#272950] text-[#bfc0ff]'
                        : 'bg-[#eeedff] text-[#4549c3]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </>
        )}

        {activeOverlay === 'upload' && (
          <>
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] text-[#5b5fef]">
                SAMPLE INPUT
              </p>
              <button type="button" onClick={close} className="cursor-pointer text-sm">
                ✕
              </button>
            </div>
            <h3 className="font-display font-extrabold text-[20px]">
              Upload a sample
            </h3>
            <p className={`text-[13px] ${muted}`}>
              Select a handwritten answer sheet image (JPG/PNG) or PDF file for OCR extraction and rubric evaluation.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  showToast('Loaded sample handwritten script: algorithms_q2.png');
                  close();
                }}
                className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] text-white px-4 py-2.5 rounded-[9px] text-[13px] font-semibold"
              >
                Use sample script
              </button>
              <button
                type="button"
                onClick={close}
                className="cursor-pointer bg-[#eeedff] text-[#4549c3] px-4 py-2.5 rounded-[9px] text-[13px] font-semibold"
              >
                Cancel
              </button>
            </div>
          </>
        )}

        {activeOverlay === 'breakdown' && (
          <>
            <p className="font-mono text-[11px] leading-[15px] text-[#5b5fef] whitespace-pre">
              {`EDUMIND AI+   /   EVALUATION #${String(lastEvaluation?.evaluation_id || lastEvaluation?.id || '—').slice(0, 8)}`}
            </p>
            <h3 className="font-display font-extrabold text-[29px] leading-[40px]">
              Marking breakdown
            </h3>
            <div className={`flex flex-col gap-2 font-sans text-[15px] leading-[21px] ${muted}`}>
              {breakdown.length ? breakdown.map((item, index) => (
                <p className="flex justify-between gap-4" key={`${item.criterion}-${index}`}>
                  <span>{item.criterion}{item.justification ? ` — ${item.justification}` : ''}</span>
                  <span className="font-mono whitespace-nowrap">{item.awarded_marks} / {item.max_marks}</span>
                </p>
              )) : <p>No marking breakdown was returned for this evaluation.</p>}
              {awardedMarks != null && <p className="flex justify-between pt-3 font-semibold text-[#5b5fef]">
                <span>Total</span>
                <span className="font-mono">{awardedMarks} / {maximumMarks ?? '—'}</span>
              </p>}
            </div>
            <div>
              <button
                type="button"
                onClick={close}
                className="cursor-pointer bg-[#eeedff] hover:bg-[#e1dfff] text-[#454ac7] p-[12px] rounded-[9px] font-sans font-semibold text-[12px]"
              >
                Close
              </button>
            </div>
          </>
        )}

        {activeOverlay === 'compare' && (
          <>
            <p className="font-mono text-[11px] leading-[15px] text-[#5b5fef] whitespace-pre">
              {`EDUMIND AI+   /   EVALUATION #${String(lastEvaluation?.evaluation_id || lastEvaluation?.id || '—').slice(0, 8)}`}
            </p>
            <h3 className="font-display font-extrabold text-[29px] leading-[40px]">
              Compare with model answer
            </h3>
            <p className={`font-sans text-[15px] leading-[21px] whitespace-pre-wrap ${muted}`}>
              {modelAnswer || 'The model answer is not available for this saved evaluation. It is available in the evaluator when starting a new evaluation.'}
            </p>
            <div>
              <button
                type="button"
                onClick={close}
                className="cursor-pointer bg-[#eeedff] hover:bg-[#e1dfff] text-[#454ac7] p-[12px] rounded-[9px] font-sans font-semibold text-[12px]"
              >
                Close
              </button>
            </div>
          </>
        )}

        {activeOverlay === 'invite' && (
          <>
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] text-[#5b5fef]">
                ADMIN  /  USER INVITATION
              </p>
              <button type="button" onClick={close} className="cursor-pointer text-sm">
                ✕
              </button>
            </div>
            <h3 className="font-display font-extrabold text-[20px]">
              Invite user
            </h3>
            <div className="flex flex-col gap-3">
              <input
                type="text"
                placeholder="Full name (e.g. Jordan Lee)"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                className="bg-[#f8fafc] border border-[#e3e8f0] text-[#172033] rounded-[8px] px-3 py-2 text-[13px]"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="bg-[#f8fafc] border border-[#e3e8f0] text-[#172033] rounded-[8px] px-3 py-2 text-[13px]"
              >
                <option value="Student">Student</option>
                <option value="Teacher">Teacher</option>
                <option value="Admin">Admin</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  const name = inviteName.trim() || 'New User';
                  window.dispatchEvent(
                    new CustomEvent('edumind:add-user', {
                      detail: { name, role: inviteRole },
                    }),
                  );
                  setInviteName('');
                  showToast(`Invitation sent to ${name} (${inviteRole})`);
                  close();
                }}
                className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] text-white px-4 py-2.5 rounded-[9px] text-[13px] font-semibold"
              >
                Send invitation →
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
