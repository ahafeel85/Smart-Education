import { useEffect, useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { dashboardService } from '../services/dashboardService';

export default function StudentDashboard() {
  const { darkMode, user, isAuthenticated, navigate } = useApp();
  const [live, setLive] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    dashboardService
      .getStudent()
      .then((data) => {
        if (active) setLive(data);
      })
      .catch((err) => {
        if (active) setDashboardError(err?.message || 'Could not load your account data.');
      })
      .finally(() => {
        if (active) setDashboardLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const kpiCards = live
    ? [
        { code: '01   /   Overall Progress', value: `${Math.round(live.overall_progress || 0)}%`, note: 'Live enrollment progress' },
        { code: '02   /   Completed Lessons', value: String(live.completed_lessons ?? 0), note: 'Verified records' },
        { code: '03   /   Average Exam Score', value: `${Math.round(live.average_exam_score || 0)}%`, note: live.has_sufficient_data ? 'From evaluated exams' : 'Complete 3+ exams' },
        { code: '04   /   Learning Streak', value: `${live.learning_streak ?? 0} Days`, note: 'Active learning streak' },
    ]
    : [
        { code: '01   /   Overall Progress', value: '—', note: dashboardLoading ? 'Loading your records' : 'No data available' },
        { code: '02   /   Completed Lessons', value: '—', note: dashboardLoading ? 'Loading your records' : 'No data available' },
        { code: '03   /   Average Exam Score', value: '—', note: dashboardLoading ? 'Loading your records' : 'No data available' },
        { code: '04   /   Learning Streak', value: '—', note: dashboardLoading ? 'Loading your records' : 'No data available' },
      ];

  const firstName = (
    live?.profile?.full_name ||
    user?.full_name ||
    user?.email?.split('@')[0] ||
    'there'
  ).split(' ')[0];
  const subjectBars = (live?.subject_performance || []).map((subject) => ({
    name: subject.subject,
    pct: Math.round(subject.average_percentage || 0),
  }));
  const recentExams = live?.recent_examinations || [];
  const upcomingActivities = live?.upcoming_activities || [];
  const recommendedTopics = live?.recommended_topics || [];
  const nextTask = live?.continue_learning || upcomingActivities[0] || null;

  const cardClass = darkMode
    ? 'bg-[#171835] border-[#272950]'
    : 'bg-white border-[#e3e8f0]';
  const mutedText = darkMode ? 'text-[#9aa0c4]' : 'text-[#64748b]';
  const headingText = darkMode ? 'text-white' : 'text-[#172033]';
  const pillBtn = darkMode
    ? 'bg-[#272950] hover:bg-[#313363] text-[#bfc0ff]'
    : 'bg-[#eeedff] hover:bg-[#e1dfff] text-[#4549c3]';

  return (
    <WorkspaceLayout
      workspace="student"
      breadcrumb="Student workspace   /   Overview"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-[12px]">
        <div className="flex flex-col gap-[4px]">
          <p className="font-mono text-[11px] leading-[15px] text-[#5b5fef] whitespace-pre">
            {'YOUR LEARNING SPACE'}
          </p>
          <h1
            className={`font-display font-extrabold text-[30px] md:text-[37px] leading-[1.3] lg:leading-[52px] ${headingText}`}
          >
            Good Morning, {firstName}!
          </h1>
          <p className={`font-sans text-[14px] leading-[20px] ${mutedText}`}>
            {live?.ai_insight || 'Here’s what’s happening on your learning journey this week.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('tutor', 'student')}
          className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[8px] font-sans font-semibold text-[12px] leading-[17px] text-white whitespace-pre transition-colors"
        >
          {'✦  Open AI Tutor'}
        </button>
      </div>

      {dashboardError && (
        <div role="alert" className="rounded-[12px] border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
          Your live dashboard could not load: {dashboardError}
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-[12px]">
        {kpiCards.map((card) => (
          <div
            key={card.code}
            className={`border rounded-[16px] p-[18px] min-h-[120px] flex flex-col gap-[12px] ${cardClass}`}
          >
            <p className={`font-sans font-semibold text-[12px] leading-[17px] whitespace-pre ${mutedText}`}>
              {card.code}
            </p>
            <p className={`font-display font-extrabold text-[29px] leading-[41px] ${headingText}`}>
              {card.value}
            </p>
            <p className="font-sans font-semibold text-[11px] leading-[15px] text-[#10b981]">
              {card.note}
            </p>
          </div>
        ))}
      </div>

      {/* Analytics Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-[14px]">
        <div
          className={`xl:col-span-7 border rounded-[16px] p-[18px] flex flex-col gap-[12px] ${cardClass}`}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className={`font-display font-extrabold text-[20px] leading-[28px] ${headingText}`}>
              Learning progress
            </h2>
          </div>

          <div className={`min-h-[150px] grid place-items-center text-center font-sans text-[13px] ${mutedText}`}>
            Weekly activity will appear here as you complete lessons and assessments.
          </div>
        </div>

        <div
          className={`xl:col-span-5 border rounded-[16px] p-[18px] flex flex-col gap-[12px] ${cardClass}`}
        >
          <h2 className={`font-display font-extrabold text-[20px] leading-[28px] ${headingText}`}>
            Subject performance
          </h2>

          {subjectBars.map((subj) => (
            <div key={subj.name} className="flex flex-col gap-[6px]">
              <div className="flex items-center justify-between">
                <span className={`font-sans font-semibold text-[12px] leading-[17px] ${headingText}`}>
                  {subj.name}
                </span>
                <span className={`font-mono text-[11px] leading-[15px] ${mutedText}`}>
                  {subj.pct}%
                </span>
              </div>
              <div
                className={`w-full h-[6px] rounded-[5px] overflow-hidden ${
                  darkMode ? 'bg-[#272950]' : 'bg-[#eeedff]'
                }`}
              >
                <div
                  className="bg-[#5b5fef] h-full rounded-[5px]"
                  style={{ width: `${subj.pct}%` }}
                />
              </div>
            </div>
          ))}
          {!dashboardLoading && subjectBars.length === 0 && (
            <p className={`py-4 font-sans text-[13px] ${mutedText}`}>
              No evaluated exams yet. Your subject performance will appear here after your first assessment.
            </p>
          )}
        </div>
      </div>

      {/* Recent Examination Results */}
      <div className={`border rounded-[16px] p-[18px] flex flex-col gap-[12px] ${cardClass}`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className={`font-display font-extrabold text-[20px] leading-[28px] ${headingText}`}>
            Recent examination results
          </h2>
          <button
            type="button"
            onClick={() => navigate('results', 'student')}
            className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
          >
            View all
          </button>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[520px] flex flex-col gap-1">
            <div
              className={`grid grid-cols-4 gap-2 p-[10px] rounded-[7px] font-sans font-semibold text-[12px] ${
                darkMode ? 'bg-[#222447] text-[#9aa0c4]' : 'bg-[#f1f4fa] text-[#64748b]'
              }`}
            >
              <span>Examination</span>
              <span>Subject</span>
              <span>Score</span>
              <span>Status</span>
            </div>

            {recentExams.map((row, idx) => (
              <button
                key={row.id || `${row.subject}-${row.topic}-${idx}`}
                type="button"
                onClick={() => navigate('results', 'student')}
                className={`cursor-pointer grid grid-cols-4 gap-2 p-[10px] rounded-[7px] text-left font-sans text-[12px] transition-colors ${
                  idx % 2 === 1
                    ? darkMode
                      ? 'bg-[#1c1e40]'
                      : 'bg-[#fafbfe]'
                    : ''
                } hover:bg-[#5b5fef]/10`}
              >
                <span className={`font-semibold ${headingText}`}>{row.topic || row.subject || 'Assessment'}</span>
                <span className={headingText}>{row.subject}</span>
                <span className={headingText}>{Math.round(row.percentage || 0)}%</span>
                <span className="text-[#10b981] font-medium">{row.evaluation_status || 'Evaluated'}</span>
              </button>
            ))}
            {!dashboardLoading && recentExams.length === 0 && (
              <p className={`p-4 font-sans text-[13px] ${mutedText}`}>
                No examination results yet. Completed assessments will appear here.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Recommended Next Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-[12px]">
        <div className={`border rounded-[16px] p-[18px] flex flex-col items-start gap-[12px] ${cardClass}`}>
          <p className="font-mono text-[10px] leading-[14px] text-[#5b5fef]">
            CONTINUE LEARNING
          </p>
          <h3 className={`font-display font-extrabold text-[17px] leading-[24px] ${headingText}`}>
            {nextTask?.title || 'No roadmap task yet'}
          </h3>
          <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
            {nextTask
              ? `${nextTask.topic || `Week ${nextTask.week_number || 1}`} · ${nextTask.estimated_minutes || 30} minutes`
              : 'Create a learning roadmap to see your next task here.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('roadmap', 'student')}
            className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
          >
            View details →
          </button>
        </div>

        <div className={`border rounded-[16px] p-[18px] flex flex-col items-start gap-[12px] ${cardClass}`}>
          <p className="font-mono text-[10px] leading-[14px] text-[#5b5fef]">
            UPCOMING ACTIVITY
          </p>
          <h3 className={`font-display font-extrabold text-[17px] leading-[24px] ${headingText}`}>
            {upcomingActivities[1]?.title || 'No upcoming activity'}
          </h3>
          <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
            {upcomingActivities[1]
              ? `${upcomingActivities[1].topic || `Week ${upcomingActivities[1].week_number || 1}`} · ${upcomingActivities[1].estimated_minutes || 30} minutes`
              : 'Your scheduled roadmap tasks will appear here.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('weakness', 'student')}
            className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
          >
            View details →
          </button>
        </div>

        <div
          className={`border rounded-[16px] p-[18px] flex flex-col items-start gap-[12px] ${
            darkMode
              ? 'bg-[#222447] border-[#313363]'
              : 'bg-[#eeedff] border-[#e3e8f0]'
          }`}
        >
          <p className="font-mono text-[10px] leading-[14px] text-[#5b5fef]">
            AI RECOMMENDATIONS
          </p>
          <h3 className={`font-display font-extrabold text-[17px] leading-[24px] ${headingText}`}>
            {recommendedTopics[0]?.topic || 'No recommendation yet'}
          </h3>
          <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
            {recommendedTopics[0]?.reason || 'Complete assessments to get recommendations based on your results.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('weakness', 'student')}
            className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] ${
              darkMode
                ? 'bg-[#5b5fef] text-white'
                : 'bg-white text-[#4549c3] hover:bg-[#f8fafc]'
            }`}
          >
            View details →
          </button>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
