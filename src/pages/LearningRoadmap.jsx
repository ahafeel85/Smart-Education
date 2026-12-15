import { useEffect, useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { roadmapService } from '../services/roadmapService';

export default function LearningRoadmap() {
  const { darkMode, role, isAuthenticated, navigate, showToast } = useApp();
  const [stages, setStages] = useState([]);
  const [roadmap, setRoadmap] = useState(null);
  const [weeklySchedule, setWeeklySchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    roadmapService
      .list()
      .then((roadmaps) => {
        if (!active) return;
        const current = Array.isArray(roadmaps) ? roadmaps[0] : null;
        setRoadmap(current || null);
        setWeeklySchedule(current?.weekly_schedule || []);
        setStages((current?.tasks || []).map((task, idx) => ({
          id: task.id,
          status: task.status,
          num: String(idx + 1).padStart(2, '0'),
          meta: `WEEK ${task.week_number || 1}  /  ${String(task.priority || 'MEDIUM').toUpperCase()}  /  ${task.estimated_minutes || 30}m`,
          title: task.title,
          desc: task.description || task.topic || 'Study task',
          pct: task.status === 'completed' ? 100 : task.status === 'in_progress' ? 50 : 0,
          cta: task.status === 'completed' ? '✓ Completed' : task.status === 'in_progress' ? 'Continue Learning' : 'Start Learning',
          active: task.status === 'in_progress',
        })));
      })
      .catch((err) => {
        if (active) setLoadError(err?.message || 'Could not load your roadmap.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const cardClass = darkMode
    ? 'bg-[#171835] border-[#272950]'
    : 'bg-white border-[#e3e8f0]';
  const headingText = darkMode ? 'text-white' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#9aa0c4]' : 'text-[#64748b]';
  const progressPct = stages.length
    ? Math.round(stages.reduce((sum, stage) => sum + stage.pct, 0) / stages.length)
    : null;
  const completedTasks = stages.filter((stage) => stage.status === 'completed').length;
  const nextStage = stages.find((stage) => stage.status !== 'completed');

  const advanceStage = async (num) => {
    const target = stages.find((s) => s.num === num);
    const nextPct = Math.min(100, (target?.pct || 0) + 50);
    const nextStatus = nextPct >= 100 ? 'completed' : 'in_progress';
    setStages((prev) =>
      prev.map((st) =>
        st.num !== num
          ? st
          : {
              ...st,
              pct: nextPct,
              status: nextStatus,
              cta: nextPct === 100 ? '✓ Completed' : 'Continue Learning',
            },
      ),
    );
    if (target?.id && isAuthenticated) {
      try {
        await roadmapService.updateTask(target.id, { status: nextStatus });
      } catch {
        // Ignore if offline
      }
    }
    showToast(`Progress updated for Stage ${num}`);
  };

  const handleGenerateRoadmap = async () => {
    setGenerating(true);
    try {
      const rm = await roadmapService.generate({
        goal: 'Improve weak examination topics and master core concepts',
        weekly_hours: 6,
      });
      setRoadmap(rm);
      setWeeklySchedule(rm?.weekly_schedule || []);
      if (rm?.tasks?.length > 0) {
        setStages(
          rm.tasks.map((t, idx) => ({
            id: t.id,
            status: t.status || 'pending',
            num: String(idx + 1).padStart(2, '0'),
            meta: `WEEK ${t.week_number || 1}  /  ${String(t.priority || 'MEDIUM').toUpperCase()}  /  ${t.estimated_minutes || 30}m`,
            title: t.title,
            desc: t.description || t.topic || 'Focused study milestone',
            pct: 0,
            cta: 'Start Learning',
            active: idx === 0,
          })),
        );
      }
      showToast('Personalized AI learning roadmap generated!');
    } catch (err) {
      showToast(err?.message || 'Sign in to generate a personalized AI roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <WorkspaceLayout
      workspace={role === 'admin' ? 'student' : role}
      breadcrumb="Student workspace   /   Learning Roadmap"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-[4px]">
          <p className="font-mono text-[11px] leading-[16px] text-[#484cc9] whitespace-pre">
            {'✦   EDU INTELLIGENCE'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[38px] leading-[1.3] ${headingText}`}>
            Learning Roadmap
          </h1>
          <p className={`font-sans text-[14px] leading-[20px] ${mutedText}`}>
            {roadmap?.goal || 'Generate a study plan based on your goals and assessment history.'}
          </p>
        </div>
        <button
          type="button"
          disabled={generating}
          onClick={handleGenerateRoadmap}
          className="cursor-pointer disabled:opacity-60 bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[12px] text-white"
        >
          {generating ? '✦ Generating Plan…' : '✦ Generate AI Roadmap'}
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-[12px]">
        <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}>
          <p className={`font-sans font-semibold text-[12px] leading-[18px] ${mutedText}`}>
            Overall progress
          </p>
          <p className={`font-display font-extrabold text-[26px] leading-[37px] ${headingText}`}>
            {progressPct === null ? '—' : `${progressPct}%`}
          </p>
        </div>
        <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}>
          <p className={`font-sans font-semibold text-[12px] leading-[18px] ${mutedText}`}>
            Tasks complete
          </p>
          <p className={`font-display font-extrabold text-[26px] leading-[37px] ${headingText}`}>
            {stages.length ? `${completedTasks} / ${stages.length}` : '—'}
          </p>
        </div>
        <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}>
          <p className={`font-sans font-semibold text-[12px] leading-[18px] ${mutedText}`}>
            Next milestone
          </p>
          <p className={`font-display font-extrabold text-[26px] leading-[37px] ${headingText}`}>
            {nextStage?.title || '—'}
          </p>
        </div>
      </div>

      {/* Weekly Schedule Banner */}
      <div
        className={`border rounded-[16px] p-[20px] flex flex-col gap-[8px] ${
          darkMode
            ? 'bg-[#222447] border-[#313363]'
            : 'bg-[#eeedff] border-[#e3e8f0]'
        }`}
      >
        <h2 className="font-display font-extrabold text-[18px] text-[#5b5fef]">
          This week’s learning targets
        </h2>
        <p className={`font-sans text-[13px] leading-[19px] whitespace-pre-wrap ${headingText}`}>
          {weeklySchedule.length
            ? weeklySchedule.map((entry) => `${entry.day}: ${entry.focus}`).join('  ·  ')
            : loading
              ? 'Loading your schedule…'
              : 'Your roadmap schedule will appear here after you generate a plan.'}
        </p>
      </div>

      {loadError && (
        <div role="alert" className="rounded-[12px] border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
          Your roadmap could not load: {loadError}
        </div>
      )}

      {/* Timeline Stages */}
      <div className="flex flex-col gap-[14px]">
        {!loading && stages.length === 0 && (
          <p className={`rounded-[12px] border p-5 text-[13px] ${cardClass} ${mutedText}`}>
            No roadmap tasks yet. Use “Generate AI Roadmap” to create a plan for your account.
          </p>
        )}
        {stages.map((stage) => (
          <div key={stage.num} className="flex items-start gap-[12px]">
            <div
              className={`px-[12px] py-[9px] rounded-[9px] font-sans font-semibold text-[12px] shrink-0 ${
                stage.active
                  ? 'bg-[#5b5fef] text-white'
                  : darkMode
                    ? 'bg-[#272950] text-[#bfc0ff]'
                    : 'bg-[#eeedff] text-[#484cc9]'
              }`}
            >
              {stage.num}
            </div>

            <div className={`flex-1 border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-[2px]">
                  <p className="font-mono text-[10px] text-[#5b5fef] whitespace-pre">
                    {stage.meta}
                  </p>
                  <h3 className={`font-display font-extrabold text-[20px] leading-[29px] ${headingText}`}>
                    {stage.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => advanceStage(stage.num)}
                    className={`cursor-pointer px-[12px] py-[9px] rounded-[9px] font-sans font-semibold text-[12px] transition-colors ${
                      stage.active
                        ? 'bg-[#5b5fef] hover:bg-[#494cc9] text-white'
                        : darkMode
                          ? 'bg-[#272950] text-[#bfc0ff]'
                          : 'bg-[#eeedff] hover:bg-[#e1dfff] text-[#484cc9]'
                    }`}
                  >
                    {stage.cta}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('tutor', 'student')}
                    className={`cursor-pointer px-[10px] py-[9px] rounded-[9px] font-sans font-semibold text-[12px] ${
                      darkMode
                        ? 'bg-[#222447] text-[#9aa0c4]'
                        : 'bg-[#f8fafc] text-[#64748b] hover:text-[#172033]'
                    }`}
                  >
                    Ask AI
                  </button>
                </div>
              </div>

              <p className={`font-sans text-[13px] ${mutedText}`}>
                {stage.desc}
              </p>

              <div className="flex flex-col gap-[6px]">
                <div className="flex items-center justify-between">
                  <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
                    Milestone completion
                  </span>
                  <span className={`font-mono text-[11px] ${mutedText}`}>
                    {stage.pct}%
                  </span>
                </div>
                <div
                  className={`w-full h-[6px] rounded-[5px] overflow-hidden ${
                    darkMode ? 'bg-[#272950]' : 'bg-[#eeedff]'
                  }`}
                >
                  <div
                    className={`h-full rounded-[5px] transition-all ${
                      stage.pct === 100
                        ? 'bg-[#5b5fef]'
                        : stage.pct > 0
                          ? 'bg-[#eaa74a]'
                          : 'bg-transparent'
                    }`}
                    style={{ width: `${stage.pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </WorkspaceLayout>
  );
}
