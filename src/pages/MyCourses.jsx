import { useEffect, useMemo, useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { lmsService } from '../services/lmsService';

export default function MyCourses() {
  const { darkMode, isAuthenticated, navigate, setActiveCourseId, showToast } = useApp();
  const [categories, setCategories] = useState([]);
  const [courses, setCourses] = useState([]);
  const [myLearning, setMyLearning] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [tab, setTab] = useState('all'); // 'all' | 'enrolled' | 'featured'
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [enrollingId, setEnrollingId] = useState(null);

  const loadCatalog = async () => {
    setLoading(true);
    setError('');
    try {
      const [categoryResult, courseResult, learningResult] = await Promise.allSettled([
        lmsService.listCategories(),
        lmsService.listCourses({
          search: query.trim() || undefined,
          category_id: categoryFilter || undefined,
          difficulty: difficultyFilter || undefined,
          sort: sortBy,
          featured: tab === 'featured',
          enrolled: tab === 'enrolled',
        }),
        lmsService.getMyLearning(),
      ]);
      if (courseResult.status === 'rejected') throw courseResult.reason;
      setCategories(categoryResult.status === 'fulfilled' && Array.isArray(categoryResult.value) ? categoryResult.value : []);
      setCourses(Array.isArray(courseResult.value) ? courseResult.value : []);
      setMyLearning(learningResult.status === 'fulfilled' ? learningResult.value : null);
    } catch (err) {
      setError(
        err?.message ||
          'Sign in and run the FastAPI + Supabase backend to load the live LMS course catalog.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    loadCatalog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, tab, categoryFilter, difficultyFilter, sortBy]);

  const displayedCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q) ||
        (c.category_name || '').toLowerCase().includes(q),
    );
  }, [courses, query]);

  const openCourse = (courseId) => {
    setActiveCourseId(courseId);
    navigate('course-player', 'student');
  };

  const handleEnrollOrOpen = async (course) => {
    if (course.is_enrolled) {
      openCourse(course.id);
      return;
    }
    setEnrollingId(course.id);
    try {
      await lmsService.enroll(course.id);
      showToast(`Enrolled in ${course.title}!`);
      openCourse(course.id);
    } catch (err) {
      showToast(err?.message || 'Could not enroll in course.');
    } finally {
      setEnrollingId(null);
    }
  };

  const continueCourse = myLearning?.continue_learning || null;

  const cardClass = darkMode
    ? 'bg-[#171835] border-[#272950]'
    : 'bg-white border-[#e1e7f0]';
  const headingText = darkMode ? 'text-white' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#9aa0c4]' : 'text-[#52617a]';
  const controlClass = darkMode
    ? 'bg-[#272950] text-[#bfc0ff] placeholder:text-[#9aa0c4]'
    : 'bg-[#eeedff] text-[#4549c3] placeholder:text-[#4549c3]';

  return (
    <WorkspaceLayout
      workspace="student"
      breadcrumb="Student workspace   /   LMS Courses"
    >
      {/* Page Introduction */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-[6px]">
          <p className="font-mono text-[11px] leading-[16px] text-[#4549c3] whitespace-pre">
            {'STUDENT WORKSPACE  /  EDUMIND LMS'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[38px] leading-[1.3] lg:leading-[50px] ${headingText}`}>
            Courses & Learning Catalog
          </h1>
          <p className={`font-sans text-[15px] leading-[22px] ${mutedText}`}>
            Discover structured courses, track lesson completion, take interactive quizzes, and earn verified certificates.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Courses' },
            { id: 'enrolled', label: `My Enrolled (${myLearning?.enrolled_courses?.length ?? 0})` },
            { id: 'featured', label: 'Featured' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`cursor-pointer px-3.5 py-2 rounded-[8px] font-sans font-semibold text-[12px] transition-colors ${
                tab === t.id ? 'bg-[#5b5fef] text-white' : controlClass
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Continue Learning Hero Card */}
      {continueCourse && (
        <div
          className="w-full rounded-[20px] p-6 md:px-[30px] md:py-[28px] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-[24px] lg:gap-[32px]"
          style={{
            backgroundImage:
              'linear-gradient(157.1deg, rgb(33, 26, 82) 7.63%, rgb(73, 58, 194) 83.97%)',
          }}
        >
          <div className="flex-1 flex flex-col items-start gap-[14px] min-w-0">
            <div className="flex items-center gap-[8px]">
              <span className="font-sans font-semibold text-[13px] leading-[17px] text-[#c4bcff]">
                ✦
              </span>
              <span className="font-mono text-[11px] leading-[16px] text-[#dcd8ff]">
                CONTINUE LEARNING
              </span>
            </div>

            <div className="flex flex-col gap-[6px]">
              <h2 className="font-display font-extrabold text-[26px] sm:text-[32px] leading-[1.25] text-white">
                {continueCourse.title}
              </h2>
              <p className="font-sans text-[14px] leading-[22px] text-[#e5e1ff]">
                {`${continueCourse.category_name}  ·  ${continueCourse.difficulty}  ·  ${continueCourse.instructor_name}`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => openCourse(continueCourse.id)}
              className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] text-white transition-colors"
            >
              Resume Course Player →
            </button>
          </div>

          <div className="w-full lg:w-[304px] shrink-0 bg-white/15 border border-white/25 rounded-[14px] px-[20px] py-[18px] flex flex-col gap-[12px]">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] leading-[16px] text-[#e5e1ff]">
                COURSE PROGRESS
              </span>
              <span className="font-display font-extrabold text-[29px] leading-[36px] text-white">
                {Math.round(continueCourse.student_progress || 0)}%
              </span>
            </div>

            <div className="w-full h-[7px] rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#c4bcff]"
                style={{ width: `${Math.round(continueCourse.student_progress || 0)}%` }}
              />
            </div>

            <p className="font-sans text-[13px] leading-[19px] text-[#e5e1ff]">
              {continueCourse.lesson_count || 0} lessons · {myLearning?.certificates?.length || 0} certificates earned
            </p>
          </div>
        </div>
      )}

      {/* Search, Category, Difficulty & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="⌕  Search courses, topics, or instructors"
            aria-label="Search courses"
            className={`px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] min-w-[220px] flex-1 max-w-[340px] outline-none focus:ring-2 focus:ring-[#5b5fef] ${controlClass}`}
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] outline-none ${controlClass}`}
          >
            <option value="">All 10 categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            aria-label="Filter by difficulty"
            className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] outline-none ${controlClass}`}
          >
            <option value="">All levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort courses"
            className={`cursor-pointer px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] outline-none ${controlClass}`}
          >
            <option value="featured">Sort: Featured</option>
            <option value="popular">Sort: Most Enrolled</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="newest">Sort: Recently Added</option>
          </select>
        </div>
      </div>

      {/* Catalog Grid */}
      {!isAuthenticated ? (
        <div className={`border rounded-[16px] p-8 text-center flex flex-col items-center gap-3 ${cardClass}`}>
          <p className={`font-sans text-[14px] ${mutedText}`}>
            Sign in with your EduMind AI+ account to browse live Supabase courses, enroll, save progress, and earn verified certificates.
          </p>
          <button
            type="button"
            onClick={() => navigate('login')}
            className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-4 py-2.5 rounded-[8px] font-sans font-semibold text-[13px] text-white"
          >
            Sign In to Open LMS →
          </button>
        </div>
      ) : loading ? (
        <div>
          <p className={`mb-3 text-[13px] ${mutedText}`} role="status">Loading courses from your learning catalog…</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-[16px]">
            {[1, 2, 3].map((n) => (
              <div key={n} className={`border rounded-[16px] p-[18px] h-[260px] animate-pulse ${cardClass}`} />
            ))}
          </div>
        </div>
      ) : error ? (
        <div className={`border rounded-[16px] p-8 text-center ${cardClass}`}>
          <p className="font-sans text-[14px] text-red-500">{error}</p>
          <button type="button" onClick={loadCatalog} className="mt-4 rounded-[8px] bg-[#5b5fef] px-4 py-2.5 text-[13px] font-semibold text-white">
            Try again
          </button>
        </div>
      ) : displayedCourses.length === 0 ? (
        <div className={`border rounded-[16px] p-8 text-center ${cardClass}`}>
          <p className={`font-sans text-[14px] ${mutedText}`}>
            No published courses match these filters. Clear the filters or ask your administrator to run the LMS course seed migration (003_lms_seed_courses.sql) in Supabase.
          </p>
          <button type="button" onClick={loadCatalog} className="mt-4 rounded-[8px] bg-[#5b5fef] px-4 py-2.5 text-[13px] font-semibold text-white">
            Refresh catalog
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[16px]">
          {displayedCourses.map((course) => {
            const pct = Math.round(course.student_progress || 0);
            const isCompleted = course.student_status === 'completed';
            return (
              <article
                key={course.id}
                className={`border rounded-[16px] p-[18px] flex flex-col gap-[14px] ${cardClass}`}
              >
                <div
                  className={`flex items-center justify-between px-[12px] py-[11px] rounded-[10px] ${
                    darkMode ? 'bg-[#272950] text-[#bfc0ff]' : 'bg-[#eeedff] text-[#4549c3]'
                  }`}
                >
                  <span className="font-sans font-semibold text-[18px] leading-[22px]">
                    {course.category_icon || '✦'}
                  </span>
                  <span className="font-mono text-[10px] uppercase truncate max-w-[200px]">
                    {course.category_name}
                  </span>
                </div>

                <div className="flex flex-col gap-[6px] flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${controlClass}`}>
                      {course.difficulty}
                    </span>
                    {course.is_featured && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#fff5db] text-[#8a590b]">
                        ★ Featured
                      </span>
                    )}
                    <span className={`text-[11px] ${mutedText}`}>
                      {course.duration_hours}h · {course.lesson_count} lessons
                    </span>
                  </div>

                  <h3 className={`font-display font-extrabold text-[19px] leading-snug ${headingText}`}>
                    {course.title}
                  </h3>
                  <p className={`font-sans text-[13px] leading-[19px] line-clamp-3 ${mutedText}`}>
                    {course.description}
                  </p>
                  <p className={`font-sans text-[12px] mt-1 ${mutedText}`}>
                    Instructor: <strong>{course.instructor_name}</strong> · {course.enrollment_count} enrolled
                    {course.review_count > 0 ? ` · ★ ${course.rating_avg}` : ''}
                  </p>
                </div>

                {course.is_enrolled && (
                  <div className="flex flex-col gap-[6px]">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className={mutedText}>Your progress</span>
                      <span className={`font-semibold ${headingText}`}>{pct}%</span>
                    </div>
                    <div className={`w-full h-[6px] rounded-full overflow-hidden ${darkMode ? 'bg-[#272950]' : 'bg-[#e9edf5]'}`}>
                      <div
                        className={`h-full rounded-full ${isCompleted ? 'bg-[#10b981]' : 'bg-[#5b5fef]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className={`text-[11px] font-semibold ${mutedText}`}>
                    {course.module_count} {course.module_count === 1 ? 'module' : 'modules'}
                  </span>
                  <button
                    type="button"
                    disabled={enrollingId === course.id}
                    onClick={() => handleEnrollOrOpen(course)}
                    className="cursor-pointer disabled:opacity-60 bg-[#5b5fef] hover:bg-[#494cc9] px-3.5 py-2 rounded-[8px] font-sans font-semibold text-[12px] text-white transition-colors"
                  >
                    {enrollingId === course.id
                      ? 'Enrolling…'
                      : course.is_enrolled
                        ? isCompleted
                          ? 'Review Course →'
                          : 'Continue Learning →'
                        : 'Enroll Free →'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </WorkspaceLayout>
  );
}
