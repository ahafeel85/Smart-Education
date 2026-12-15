import { useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';

const INITIAL_CLASSES = [
  {
    code: 'CS 10A',
    subject: 'Computer Science',
    students: 34,
    avgScore: 84,
    status: 'Active',
  },
  {
    code: 'CS 10B',
    subject: 'Computer Science',
    students: 32,
    avgScore: 86,
    status: 'Active',
  },
  {
    code: 'MATH 10A',
    subject: 'Mathematics',
    students: 30,
    avgScore: 78,
    status: 'Active',
  },
  {
    code: 'PHY 10A',
    subject: 'Physics',
    students: 32,
    avgScore: 80,
    status: 'Active',
  },
];

const TODAY_SESSIONS = [
  { time: '09:00–09:50', title: 'Recursion review', cohort: 'CS 10A' },
  { time: '11:00–11:50', title: 'Integration practice', cohort: 'MATH 10A' },
];

export default function TeacherClasses() {
  const { darkMode, navigate, showToast } = useApp();
  const [classes, setClasses] = useState(INITIAL_CLASSES);
  const [subjectFilter, setSubjectFilter] = useState('All subjects');

  const filtered =
    subjectFilter === 'All subjects'
      ? classes
      : classes.filter((c) => c.subject === subjectFilter);

  const totalStudents = classes.reduce((sum, c) => sum + c.students, 0);

  const cardClass = darkMode
    ? 'bg-[#171832] border-[#303256]'
    : 'bg-white border-[#e3e8f0]';
  const headingText = darkMode ? 'text-[#f8f9ff]' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#a8b5d5]' : 'text-[#64748b]';
  const accentText = darkMode ? 'text-[#bfc2ff]' : 'text-[#4549c3]';
  const pillBtn = darkMode
    ? 'bg-[#26284b] hover:bg-[#323562] text-[#bfc2ff]'
    : 'bg-[#eeedff] hover:bg-[#e1dfff] text-[#4549c3]';
  const activeBadge = darkMode
    ? 'bg-[#183c3d] text-[#76e5c2]'
    : 'bg-[#e8f8ef] text-[#167052]';

  const handleCreateClass = () => {
    const nextNum = classes.length + 1;
    setClasses((prev) => [
      ...prev,
      {
        code: `CS 10${String.fromCharCode(64 + nextNum)}`,
        subject: 'Computer Science',
        students: 28,
        avgScore: 81,
        status: 'Active',
      },
    ]);
    showToast('New cohort created');
  };

  return (
    <WorkspaceLayout
      workspace="teacher"
      breadcrumb="Teacher workspace   /   My Classes"
    >
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-[5px]">
          <p className={`font-mono text-[11px] leading-[16px] whitespace-pre ${darkMode ? 'text-[#a5a5ff]' : 'text-[#4549c3]'}`}>
            {'TEACHER WORKSPACE  /  CLASSES'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[37px] leading-[1.3] ${headingText}`}>
            My Classes
          </h1>
          <p className={`font-sans text-[14px] leading-[21px] ${mutedText}`}>
            View your cohorts, check class progress, and see what’s coming up.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateClass}
          className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] text-white transition-colors"
        >
          + Create class
        </button>
      </div>

      {/* Class Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px]">
        <div className={`border rounded-[16px] px-[16px] py-[12px] flex flex-col gap-[5px] ${cardClass}`}>
          <p className={`font-mono text-[10px] leading-[14px] ${mutedText}`}>
            ACTIVE CLASSES
          </p>
          <p className={`font-display font-extrabold text-[27px] leading-[33px] ${headingText}`}>
            {classes.length}
          </p>
          <p className={`font-sans text-[11px] leading-[16px] ${mutedText}`}>
            Across {classes.length} cohorts
          </p>
        </div>

        <div className={`border rounded-[16px] px-[16px] py-[12px] flex flex-col gap-[5px] ${cardClass}`}>
          <p className={`font-mono text-[10px] leading-[14px] ${mutedText}`}>
            TOTAL STUDENTS
          </p>
          <p className={`font-display font-extrabold text-[27px] leading-[33px] ${headingText}`}>
            {totalStudents}
          </p>
          <p className={`font-sans text-[11px] leading-[16px] ${mutedText}`}>
            Across all classes
          </p>
        </div>

        <div className={`border rounded-[16px] px-[16px] py-[12px] flex flex-col gap-[5px] ${cardClass}`}>
          <p className={`font-mono text-[10px] leading-[14px] ${mutedText}`}>
            TODAY’S SESSIONS
          </p>
          <p className={`font-display font-extrabold text-[27px] leading-[33px] ${headingText}`}>
            {TODAY_SESSIONS.length}
          </p>
          <p className={`font-sans text-[11px] leading-[16px] ${mutedText}`}>
            Monday schedule
          </p>
        </div>
      </div>

      {/* Active Classes Directory */}
      <div className="flex flex-col gap-[12px] w-full">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-[2px]">
            <h2 className={`font-display font-extrabold text-[22px] leading-[29px] ${headingText}`}>
              Active classes
            </h2>
            <p className={`font-sans text-[12px] leading-[18px] ${mutedText}`}>
              {filtered.length} {filtered.length === 1 ? 'class' : 'classes'}
            </p>
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter classes by subject"
            className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] outline-none ${pillBtn}`}
          >
            <option value="All subjects">All subjects</option>
            <option value="Computer Science">Computer Science</option>
            <option value="Mathematics">Mathematics</option>
            <option value="Physics">Physics</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
          {filtered.map((cls) => (
            <article
              key={cls.code}
              className={`border rounded-[16px] px-[16px] py-[14px] flex flex-col gap-[10px] ${cardClass}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col gap-[3px]">
                  <span className={`font-mono text-[10px] leading-[14px] ${accentText}`}>
                    {cls.code}
                  </span>
                  <h3 className={`font-display font-extrabold text-[18px] leading-[24px] ${headingText}`}>
                    {cls.subject}
                  </h3>
                </div>
                <span className={`px-[8px] py-[4px] rounded-[6px] font-sans font-semibold text-[11px] leading-[16px] ${activeBadge}`}>
                  {cls.status}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-[10px] font-sans text-[12px] leading-[17px]">
                  <span className={`font-semibold ${mutedText}`}>
                    {cls.students} students
                  </span>
                  <span className={mutedText}>·</span>
                  <span className={`font-semibold ${accentText}`}>
                    {cls.avgScore}% avg. score
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('students', 'teacher')}
                  className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] transition-colors ${pillBtn}`}
                >
                  View class →
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Today's Sessions */}
      <div className="flex flex-col gap-[10px] w-full">
        <h2 className={`font-display font-extrabold text-[21px] leading-[28px] ${headingText}`}>
          Today’s sessions
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
          {TODAY_SESSIONS.map((session) => (
            <div
              key={session.time}
              className={`border rounded-[16px] px-[14px] py-[11px] flex items-center gap-[12px] ${cardClass}`}
            >
              <span
                className={`px-[8px] py-[5px] rounded-[6px] font-mono text-[11px] leading-[16px] shrink-0 ${
                  darkMode
                    ? 'bg-[#26284b] text-[#bfc2ff]'
                    : 'bg-[#eeedff] text-[#4549c3]'
                }`}
              >
                {session.time}
              </span>
              <div className="flex flex-col gap-[2px]">
                <p className={`font-sans font-semibold text-[13px] leading-[18px] ${headingText}`}>
                  {session.title}
                </p>
                <p className={`font-sans text-[11px] leading-[16px] ${mutedText}`}>
                  {session.cohort}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </WorkspaceLayout>
  );
}
