import { useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';

const INITIAL_EXAMS = [
  { title: 'Python Foundations', classCode: 'CS 10A', date: 'Dec 18, 2026', submissions: '—', status: 'Scheduled' },
  { title: 'Integration Practice', classCode: 'MATH 10A', date: 'Dec 16, 2026', submissions: '—', status: 'Scheduled' },
  { title: 'Algorithms — Unit 2', classCode: 'CS 10A', date: 'Dec 14, 2026', submissions: '18 evaluated', status: 'In review' },
  { title: 'Forces and Motion', classCode: 'PHY 10A', date: 'Dec 11, 2026', submissions: '32 / 32', status: 'Evaluated' },
  { title: 'Conditional Statements', classCode: 'CS 10B', date: 'Dec 10, 2026', submissions: '32 / 32', status: 'Evaluated' },
  { title: 'Writing Assessment', classCode: 'ENG 10A', date: 'Not set', submissions: '—', status: 'Draft' },
];

const UPCOMING = [
  { day: 'DEC 16', title: 'Integration Practice', meta: 'MATH 10A · 10:00 AM' },
  { day: 'DEC 18', title: 'Python Foundations', meta: 'CS 10A · 9:00 AM' },
];

export default function AdminExaminations() {
  const { darkMode, navigate, showToast } = useApp();
  const [exams, setExams] = useState(INITIAL_EXAMS);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All statuses');

  const filtered = exams.filter((ex) => {
    const matchesStatus = statusFilter === 'All statuses' || ex.status === statusFilter;
    const matchesQ =
      !query.trim() ||
      ex.title.toLowerCase().includes(query.trim().toLowerCase()) ||
      ex.classCode.toLowerCase().includes(query.trim().toLowerCase());
    return matchesStatus && matchesQ;
  });

  const cardClass = darkMode
    ? 'bg-[#171832] border-[#303256]'
    : 'bg-white border-[#e3e8f0]';
  const headingText = darkMode ? 'text-[#f8f9ff]' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#a8b5d5]' : 'text-[#52647d]';
  const accentText = darkMode ? 'text-[#bfc2ff]' : 'text-[#4549c3]';
  const controlClass = darkMode
    ? 'bg-[#26284b] text-[#bfc2ff] placeholder:text-[#bfc2ff]/70'
    : 'bg-[#eeedff] text-[#4549c3] placeholder:text-[#4549c3]/70';
  const dividerClass = darkMode ? 'border-[#303256]' : 'border-[#e3e8f0]';
  const tableHeaderClass = darkMode
    ? 'bg-[#222443] text-[#bfc2ff]'
    : 'bg-[#f5f7fb] text-[#52647d]';

  const statusBadgeClass = (status) => {
    if (status === 'Evaluated') {
      return darkMode ? 'bg-[#183c3d] text-[#76e5c2]' : 'bg-[#e8f8ef] text-[#167052]';
    }
    if (status === 'In review') {
      return darkMode ? 'bg-[#432e2d] text-[#f4ce8a]' : 'bg-[#fff5db] text-[#8a590b]';
    }
    if (status === 'Scheduled') {
      return darkMode ? 'bg-[#26284b] text-[#bfc2ff]' : 'bg-[#eeedff] text-[#4549c3]';
    }
    return darkMode ? 'bg-[#232542] text-[#a8b5d5]' : 'bg-[#edf1f6] text-[#52647d]';
  };

  const handleCreateExam = () => {
    setExams((prev) => [
      {
        title: `Midterm Assessment ${prev.length + 1}`,
        classCode: 'CS 10A',
        date: 'Dec 22, 2026',
        submissions: '—',
        status: 'Scheduled',
      },
      ...prev,
    ]);
    showToast('New examination scheduled');
  };

  return (
    <WorkspaceLayout
      workspace="admin"
      breadcrumb="Admin workspace   /   Examinations"
    >
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-[5px]">
          <p className={`font-mono text-[11px] leading-[16px] whitespace-pre ${accentText}`}>
            {'ADMIN WORKSPACE  /  EXAMINATIONS'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[37px] leading-[1.3] ${headingText}`}>
            Examinations
          </h1>
          <p className={`font-sans text-[14px] leading-[21px] ${mutedText}`}>
            Review scheduled exams, submission counts, and evaluation status.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateExam}
          className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] text-white transition-colors"
        >
          + Create examination
        </button>
      </div>

      {/* 3 Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px]">
        {[
          { label: 'Total examinations', value: '1,372', note: '↑ 16.8% this term' },
          { label: 'Scheduled in this view', value: '2', note: 'Dec 16–18' },
          { label: 'In review in this view', value: '1', note: 'Evaluation in progress' },
        ].map((m) => (
          <div
            key={m.label}
            className={`border rounded-[16px] px-[16px] py-[13px] flex flex-col gap-[5px] ${cardClass}`}
          >
            <p className={`font-sans font-semibold text-[11px] leading-[16px] ${mutedText}`}>
              {m.label}
            </p>
            <p className={`font-display font-extrabold text-[27px] leading-[34px] ${headingText}`}>
              {m.value}
            </p>
            <p className="font-sans text-[11px] leading-[16px] text-[#167052] dark:text-[#76e5c2]">
              {m.note}
            </p>
          </div>
        ))}
      </div>

      {/* Examination Directory Table */}
      <div className={`border rounded-[16px] overflow-hidden flex flex-col w-full ${cardClass}`}>
        <div className="px-[16px] py-[12px] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-[2px]">
            <h2 className={`font-display font-extrabold text-[20px] leading-[27px] ${headingText}`}>
              Examination directory
            </h2>
            <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
              See submissions and evaluation status by examination.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-[8px]">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="⌕  Search exams"
              aria-label="Search examinations"
              className={`px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] outline-none ${controlClass}`}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter examinations by status"
              className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] outline-none ${controlClass}`}
            >
              <option value="All statuses">All statuses</option>
              <option value="Scheduled">Scheduled</option>
              <option value="In review">In review</option>
              <option value="Evaluated">Evaluated</option>
              <option value="Draft">Draft</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[700px]">
            <div className={`grid grid-cols-12 gap-2 px-[16px] py-[8px] font-sans font-semibold text-[12px] ${tableHeaderClass}`}>
              <span className="col-span-3">Examination</span>
              <span className="col-span-2">Class</span>
              <span className="col-span-2">Exam date</span>
              <span className="col-span-2">Submissions</span>
              <span className="col-span-2">Status</span>
              <span className="col-span-1 text-right">Action</span>
            </div>

            {filtered.map((ex) => (
              <div
                key={`${ex.title}-${ex.classCode}`}
                className={`grid grid-cols-12 items-center gap-2 px-[16px] py-[10px] border-t ${dividerClass}`}
              >
                <span className={`col-span-3 font-sans font-semibold text-[13px] ${headingText}`}>
                  {ex.title}
                </span>
                <span className={`col-span-2 font-sans text-[13px] ${mutedText}`}>
                  {ex.classCode}
                </span>
                <span className={`col-span-2 font-sans text-[13px] ${mutedText}`}>
                  {ex.date}
                </span>
                <span className={`col-span-2 font-sans text-[13px] ${mutedText}`}>
                  {ex.submissions}
                </span>
                <div className="col-span-2">
                  <span className={`inline-block px-[10px] py-[6px] rounded-[8px] font-sans font-semibold text-[12px] ${statusBadgeClass(ex.status)}`}>
                    {ex.status}
                  </span>
                </div>
                <div className="col-span-1 text-right">
                  <button
                    type="button"
                    onClick={() => navigate('results', 'admin')}
                    className={`cursor-pointer font-sans font-semibold text-[12px] hover:underline whitespace-nowrap ${accentText}`}
                  >
                    View exam →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`border-t px-[16px] py-[8px] flex items-center justify-between ${dividerClass}`}>
          <p className={`font-sans text-[12px] ${mutedText}`}>
            Showing 1–{filtered.length} of 1,372 examinations
          </p>
          <button
            type="button"
            onClick={() => showToast('Loaded next page of examinations')}
            className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] ${controlClass}`}
          >
            Next →
          </button>
        </div>
      </div>

      {/* Upcoming Examinations */}
      <div className="flex flex-col gap-[10px] w-full">
        <h2 className={`font-display font-extrabold text-[20px] leading-[27px] ${headingText}`}>
          Upcoming examinations
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
          {UPCOMING.map((item) => (
            <div
              key={item.title}
              className={`border rounded-[16px] px-[14px] py-[12px] flex items-center gap-[12px] ${cardClass}`}
            >
              <span className={`px-[10px] py-[7px] rounded-[8px] font-mono text-[11px] leading-[16px] shrink-0 ${controlClass}`}>
                {item.day}
              </span>
              <div className="flex flex-col gap-[2px]">
                <p className={`font-sans font-semibold text-[14px] leading-[20px] ${headingText}`}>
                  {item.title}
                </p>
                <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
                  {item.meta}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </WorkspaceLayout>
  );
}
