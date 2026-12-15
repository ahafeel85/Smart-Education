import { useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';

const INITIAL_ROSTER = [
  { name: 'Alex Morgan', classCode: 'CS 10A', score: 86, status: 'On track' },
  { name: 'Priya Shah', classCode: 'CS 10B', score: 92, status: 'On track' },
  { name: 'Noah Brooks', classCode: 'CS 10A', score: 61, status: 'Needs support' },
  { name: 'Sofia Nguyen', classCode: 'MATH 10A', score: 88, status: 'On track' },
  { name: 'Jordan Lee', classCode: 'PHY 10A', score: 79, status: 'On track' },
  { name: 'Amira Hassan', classCode: 'MATH 10A', score: 67, status: 'Needs support' },
  { name: 'Lucas Chen', classCode: 'CS 10B', score: 90, status: 'On track' },
  { name: 'Isabel Rivera', classCode: 'PHY 10A', score: 83, status: 'On track' },
];

export default function TeacherStudents() {
  const { darkMode, navigate, showToast } = useApp();
  const [roster, setRoster] = useState(INITIAL_ROSTER);
  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState('All classes');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [page, setPage] = useState(1);

  const filtered = roster.filter((s) => {
    const matchesClass = classFilter === 'All classes' || s.classCode === classFilter;
    const matchesStatus = statusFilter === 'All statuses' || s.status === statusFilter;
    const matchesQuery =
      !query.trim() ||
      s.name.toLowerCase().includes(query.trim().toLowerCase()) ||
      s.classCode.toLowerCase().includes(query.trim().toLowerCase());
    return matchesClass && matchesStatus && matchesQuery;
  });

  const cardClass = darkMode
    ? 'bg-[#171832] border-[#303256]'
    : 'bg-white border-[#e3e8f0]';
  const headingText = darkMode ? 'text-[#f8f9ff]' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#a8b5d5]' : 'text-[#64748b]';
  const accentText = darkMode ? 'text-[#bfc2ff]' : 'text-[#4549c3]';
  const controlClass = darkMode
    ? 'bg-[#26284b] text-[#bfc2ff] placeholder:text-[#bfc2ff]/70'
    : 'bg-[#eeedff] text-[#4549c3] placeholder:text-[#4549c3]/70';
  const dividerClass = darkMode ? 'border-[#303256]' : 'border-[#e3e8f0]';

  const handleAddStudent = () => {
    const nextIdx = roster.length + 1;
    setRoster((prev) => [
      {
        name: `New Student ${nextIdx}`,
        classCode: 'CS 10A',
        score: 80,
        status: 'On track',
      },
      ...prev,
    ]);
    showToast('Student added to CS 10A roster');
  };

  return (
    <WorkspaceLayout
      workspace="teacher"
      breadcrumb="Teacher workspace   /   Students"
    >
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-[5px]">
          <p className={`font-mono text-[11px] leading-[16px] whitespace-pre ${darkMode ? 'text-[#a5a5ff]' : 'text-[#4549c3]'}`}>
            {'TEACHER WORKSPACE  /  STUDENTS'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[37px] leading-[1.3] ${headingText}`}>
            Students
          </h1>
          <p className={`font-sans text-[14px] leading-[21px] ${mutedText}`}>
            Find students, review their latest scores, and see who needs support.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddStudent}
          className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] text-white transition-colors"
        >
          + Add student
        </button>
      </div>

      {/* Roster Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
        <div className={`border rounded-[16px] px-[17px] py-[15px] flex items-center gap-[16px] ${cardClass}`}>
          <p className={`font-display font-extrabold text-[29px] leading-[38px] ${headingText}`}>
            128
          </p>
          <div className="flex flex-col gap-[2px]">
            <p className={`font-mono text-[10px] leading-[14px] ${accentText}`}>
              TOTAL STUDENTS
            </p>
            <p className={`font-sans text-[12px] leading-[18px] ${mutedText}`}>
              Students across all classes
            </p>
          </div>
        </div>

        <div className={`border rounded-[16px] px-[17px] py-[15px] flex items-center gap-[16px] ${cardClass}`}>
          <p className={`font-display font-extrabold text-[29px] leading-[38px] ${headingText}`}>
            4
          </p>
          <div className="flex flex-col gap-[2px]">
            <p className={`font-mono text-[10px] leading-[14px] ${accentText}`}>
              ACTIVE COHORTS
            </p>
            <p className={`font-sans text-[12px] leading-[18px] ${mutedText}`}>
              Computer science, mathematics, and physics
            </p>
          </div>
        </div>
      </div>

      {/* Student Roster Table Card */}
      <div className={`border rounded-[16px] overflow-hidden flex flex-col w-full ${cardClass}`}>
        <div className="p-[16px] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-[2px]">
            <h2 className={`font-display font-extrabold text-[21px] leading-[28px] ${headingText}`}>
              Student roster
            </h2>
            <p className={`font-sans text-[12px] leading-[18px] ${mutedText}`}>
              128 students
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-[8px]">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="⌕  Search students"
              aria-label="Search students"
              className={`px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] outline-none ${controlClass}`}
            />
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              aria-label="Filter by class"
              className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] outline-none ${controlClass}`}
            >
              <option value="All classes">All classes</option>
              <option value="CS 10A">CS 10A</option>
              <option value="CS 10B">CS 10B</option>
              <option value="MATH 10A">MATH 10A</option>
              <option value="PHY 10A">PHY 10A</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by support status"
              className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] outline-none ${controlClass}`}
            >
              <option value="All statuses">Support status</option>
              <option value="On track">On track</option>
              <option value="Needs support">Needs support</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            <div
              className={`grid grid-cols-12 gap-2 px-[16px] py-[10px] font-sans font-semibold text-[12px] leading-[17px] ${
                darkMode
                  ? 'bg-[#222443] text-[#bfc2ff]'
                  : 'bg-[#f1f4fa] text-[#64748b]'
              }`}
            >
              <span className="col-span-3">Student</span>
              <span className="col-span-2">Class</span>
              <span className="col-span-2">Latest score</span>
              <span className="col-span-3">Support status</span>
              <span className="col-span-2">Action</span>
            </div>

            {filtered.map((student) => {
              const needsSupport = student.status === 'Needs support';
              return (
                <div
                  key={`${student.name}-${student.classCode}`}
                  className={`grid grid-cols-12 items-center gap-2 px-[16px] py-[10px] border-t ${dividerClass}`}
                >
                  <span className={`col-span-3 font-sans font-semibold text-[13px] ${headingText}`}>
                    {student.name}
                  </span>
                  <span className={`col-span-2 font-sans text-[12px] ${mutedText}`}>
                    {student.classCode}
                  </span>
                  <span className={`col-span-2 font-sans font-semibold text-[13px] ${headingText}`}>
                    {student.score}%
                  </span>
                  <div className="col-span-3">
                    <span
                      className={`inline-block px-[12px] py-[7px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] ${
                        needsSupport
                          ? darkMode
                            ? 'bg-[#432e2d] text-[#f4ce8a]'
                            : 'bg-[#fff5db] text-[#8a590b]'
                          : darkMode
                            ? 'bg-[#183c3d] text-[#76e5c2]'
                            : 'bg-[#e8f8ef] text-[#167052]'
                      }`}
                    >
                      {student.status}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <button
                      type="button"
                      onClick={() => navigate('weakness', 'teacher')}
                      className={`cursor-pointer font-sans font-semibold text-[12px] leading-[18px] hover:underline ${accentText}`}
                    >
                      View profile →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pagination */}
        <div className={`border-t px-[16px] py-[10px] flex flex-wrap items-center justify-between gap-3 ${dividerClass}`}>
          <p className={`font-sans text-[12px] leading-[18px] ${mutedText}`}>
            Showing 1–{filtered.length} of 128 students
          </p>
          <div className="flex items-center gap-[8px]">
            <span className={`font-sans text-[12px] leading-[18px] ${mutedText}`}>
              Page {page} of 16
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => (p < 16 ? p + 1 : 1))}
              className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] ${controlClass}`}
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
