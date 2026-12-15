import { useEffect, useState } from 'react';
import teacherWeeklyChart from '../assets/teacher-weekly-chart.svg';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { dashboardService } from '../services/dashboardService';

const TEACHER_KPIS = [
  { code: '01   /   Total Students', value: '128', note: 'Across 4 cohorts' },
  { code: '02   /   Active Classes', value: '4', note: '2 sessions today' },
  { code: '03   /   Average Class Performance', value: '82%', note: '↑ 5 pts this term' },
  { code: '04   /   Examinations Evaluated', value: '64', note: '12 this week' },
];

const WEAK_TOPICS = [
  { name: 'Functions', pct: 82, color: 'bg-[#5b5fef]' },
  { name: 'Recursion', pct: 64, color: 'bg-[#eaa74a]' },
  { name: 'Integration', pct: 58, color: 'bg-[#eaa74a]' },
  { name: 'Array methods', pct: 88, color: 'bg-[#5b5fef]' },
];

const STUDENT_PROGRESS = [
  { name: 'Alex Morgan', className: 'CS 10A', score: '86%', status: 'On track' },
  { name: 'Priya Shah', className: 'CS 10B', score: '92%', status: 'On track' },
  { name: 'Noah Brooks', className: 'CS 10A', score: '61%', status: 'Needs support' },
];

export default function TeacherDashboard() {
  const { darkMode, period, user, isAuthenticated, setActiveOverlay, navigate } = useApp();
  const [live, setLive] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    dashboardService
      .getTeacher()
      .then((data) => setLive(data))
      .catch(() => {});
  }, [isAuthenticated]);

  const kpis = live
    ? [
        { code: '01   /   Total Students', value: String(live.total_students ?? 0), note: 'Authorized classes' },
        { code: '02   /   Active Classes', value: String(live.active_classes ?? 0), note: 'Assigned cohorts' },
        { code: '03   /   Average Class Performance', value: `${Math.round(live.average_class_performance || 0)}%`, note: 'Live evaluated average' },
        { code: '04   /   Examinations Evaluated', value: String(live.examinations_evaluated ?? 0), note: 'Graded submissions' },
      ]
    : TEACHER_KPIS;

  const teacherName = (user?.full_name || 'Maya').split(' ')[0];

  const cardClass = darkMode
    ? 'bg-[#171835] border-[#272950]'
    : 'bg-white border-[#e3e8f0]';
  const headingText = darkMode ? 'text-white' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#9aa0c4]' : 'text-[#64748b]';
  const pillBtn = darkMode
    ? 'bg-[#272950] hover:bg-[#313363] text-[#bfc0ff]'
    : 'bg-[#eeedff] hover:bg-[#e1dfff] text-[#4549c3]';

  return (
    <WorkspaceLayout
      workspace="teacher"
      breadcrumb="Teacher workspace   /   Overview"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-[4px]">
          <p className="font-mono text-[11px] text-[#5b5fef] whitespace-pre">
            {'MONDAY  /  WORKSPACE OVERVIEW'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[37px] leading-[1.3] ${headingText}`}>
            Welcome back, {teacherName}
          </h1>
          <p className={`font-sans text-[14px] ${mutedText}`}>
            Track class performance, review assessments, and plan your next lesson.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('generator', 'teacher')}
          className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[8px] font-sans font-semibold text-[12px] text-white whitespace-pre"
        >
          {'✦  Generate Paper'}
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-[12px]">
        {kpis.map((kpi) => (
          <div
            key={kpi.code}
            className={`border rounded-[16px] p-[18px] min-h-[120px] flex flex-col gap-[12px] ${cardClass}`}
          >
            <p className={`font-sans font-semibold text-[12px] whitespace-pre ${mutedText}`}>
              {kpi.code}
            </p>
            <p className={`font-display font-extrabold text-[29px] leading-[41px] ${headingText}`}>
              {kpi.value}
            </p>
            <p className="font-sans font-semibold text-[11px] text-[#10b981]">
              {kpi.note}
            </p>
          </div>
        ))}
      </div>

      {/* Analytics */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-[14px]">
        <div className={`xl:col-span-7 border rounded-[16px] p-[18px] flex flex-col gap-[12px] ${cardClass}`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className={`font-display font-extrabold text-[20px] ${headingText}`}>
              Class performance
            </h2>
            <button
              type="button"
              onClick={() => setActiveOverlay('period')}
              className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
            >
              {period} ⌄
            </button>
          </div>

          <img
            src={teacherWeeklyChart}
            alt="Weekly class performance trend"
            width={590}
            height={166}
            className="w-full max-w-[590px] h-auto block"
          />

          <div className={`flex items-center justify-between font-mono text-[11px] ${mutedText}`}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
        </div>

        <div className={`xl:col-span-5 border rounded-[16px] p-[18px] flex flex-col gap-[12px] ${cardClass}`}>
          <h2 className={`font-display font-extrabold text-[20px] ${headingText}`}>
            Weak topic analysis
          </h2>

          {WEAK_TOPICS.map((t) => (
            <div key={t.name} className="flex flex-col gap-[6px]">
              <div className="flex items-center justify-between">
                <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
                  {t.name}
                </span>
                <span className={`font-mono text-[11px] ${mutedText}`}>
                  {t.pct}%
                </span>
              </div>
              <div
                className={`w-full h-[6px] rounded-[5px] overflow-hidden ${
                  darkMode ? 'bg-[#272950]' : 'bg-[#eeedff]'
                }`}
              >
                <div
                  className={`${t.color} h-full rounded-[5px]`}
                  style={{ width: `${t.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Student Progress Table */}
      <div className={`border rounded-[16px] p-[18px] flex flex-col gap-[12px] ${cardClass}`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className={`font-display font-extrabold text-[20px] ${headingText}`}>
            Student progress
          </h2>
          <button
            type="button"
            onClick={() => navigate('evaluator', 'teacher')}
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
              <span>Student</span>
              <span>Class</span>
              <span>Score</span>
              <span>Support status</span>
            </div>

            {STUDENT_PROGRESS.map((s, idx) => (
              <div
                key={s.name}
                className={`grid grid-cols-4 gap-2 p-[10px] rounded-[7px] font-sans text-[12px] ${
                  idx % 2 === 1 ? (darkMode ? 'bg-[#1c1e40]' : 'bg-[#fafbfe]') : ''
                }`}
              >
                <span className={`font-semibold ${headingText}`}>{s.name}</span>
                <span className={headingText}>{s.className}</span>
                <span className={headingText}>{s.score}</span>
                <span
                  className={
                    s.status === 'Needs support'
                      ? 'text-[#875812] dark:text-[#eaa74a] font-medium'
                      : 'text-[#167052] dark:text-[#10b981] font-medium'
                  }
                >
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommended Next Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-[12px]">
        <div className={`border rounded-[16px] p-[18px] flex flex-col items-start gap-[12px] ${cardClass}`}>
          <p className="font-mono text-[10px] leading-[14px] text-[#4549c3]">
            UPCOMING EXAMINATION
          </p>
          <h3 className={`font-display font-extrabold text-[17px] leading-[24px] ${headingText}`}>
            Python Foundations
          </h3>
          <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
            Friday · Grade 10
          </p>
          <button
            type="button"
            onClick={() => navigate('generator', 'teacher')}
            className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
          >
            View details →
          </button>
        </div>

        <div className={`border rounded-[16px] p-[18px] flex flex-col items-start gap-[12px] ${cardClass}`}>
          <p className="font-mono text-[10px] leading-[14px] text-[#4549c3]">
            RECENT EXAMINATION ACTIVITY
          </p>
          <h3 className={`font-display font-extrabold text-[17px] leading-[24px] ${headingText}`}>
            Algorithms — Unit 2
          </h3>
          <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
            18 submissions evaluated
          </p>
          <button
            type="button"
            onClick={() => navigate('results', 'teacher')}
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
          <p className="font-mono text-[10px] leading-[14px] text-[#4549c3]">
            AI TEACHING RECOMMENDATIONS
          </p>
          <h3 className={`font-display font-extrabold text-[17px] leading-[24px] ${headingText}`}>
            Review recursion with 10A
          </h3>
          <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
            Use a call-stack trace before independent practice.
          </p>
          <button
            type="button"
            onClick={() => navigate('weakness', 'teacher')}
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
