import { useEffect, useMemo, useState } from 'react';
import CertificateModal from '../components/CertificateModal';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { lmsService } from '../services/lmsService';
import { tutorService } from '../services/tutorService';

export default function CoursePlayer() {
  const { darkMode, activeCourseId, navigate, showToast } = useApp();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [expandedModules, setExpandedModules] = useState({});
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Interactive Quiz State
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  // Embedded NVIDIA -> Gemini AI Tutor State
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiMessages, setAiMessages] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiProvider, setAiProvider] = useState('nvidia');
  const [aiFallbackNotice, setAiFallbackNotice] = useState('');

  // Certificate Modal
  const [certificateModal, setCertificateModal] = useState(null);

  const loadCourse = async (courseId) => {
    setLoading(true);
    setError('');
    try {
      const detail = await lmsService.getCourseDetail(courseId);
      setCourse(detail);
      const exp = {};
      (detail.modules || []).forEach((m) => {
        exp[m.id] = true;
      });
      setExpandedModules(exp);

      const allLessons = (detail.modules || []).flatMap((m) => m.lessons || []);
      const resumeId = detail.enrollment?.last_visited_lesson_id;
      const initial = allLessons.find((l) => l.id === resumeId) || allLessons[0] || null;
      if (initial) {
        setActiveLessonId(initial.id);
        setNoteText(initial.student_note || '');
      }
    } catch (err) {
      setError(err?.message || 'Could not load course details. Sign in and ensure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!activeCourseId) {
      navigate('courses', 'student');
      return;
    }
    loadCourse(activeCourseId);
  }, [activeCourseId, navigate]);

  const flatLessons = useMemo(
    () => (course?.modules || []).flatMap((m) => m.lessons || []),
    [course],
  );

  const activeIndex = flatLessons.findIndex((l) => l.id === activeLessonId);
  const activeLesson = activeIndex >= 0 ? flatLessons[activeIndex] : flatLessons[0] || null;

  const selectLesson = (lesson) => {
    setActiveQuiz(null);
    setQuizResult(null);
    setActiveLessonId(lesson.id);
    setNoteText(lesson.student_note || '');
  };

  const handleMarkCompleted = async () => {
    if (!course || !activeLesson) return;
    try {
      await lmsService.saveLessonProgress(activeLesson.id, {
        course_id: course.id,
        is_completed: !activeLesson.is_completed,
        time_spent_seconds: (activeLesson.duration_minutes || 15) * 60,
      });
      showToast(activeLesson.is_completed ? 'Marked as incomplete' : 'Lesson marked completed!');
      await loadCourse(course.id);
    } catch (err) {
      showToast(err?.message || 'Could not save lesson progress.');
    }
  };

  const handleSaveNote = async () => {
    if (!course || !activeLesson || !noteText.trim()) return;
    setSavingNote(true);
    try {
      await lmsService.saveLessonNote(activeLesson.id, {
        course_id: course.id,
        content: noteText.trim(),
      });
      showToast('Lesson note saved to Supabase.');
    } catch (err) {
      showToast(err?.message || 'Could not save note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!course || !activeLesson) return;
    try {
      const res = await lmsService.toggleBookmark(course.id, activeLesson.id);
      showToast(res.bookmarked ? 'Lesson bookmarked' : 'Bookmark removed');
      await loadCourse(course.id);
    } catch (err) {
      showToast(err?.message || 'Could not update bookmark.');
    }
  };

  const handleOpenQuiz = async (quizId) => {
    try {
      const q = await lmsService.getQuiz(quizId);
      setActiveQuiz(q);
      setQuizAnswers({});
      setQuizResult(null);
    } catch (err) {
      showToast(err?.message || 'Could not load quiz.');
    }
  };

  const handleSubmitQuiz = async (e) => {
    e.preventDefault();
    if (!activeQuiz) return;
    setSubmittingQuiz(true);
    try {
      const res = await lmsService.submitQuizAttempt(activeQuiz.id, quizAnswers);
      setQuizResult(res);
      showToast(`Quiz graded: ${res.percentage}% (${res.passed ? 'Passed' : 'Try again'})`);
    } catch (err) {
      showToast(err?.message || 'Quiz grading failed.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleClaimCertificate = async () => {
    if (!course) return;
    try {
      const cert = await lmsService.issueCertificate(course.id);
      setCertificateModal(cert);
      await loadCourse(course.id);
    } catch (err) {
      showToast(err?.message || 'Complete 100% of lessons to claim your certificate.');
    }
  };

  const handleAskTutor = async (e, customPrompt, mode = 'detailed_explanation') => {
    if (e) e.preventDefault();
    const prompt = (customPrompt || aiQuestion).trim();
    if (!prompt || !course || !activeLesson || aiLoading) return;
    setAiLoading(true);
    try {
      const resp = await tutorService.chat({
        message: prompt,
        subject: course.title,
        mode,
        study_material_context: `Course: ${course.title}\nLesson: ${activeLesson.title}\nContent: ${activeLesson.content_markdown}\nCode: ${activeLesson.code_example || 'None'}`,
      });
      if (resp?.provider) setAiProvider(resp.provider);
      if (resp?.fallback_used) {
        setAiFallbackNotice(
          resp.fallback_notice ||
            'Your primary AI service is temporarily unavailable. EduMind AI has switched to Gemini to continue your session.',
        );
      }
      setAiMessages((prev) => [...prev, { q: prompt, a: resp.reply, provider: resp.provider }]);
      if (!customPrompt) setAiQuestion('');
    } catch (err) {
      setAiProvider('unavailable');
      showToast(err?.message || 'AI Tutor is temporarily unavailable.');
    } finally {
      setAiLoading(false);
    }
  };

  const cardClass = darkMode ? 'bg-[#171835] border-[#272950]' : 'bg-white border-[#e3e8f0]';
  const subtleBg = darkMode ? 'bg-[#222447]' : 'bg-[#f8fafc]';
  const headingText = darkMode ? 'text-white' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#9aa0c4]' : 'text-[#64748b]';
  const pillBtn = darkMode
    ? 'bg-[#272950] hover:bg-[#313363] text-[#bfc0ff]'
    : 'bg-[#eeedff] hover:bg-[#e1dfff] text-[#4549c3]';

  const progressPct = Math.round(course?.enrollment?.progress_percentage ?? 0);

  return (
    <WorkspaceLayout
      workspace="student"
      breadcrumb={`My Courses   /   ${course?.title || 'Course Learning Player'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('courses', 'student')}
          className={`cursor-pointer px-3 py-2 rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
        >
          ← Back to Course Catalog
        </button>

        {course && (
          <div className="flex flex-wrap items-center gap-2">
            {progressPct >= 100 && (
              <button
                type="button"
                onClick={handleClaimCertificate}
                className="cursor-pointer bg-[#10b981] hover:bg-[#059669] px-3.5 py-2 rounded-[8px] font-sans font-semibold text-[12px] text-white"
              >
                ✦ {course.certificate ? 'View Certificate' : 'Claim Certificate'}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('evaluator', 'student')}
              className={`cursor-pointer px-3 py-2 rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
            >
              Open AI Exam Evaluator →
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className={`border rounded-[16px] p-10 text-center ${cardClass}`}>
          <p className={`font-sans text-[14px] ${mutedText}`}>Loading course curriculum…</p>
        </div>
      ) : error || !course ? (
        <div className={`border rounded-[16px] p-8 ${cardClass}`}>
          <p className="font-sans text-[14px] text-red-500">{error || 'Course not found.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-[16px] items-start">
          {/* LEFT SIDEBAR: Modules & Lessons */}
          <aside className={`xl:col-span-3 border rounded-[16px] p-[16px] flex flex-col gap-[12px] ${cardClass}`}>
            <div>
              <p className="font-mono text-[10px] text-[#5b5fef]">COURSE CURRICULUM</p>
              <h2 className={`font-display font-extrabold text-[18px] leading-snug ${headingText}`}>
                {course.title}
              </h2>
              <p className={`font-sans text-[12px] mt-1 ${mutedText}`}>
                Instructor: {course.instructor_name}
              </p>
            </div>

            <div>
              <div className="flex justify-between text-[12px] mb-1">
                <span className={mutedText}>Progress</span>
                <span className={`font-bold ${headingText}`}>{progressPct}%</span>
              </div>
              <div className={`w-full h-[6px] rounded-full overflow-hidden ${subtleBg}`}>
                <div className="h-full bg-[#5b5fef] rounded-full" style={{ width: `${progressPct}%` }} />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {(course.modules || []).map((mod) => {
                const isOpen = expandedModules[mod.id] !== false;
                return (
                  <div key={mod.id} className={`rounded-[10px] border p-2.5 ${subtleBg} ${darkMode ? 'border-[#313363]' : 'border-[#e3e8f0]'}`}>
                    <button
                      type="button"
                      onClick={() => setExpandedModules((p) => ({ ...p, [mod.id]: !isOpen }))}
                      className={`cursor-pointer w-full flex items-center justify-between text-left font-sans font-bold text-[12px] ${headingText}`}
                    >
                      <span>{mod.title}</span>
                      <span>{isOpen ? '▾' : '▸'}</span>
                    </button>
                    {isOpen && (
                      <div className="mt-2 flex flex-col gap-1">
                        {(mod.lessons || []).map((ls) => {
                          const isActive = !activeQuiz && activeLesson?.id === ls.id;
                          return (
                            <button
                              key={ls.id}
                              type="button"
                              onClick={() => selectLesson(ls)}
                              className={`cursor-pointer w-full text-left px-2.5 py-2 rounded-[7px] text-[12px] flex items-center justify-between gap-2 transition-colors ${
                                isActive
                                  ? 'bg-[#5b5fef] text-white font-semibold'
                                  : darkMode
                                    ? 'hover:bg-[#272950] text-[#d6d9f2]'
                                    : 'hover:bg-white text-[#172033]'
                              }`}
                            >
                              <span className="truncate">{ls.title}</span>
                              <span className="shrink-0 font-mono text-[11px]">
                                {ls.is_completed ? '✓' : `${ls.duration_minutes}m`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {(course.quizzes || []).length > 0 && (
              <div className="pt-2 border-t border-[#e3e8f0]/30 flex flex-col gap-1.5">
                <p className="font-mono text-[10px] text-[#5b5fef]">QUIZZES & ASSESSMENTS</p>
                {course.quizzes.map((qz) => (
                  <button
                    key={qz.id}
                    type="button"
                    onClick={() => handleOpenQuiz(qz.id)}
                    className={`cursor-pointer w-full text-left px-3 py-2 rounded-[8px] font-sans font-semibold text-[12px] ${
                      activeQuiz?.id === qz.id ? 'bg-[#5b5fef] text-white' : pillBtn
                    }`}
                  >
                    ▣ {qz.title}
                  </button>
                ))}
              </div>
            )}
          </aside>

          {/* MAIN CONTENT: Lesson Viewer OR Interactive Quiz */}
          <section className={`xl:col-span-6 border rounded-[16px] p-[22px] flex flex-col gap-[16px] ${cardClass}`}>
            {activeQuiz ? (
              <form onSubmit={handleSubmitQuiz} className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] text-[#5b5fef]">INTERACTIVE ASSESSMENT</p>
                    <h1 className={`font-display font-extrabold text-[24px] ${headingText}`}>
                      {activeQuiz.title}
                    </h1>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[12px] font-semibold ${pillBtn}`}>
                    {activeQuiz.difficulty} · Pass {activeQuiz.passing_percentage}%
                  </span>
                </div>

                {(activeQuiz.questions || []).map((q, idx) => (
                  <div key={q.id} className={`p-4 rounded-[12px] border ${subtleBg} ${darkMode ? 'border-[#313363]' : 'border-[#e3e8f0]'}`}>
                    <p className={`font-sans font-semibold text-[14px] mb-2 ${headingText}`}>
                      {idx + 1}. {q.prompt} <span className={`text-[12px] ${mutedText}`}>({q.points} pts)</span>
                    </p>
                    {q.options && q.options.length > 0 ? (
                      <div className="flex flex-col gap-1.5">
                        {q.options.map((opt) => (
                          <label key={opt} className={`cursor-pointer flex items-center gap-2 text-[13px] ${headingText}`}>
                            <input
                              type="radio"
                              name={`q-${q.id}`}
                              value={opt}
                              checked={quizAnswers[q.id] === opt}
                              onChange={() => setQuizAnswers((p) => ({ ...p, [q.id]: opt }))}
                              className="accent-[#5b5fef]"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={quizAnswers[q.id] || ''}
                        onChange={(e) => setQuizAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                        placeholder="Type your answer…"
                        className={`w-full border rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-[#5b5fef] ${cardClass} ${headingText}`}
                      />
                    )}
                  </div>
                ))}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={submittingQuiz}
                    className="cursor-pointer disabled:opacity-60 bg-[#5b5fef] hover:bg-[#494cc9] px-4 py-2.5 rounded-[9px] font-sans font-semibold text-[13px] text-white"
                  >
                    {submittingQuiz ? 'Grading…' : 'Submit Quiz'}
                  </button>
                  {quizResult && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuizAnswers({});
                        setQuizResult(null);
                      }}
                      className={`cursor-pointer px-4 py-2.5 rounded-[9px] font-sans font-semibold text-[13px] ${pillBtn}`}
                    >
                      Retake Quiz
                    </button>
                  )}
                </div>

                {quizResult && (
                  <div className={`p-4 rounded-[12px] border flex flex-col gap-2 ${quizResult.passed ? 'bg-[#e8f8ef] border-[#bdebd1] text-[#087653]' : 'bg-[#fff5db] border-[#f3d48c] text-[#8a590b]'}`}>
                    <p className="font-display font-extrabold text-[18px]">
                      Score: {quizResult.score_points} / {quizResult.max_points} ({quizResult.percentage}%) — {quizResult.passed ? 'Passed ✓' : 'Keep Practicing'}
                    </p>
                    {(quizResult.results || []).map((r) => (
                      <div key={r.question_id} className="text-[12px] border-t border-black/10 pt-2">
                        <p className="font-semibold">
                          {r.is_correct ? '✓' : '×'} {r.prompt}
                        </p>
                        <p>
                          Your answer: <strong>{r.student_answer || '(blank)'}</strong> · Correct: <strong>{r.correct_answer}</strong>
                        </p>
                        {r.explanation && <p className="opacity-90 mt-0.5">{r.explanation}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </form>
            ) : activeLesson ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] text-[#5b5fef] uppercase">
                      {activeLesson.lesson_type} lesson · {activeLesson.duration_minutes} min
                    </p>
                    <h1 className={`font-display font-extrabold text-[24px] md:text-[28px] leading-tight ${headingText}`}>
                      {activeLesson.title}
                    </h1>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleBookmark}
                    className={`cursor-pointer px-3 py-1.5 rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
                  >
                    {activeLesson.is_bookmarked ? '★ Bookmarked' : '☆ Bookmark'}
                  </button>
                </div>

                {activeLesson.video_url && (
                  <div className="rounded-[12px] overflow-hidden border border-[#e3e8f0]">
                    <video controls className="w-full max-h-[340px] bg-black" src={activeLesson.video_url}>
                      Your browser does not support embedded video playback.
                    </video>
                  </div>
                )}

                <div className={`font-sans text-[14px] leading-[24px] whitespace-pre-line ${headingText}`}>
                  {activeLesson.content_markdown}
                </div>

                {activeLesson.code_example && (
                  <div>
                    <p className="font-mono text-[10px] text-[#5b5fef] mb-1.5">CODE EXAMPLE</p>
                    <pre className="bg-[#0f172a] text-[#e2e8f0] rounded-[12px] p-4 overflow-x-auto font-mono text-[12px] leading-[20px]">
                      <code>{activeLesson.code_example}</code>
                    </pre>
                  </div>
                )}

                {activeLesson.exercise_prompt && (
                  <div className={`p-4 rounded-[12px] border ${subtleBg} ${darkMode ? 'border-[#313363]' : 'border-[#e3e8f0]'}`}>
                    <p className="font-mono text-[10px] text-[#5b5fef] mb-1">PRACTICAL EXERCISE</p>
                    <p className={`font-sans text-[13px] leading-[20px] ${headingText}`}>
                      {activeLesson.exercise_prompt}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#e3e8f0]/30">
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() => activeIndex > 0 && selectLesson(flatLessons[activeIndex - 1])}
                    className={`cursor-pointer disabled:opacity-40 px-3.5 py-2 rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
                  >
                    ← Previous Lesson
                  </button>

                  <button
                    type="button"
                    onClick={handleMarkCompleted}
                    className={`cursor-pointer px-4 py-2 rounded-[8px] font-sans font-semibold text-[12px] text-white ${
                      activeLesson.is_completed ? 'bg-[#10b981] hover:bg-[#059669]' : 'bg-[#5b5fef] hover:bg-[#494cc9]'
                    }`}
                  >
                    {activeLesson.is_completed ? '✓ Completed' : 'Mark as Completed'}
                  </button>

                  <button
                    type="button"
                    disabled={activeIndex < 0 || activeIndex >= flatLessons.length - 1}
                    onClick={() =>
                      activeIndex < flatLessons.length - 1 && selectLesson(flatLessons[activeIndex + 1])
                    }
                    className={`cursor-pointer disabled:opacity-40 px-3.5 py-2 rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
                  >
                    Next Lesson →
                  </button>
                </div>
              </>
            ) : (
              <p className={mutedText}>Select a lesson from the left sidebar to begin.</p>
            )}
          </section>

          {/* RIGHT SIDEBAR: Embedded NVIDIA->Gemini AI Tutor, Notes & Resources */}
          <aside className="xl:col-span-3 flex flex-col gap-[14px]">
            {/* Embedded AI Tutor */}
            <div className={`border rounded-[16px] p-[16px] flex flex-col gap-[10px] ${cardClass}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] text-[#5b5fef]">✦ LESSON AI TUTOR</p>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${pillBtn}`}>
                  {aiProvider === 'nvidia' ? 'NVIDIA AI' : aiProvider === 'gemini' ? 'Gemini Backup' : 'Unavailable'}
                </span>
              </div>

              {aiFallbackNotice && (
                <p className="text-[11px] bg-[#fff7df] text-[#8a590b] p-2 rounded-[8px]">
                  {aiFallbackNotice}
                </p>
              )}

              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Simplify', prompt: 'Explain this lesson more simply with an analogy.', mode: 'explain_like_10' },
                  { label: 'Summarize', prompt: 'Summarize the key takeaways of this lesson.', mode: 'summarize_chapter' },
                  { label: 'Explain Code', prompt: 'Walk through the code example line by line.', mode: 'detailed_explanation' },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => handleAskTutor(null, btn.prompt, btn.mode)}
                    className={`cursor-pointer px-2.5 py-1 rounded-[7px] text-[11px] font-semibold ${pillBtn}`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {aiMessages.length > 0 && (
                <div className={`max-h-[200px] overflow-y-auto flex flex-col gap-2 p-2.5 rounded-[10px] text-[12px] ${subtleBg}`}>
                  {aiMessages.map((m, idx) => (
                    <div key={idx} className="flex flex-col gap-1">
                      <p className={`font-semibold ${headingText}`}>You: {m.q}</p>
                      <p className={`whitespace-pre-line ${mutedText}`}>{m.a}</p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAskTutor} className="flex gap-1.5">
                <input
                  type="text"
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  placeholder="Ask about this lesson…"
                  className={`flex-1 min-w-0 border rounded-[8px] px-2.5 py-1.5 text-[12px] outline-none focus:border-[#5b5fef] ${subtleBg} ${headingText} ${darkMode ? 'border-[#313363]' : 'border-[#e3e8f0]'}`}
                />
                <button
                  type="submit"
                  disabled={aiLoading}
                  className="cursor-pointer disabled:opacity-60 bg-[#5b5fef] hover:bg-[#494cc9] px-3 py-1.5 rounded-[8px] text-[12px] font-semibold text-white"
                >
                  {aiLoading ? '…' : 'Ask'}
                </button>
              </form>
            </div>

            {/* Personal Lesson Notes */}
            <div className={`border rounded-[16px] p-[16px] flex flex-col gap-[8px] ${cardClass}`}>
              <p className="font-mono text-[10px] text-[#5b5fef]">PERSONAL LESSON NOTES</p>
              <textarea
                rows={4}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Write notes for this lesson…"
                className={`w-full border rounded-[8px] p-2.5 text-[12px] outline-none focus:border-[#5b5fef] ${subtleBg} ${headingText} ${darkMode ? 'border-[#313363]' : 'border-[#e3e8f0]'}`}
              />
              <button
                type="button"
                disabled={savingNote}
                onClick={handleSaveNote}
                className={`cursor-pointer self-start px-3 py-1.5 rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
              >
                {savingNote ? 'Saving…' : 'Save Note'}
              </button>
            </div>

            {/* Openly Licensed Course Resources */}
            <div className={`border rounded-[16px] p-[16px] flex flex-col gap-[8px] ${cardClass}`}>
              <p className="font-mono text-[10px] text-[#5b5fef]">LESSON RESOURCES</p>
              {(course.resources || []).length > 0 ? (
                course.resources.map((res) => (
                  <a
                    key={res.id}
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className={`block p-2.5 rounded-[8px] text-[12px] font-semibold hover:underline ${subtleBg} text-[#5b5fef]`}
                  >
                    ↗ {res.title}
                    {res.license_note && (
                      <span className={`block font-normal text-[10px] ${mutedText}`}>
                        {res.license_note}
                      </span>
                    )}
                  </a>
                ))
              ) : (
                <p className={`text-[12px] ${mutedText}`}>No external resources attached.</p>
              )}
            </div>
          </aside>
        </div>
      )}

      <CertificateModal
        certificate={certificateModal}
        onClose={() => setCertificateModal(null)}
      />
    </WorkspaceLayout>
  );
}
