import { useEffect, useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { dashboardService } from '../services/dashboardService';

const INITIAL_COURSES = [
  { title: 'Python Foundations', subject: 'Computer Science', level: 'Grade 10', status: 'Published' },
  { title: 'Calculus Foundations', subject: 'Mathematics', level: 'Grade 10', status: 'Published' },
  { title: 'Forces and Motion', subject: 'Physics', level: 'Grade 10', status: 'Published' },
  { title: 'English Composition', subject: 'English', level: 'Grade 10', status: 'Published' },
];

const INITIAL_CLASSES = [
  { code: 'CS 10A', course: 'Python Foundations', students: 34, status: 'Active' },
  { code: 'CS 10B', course: 'Python Foundations', students: 32, status: 'Active' },
  { code: 'MATH 10A', course: 'Calculus Foundations', students: 30, status: 'Active' },
  { code: 'PHY 10A', course: 'Forces and Motion', students: 32, status: 'Active' },
];

export default function AdminCoursesClasses() {
  const { darkMode, isAuthenticated, navigate, showToast } = useApp();
  const [courses, setCourses] = useState(INITIAL_COURSES);
  const [classes, setClasses] = useState(INITIAL_CLASSES);
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All subjects');

  useEffect(() => {
    if (!isAuthenticated) return;
    dashboardService
      .getAdminCourses()
      .then((data) => {
        if (Array.isArray(data?.courses) && data.courses.length > 0) {
          setCourses(
            data.courses.map((c) => ({
              title: c.title,
              subject: c.subject || 'General',
              level: c.academic_level || 'Grade 10',
              status: 'Published',
            })),
          );
        }
        if (Array.isArray(data?.classes) && data.classes.length > 0) {
          setClasses(
            data.classes.map((cls) => ({
              code: cls.name || cls.id,
              course: cls.grade || 'Assigned Course',
              students: cls.student_count ?? 0,
              status: 'Active',
            })),
          );
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const filteredCourses = courses.filter((c) => {
    const matchesSubj = subjectFilter === 'All subjects' || c.subject === subjectFilter;
    const matchesQ =
      !query.trim() ||
      c.title.toLowerCase().includes(query.trim().toLowerCase()) ||
      c.subject.toLowerCase().includes(query.trim().toLowerCase());
    return matchesSubj && matchesQ;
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
  const successBadge = darkMode
    ? 'bg-[#183c3d] text-[#76e5c2]'
    : 'bg-[#e8f8ef] text-[#167052]';

  const handleCreateCourse = async () => {
    const title = `Data Structures ${courses.length + 1}`;
    if (isAuthenticated) {
      try {
        await dashboardService.createAdminCourse({
          title,
          academic_level: 'Grade 11',
        });
      } catch (err) {
        showToast(err?.message || 'Could not save course to backend.');
        return;
      }
    }
    setCourses((prev) => [
      {
        title,
        subject: 'Computer Science',
        level: 'Grade 11',
        status: 'Published',
      },
      ...prev,
    ]);
    showToast('New course published to catalog');
  };

  const handleCreateClass = () => {
    setClasses((prev) => [
      ...prev,
      {
        code: `CS 11${String.fromCharCode(64 + prev.length)}`,
        course: 'Python Foundations',
        students: 28,
        status: 'Active',
      },
    ]);
    showToast('New class cohort created');
  };

  return (
    <WorkspaceLayout
      workspace="admin"
      breadcrumb="Admin workspace   /   Courses & Classes"
    >
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-[5px]">
          <p className={`font-mono text-[11px] leading-[16px] whitespace-pre ${accentText}`}>
            {'ADMIN WORKSPACE  /  COURSES & CLASSES'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[37px] leading-[1.3] ${headingText}`}>
            Courses & Classes
          </h1>
          <p className={`font-sans text-[14px] leading-[21px] ${mutedText}`}>
            Manage the course catalog and the classes assigned to each course.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateCourse}
          className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] text-white transition-colors"
        >
          + Create course
        </button>
      </div>

      {/* 3 Overview Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px]">
        {[
          { label: 'Total courses', value: '64', note: '8 added this month' },
          { label: 'Total students', value: '2,480', note: '↑ 12.4% this term' },
          { label: 'Total teachers', value: '186', note: '↑ 18 this term' },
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

      {/* Course Catalog Table */}
      <div className={`border rounded-[16px] overflow-hidden flex flex-col w-full ${cardClass}`}>
        <div className="px-[16px] py-[12px] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-[2px]">
            <h2 className={`font-display font-extrabold text-[20px] leading-[27px] ${headingText}`}>
              Course catalog
            </h2>
            <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
              Browse published courses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-[8px]">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="⌕  Search courses"
              aria-label="Search courses"
              className={`px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] outline-none ${controlClass}`}
            />
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter courses by subject"
              className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] outline-none ${controlClass}`}
            >
              <option value="All subjects">All subjects</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Physics">Physics</option>
              <option value="English">English</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            <div className={`grid grid-cols-12 gap-2 px-[16px] py-[8px] font-sans font-semibold text-[12px] ${tableHeaderClass}`}>
              <span className="col-span-4">Course</span>
              <span className="col-span-3">Subject</span>
              <span className="col-span-2">Level</span>
              <span className="col-span-1">Status</span>
              <span className="col-span-2 text-right">Action</span>
            </div>

            {filteredCourses.map((course) => (
              <div
                key={course.title}
                className={`grid grid-cols-12 items-center gap-2 px-[16px] py-[10px] border-t ${dividerClass}`}
              >
                <span className={`col-span-4 font-sans font-semibold text-[13px] ${headingText}`}>
                  {course.title}
                </span>
                <span className={`col-span-3 font-sans text-[13px] ${mutedText}`}>
                  {course.subject}
                </span>
                <span className={`col-span-2 font-sans text-[13px] ${mutedText}`}>
                  {course.level}
                </span>
                <div className="col-span-1">
                  <span className={`inline-block px-[10px] py-[6px] rounded-[8px] font-sans font-semibold text-[12px] ${successBadge}`}>
                    {course.status}
                  </span>
                </div>
                <div className="col-span-2 text-right">
                  <button
                    type="button"
                    onClick={() => navigate('courses', 'student')}
                    className={`cursor-pointer font-sans font-semibold text-[12px] hover:underline ${accentText}`}
                  >
                    View course →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`border-t px-[16px] py-[8px] flex items-center justify-between ${dividerClass}`}>
          <p className={`font-sans text-[12px] ${mutedText}`}>
            Showing 1–{filteredCourses.length} of 64 courses
          </p>
          <button
            type="button"
            onClick={() => showToast('Loaded next page of courses')}
            className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] ${controlClass}`}
          >
            Next →
          </button>
        </div>
      </div>

      {/* Class Directory Table */}
      <div className={`border rounded-[16px] overflow-hidden flex flex-col w-full ${cardClass}`}>
        <div className="px-[16px] py-[12px] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-[2px]">
            <h2 className={`font-display font-extrabold text-[20px] leading-[27px] ${headingText}`}>
              Class directory
            </h2>
            <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
              Sample cohorts from the course catalog.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCreateClass}
            className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] ${controlClass}`}
          >
            + Create class
          </button>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            <div className={`grid grid-cols-12 gap-2 px-[16px] py-[8px] font-sans font-semibold text-[12px] ${tableHeaderClass}`}>
              <span className="col-span-3">Class</span>
              <span className="col-span-4">Course</span>
              <span className="col-span-2">Students</span>
              <span className="col-span-1">Status</span>
              <span className="col-span-2 text-right">Action</span>
            </div>

            {classes.map((cls) => (
              <div
                key={cls.code}
                className={`grid grid-cols-12 items-center gap-2 px-[16px] py-[10px] border-t ${dividerClass}`}
              >
                <span className={`col-span-3 font-sans font-semibold text-[13px] ${headingText}`}>
                  {cls.code}
                </span>
                <span className={`col-span-4 font-sans text-[13px] ${mutedText}`}>
                  {cls.course}
                </span>
                <span className={`col-span-2 font-sans text-[13px] ${mutedText}`}>
                  {cls.students}
                </span>
                <div className="col-span-1">
                  <span className={`inline-block px-[10px] py-[6px] rounded-[8px] font-sans font-semibold text-[12px] ${successBadge}`}>
                    {cls.status}
                  </span>
                </div>
                <div className="col-span-2 text-right">
                  <button
                    type="button"
                    onClick={() => navigate('classes', 'teacher')}
                    className={`cursor-pointer font-sans font-semibold text-[12px] hover:underline ${accentText}`}
                  >
                    View class →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
