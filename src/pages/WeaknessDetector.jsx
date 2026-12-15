import { useEffect, useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { analyticsService } from '../services/analyticsService';

export default function WeaknessDetector() {
  const { darkMode, role, isAuthenticated, navigate } = useApp();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;
    analyticsService
      .getStudentAnalytics()
      .then((data) => setAnalytics(data))
      .catch((err) => setError(err?.message || 'Could not load your examination data.'))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  const gaps = (analytics?.topic_averages || []).map((topic) => ({
          topic: topic.topic,
          subject: topic.subject,
          attempts: topic.attempts,
          pct: Math.round(topic.average_percentage),
          color: topic.average_percentage < 70 ? 'bg-[#eaa74a]' : 'bg-[#5b5fef]',
        }));
  const subjects = analytics?.subject_averages || [];
  const examHistory = analytics?.exam_history || [];
  const recommendations = analytics?.recommendations || [];

  const avgScore = analytics ? Math.round(analytics.average_percentage || 0) : null;
  const weakCount = analytics?.weak_topics?.length ?? null;
  const weakListText = analytics?.weak_topics?.join(' · ') || 'No priority topics yet';
  const trendDelta = analytics?.trend_delta;
  const trendVal = trendDelta === undefined
    ? '—'
    : `${trendDelta >= 0 ? '↑' : '↓'} ${Math.abs(Math.round(trendDelta))} pts`;

  const cardClass = darkMode
    ? 'bg-[#171835] border-[#272950]'
    : 'bg-white border-[#e3e8f0]';
  const headingText = darkMode ? 'text-white' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#9aa0c4]' : 'text-[#64748b]';

  return (
    <WorkspaceLayout
      workspace={role === 'admin' ? 'student' : role}
      breadcrumb="Student workspace   /   AI Weakness Detector"
    >
      <div className="flex flex-col gap-[4px]">
        <p className="font-mono text-[11px] leading-[16px] text-[#484cc9] whitespace-pre">
          {'✦   EDU INTELLIGENCE'}
        </p>
        <h1 className={`font-display font-extrabold text-[30px] md:text-[38px] leading-[1.3] ${headingText}`}>
          AI Weakness Detector
        </h1>
        <p className={`font-sans text-[14px] leading-[20px] ${mutedText}`}>
          {loading
            ? 'Analyzing your real examination records…'
            : analytics?.summary_insight || 'Find what to practice next, based on your assessment history.'}
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-[12px] border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
          Your examination data could not load: {error}
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px]">
        <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[10px] ${cardClass}`}>
          <p className={`font-sans font-semibold text-[12px] leading-[18px] ${mutedText}`}>
            Academic health
          </p>
          <p className={`font-display font-extrabold text-[28px] leading-[40px] ${headingText}`}>
            {avgScore === null ? '—' : `${avgScore} / 100`}
          </p>
          <p className="font-sans text-[12px] leading-[18px] text-[#484cc9]">
            {loading
              ? 'Loading your results'
              : !analytics
                ? 'No live data available'
                : !analytics.has_sufficient_data
                  ? `Complete ${analytics.minimum_data_threshold}+ exams for full diagnostics`
                  : avgScore >= 75
                    ? 'Strong overall'
                    : 'Focused practice recommended'}
          </p>
        </div>

        <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[10px] ${cardClass}`}>
          <p className={`font-sans font-semibold text-[12px] ${mutedText}`}>
            Priority topics
          </p>
          <p className={`font-display font-extrabold text-[28px] leading-[40px] ${headingText}`}>
            {weakCount === null ? '—' : weakCount}
          </p>
          <p className="font-sans text-[12px] text-[#5b5fef]">
            {weakListText}
          </p>
        </div>

        <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[10px] ${cardClass}`}>
          <p className={`font-sans font-semibold text-[12px] ${mutedText}`}>
            Trend
          </p>
          <p className={`font-display font-extrabold text-[28px] leading-[40px] ${headingText}`}>
            {trendVal}
          </p>
          <p className="font-sans text-[12px] text-[#5b5fef]">
            vs. previous assessment
          </p>
        </div>
      </div>

      {/* Visuals Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-[14px]">
        <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}>
          <h2 className={`font-display font-extrabold text-[19px] leading-[27px] ${headingText}`}>
            Subject performance
          </h2>
          {subjects.map((subject) => (
            <div key={subject.subject} className="flex flex-col gap-1">
              <div className="flex justify-between gap-2 text-[12px]">
                <span className={headingText}>{subject.subject}</span>
                <span className={mutedText}>{Math.round(subject.average_percentage)}% · {subject.attempts} exams</span>
              </div>
              <div className={`h-[6px] overflow-hidden rounded-full ${darkMode ? 'bg-[#272950]' : 'bg-[#eeedff]'}`}>
                <div className="h-full rounded-full bg-[#5b5fef]" style={{ width: `${Math.min(100, Math.max(0, subject.average_percentage))}%` }} />
              </div>
            </div>
          ))}
          {!loading && subjects.length === 0 && (
            <p className={`py-5 text-center text-[12px] ${mutedText}`}>Subject results will appear after you complete an assessment.</p>
          )}
        </div>

        <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}>
          <h2 className={`font-display font-extrabold text-[19px] leading-[27px] ${headingText}`}>
            Exam score trend
          </h2>
          <div className="flex min-h-[132px] flex-col justify-end gap-2">
            {examHistory.slice(-5).map((exam, index) => (
              <div key={exam.id || `${exam.topic}-${index}`} className="flex items-center gap-2">
                <span className={`w-28 truncate text-[11px] ${mutedText}`}>{exam.topic || exam.subject}</span>
                <div className={`h-[8px] flex-1 overflow-hidden rounded-full ${darkMode ? 'bg-[#272950]' : 'bg-[#eeedff]'}`}>
                  <div className="h-full rounded-full bg-[#5b5fef]" style={{ width: `${Math.min(100, Math.max(0, exam.percentage || 0))}%` }} />
                </div>
                <span className={`w-10 text-right font-mono text-[11px] ${headingText}`}>{Math.round(exam.percentage || 0)}%</span>
              </div>
            ))}
            {!loading && examHistory.length === 0 && (
              <p className={`py-5 text-center text-[12px] ${mutedText}`}>Your assessment trend will appear here after exams are evaluated.</p>
            )}
          </div>
        </div>

        <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}>
          <h2 className={`font-display font-extrabold text-[19px] leading-[27px] ${headingText}`}>
            Learning gaps
          </h2>

          {gaps.map((gap) => (
            <div key={gap.topic} className="flex flex-col gap-[5px]">
              <div className="flex items-center justify-between">
                <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
                  {gap.topic}
                </span>
                <span className={`font-mono text-[11px] ${mutedText}`}>
                  {gap.pct}%
                </span>
              </div>
              <div
                className={`w-full h-[6px] rounded-[5px] overflow-hidden ${
                  darkMode ? 'bg-[#272950]' : 'bg-[#eeedff]'
                }`}
              >
                <div
                  className={`${gap.color} h-full rounded-[5px]`}
                  style={{ width: `${gap.pct}%` }}
                />
              </div>
            </div>
          ))}
          {!loading && gaps.length === 0 && (
            <p className={`py-4 text-[12px] ${mutedText}`}>Topic gaps appear after your assessment results are recorded.</p>
          )}
        </div>
      </div>

      {/* AI Recommendations */}
      <div
        className={`border rounded-[16px] p-[20px] flex flex-col gap-[14px] ${
          darkMode
            ? 'bg-[#222447] border-[#313363]'
            : 'bg-[#eeedff] border-[#e3e8f0]'
        }`}
      >
        <h2 className="font-display font-extrabold text-[19px] text-[#5b5fef] whitespace-pre">
          {'✦  AI recommendations'}
        </h2>
        <p className={`font-sans text-[15px] leading-[22px] ${headingText}`}>
          {analytics?.summary_insight || 'Recommendations will be based on your evaluated answers.'}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[12px]">
          {recommendations.map((plan) => (
            <div
              key={plan.title}
              className={`border rounded-[16px] p-[20px] flex flex-col items-start gap-[12px] ${cardClass}`}
            >
              <h3 className={`font-display font-extrabold text-[17px] ${headingText}`}>
                {plan.title}
              </h3>
              <p className={`font-mono text-[11px] whitespace-pre ${mutedText}`}>
                {plan.priority.toUpperCase()} PRIORITY · {plan.estimated_minutes} min
              </p>
              <p className={`font-sans text-[12px] ${mutedText}`}>{plan.suggested_practice}</p>
              <button
                type="button"
                onClick={() => navigate('roadmap', 'student')}
                className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[12px] py-[9px] rounded-[9px] font-sans font-semibold text-[12px] text-white"
              >
                Start Practicing
              </button>
            </div>
          ))}
          {!loading && recommendations.length === 0 && (
            <p className={`text-[13px] ${mutedText}`}>
              {analytics?.total_evaluations
                ? 'Your current results do not show any topics needing extra practice.'
                : 'Complete and evaluate an exam to receive personalized recommendations.'}
            </p>
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
}
