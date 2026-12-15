import { useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { lmsService } from '../services/lmsService';

export default function TeacherCourseStudio() {
  const { darkMode, showToast } = useApp();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState('Beginner');
  const [durationHours, setDurationHours] = useState('10');
  const [isPublished, setIsPublished] = useState(true);
  const [createdCourse, setCreatedCourse] = useState(null);

  const [moduleTitle, setModuleTitle] = useState('');
  const [createdModule, setCreatedModule] = useState(null);

  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [lessonCode, setLessonCode] = useState('');
  const [saving, setSaving] = useState(false);

  const cardClass = darkMode ? 'bg-[#171835] border-[#272950]' : 'bg-white border-[#e3e8f0]';
  const inputClass = darkMode
    ? 'bg-[#222447] border-[#313363] text-white'
    : 'bg-[#f8fafc] border-[#e3e8f0] text-[#172033]';
  const headingText = darkMode ? 'text-white' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#9aa0c4]' : 'text-[#64748b]';

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const course = await lmsService.createCourse({
        title: title.trim(),
        description: description.trim(),
        difficulty,
        duration_hours: Number(durationHours) || 8,
        is_published: isPublished,
      });
      setCreatedCourse(course);
      showToast(`Course "${course.title}" created! Now add modules and lessons.`);
    } catch (err) {
      showToast(err?.message || 'Teacher sign-in required to create courses.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!createdCourse) return;
    setSaving(true);
    try {
      const mod = await lmsService.createModule(createdCourse.id, {
        title: moduleTitle.trim(),
        sort_order: 1,
      });
      setCreatedModule(mod);
      setModuleTitle('');
      showToast(`Module "${mod.title}" added.`);
    } catch (err) {
      showToast(err?.message || 'Could not add module.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddLesson = async (e) => {
    e.preventDefault();
    if (!createdCourse || !createdModule) return;
    setSaving(true);
    try {
      const ls = await lmsService.createLesson(createdModule.id, {
        course_id: createdCourse.id,
        title: lessonTitle.trim(),
        content_markdown: lessonContent.trim(),
        code_example: lessonCode.trim() || undefined,
        duration_minutes: 20,
        sort_order: 1,
      });
      setLessonTitle('');
      setLessonContent('');
      setLessonCode('');
      showToast(`Lesson "${ls.title}" added to curriculum.`);
    } catch (err) {
      showToast(err?.message || 'Could not add lesson.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkspaceLayout
      workspace="teacher"
      breadcrumb="Teacher workspace   /   Course Authoring Studio"
    >
      <div className="flex flex-col gap-1">
        <p className="font-mono text-[11px] text-[#5b5fef]">TEACHER LMS STUDIO</p>
        <h1 className={`font-display font-extrabold text-[30px] md:text-[36px] ${headingText}`}>
          Course & Curriculum Editor
        </h1>
        <p className={`font-sans text-[14px] ${mutedText}`}>
          Create structured courses, modules, and original lessons saved directly to Supabase.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-[16px]">
        <form onSubmit={handleCreateCourse} className={`border rounded-[16px] p-[20px] flex flex-col gap-3 ${cardClass}`}>
          <p className="font-mono text-[11px] text-[#5b5fef]">01 / CREATE COURSE</p>
          <input
            type="text"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Course title (e.g., Applied Linear Algebra)"
            className={`border rounded-[8px] p-2.5 text-[13px] outline-none focus:border-[#5b5fef] ${inputClass}`}
          />
          <textarea
            rows={3}
            required
            minLength={10}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detailed course description and learning outcomes…"
            className={`border rounded-[8px] p-2.5 text-[13px] outline-none focus:border-[#5b5fef] ${inputClass}`}
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className={`border rounded-[8px] p-2.5 text-[13px] ${inputClass}`}
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
            <input
              type="number"
              min="1"
              max="200"
              value={durationHours}
              onChange={(e) => setDurationHours(e.target.value)}
              placeholder="Duration (hours)"
              className={`border rounded-[8px] p-2.5 text-[13px] ${inputClass}`}
            />
          </div>
          <label className={`flex items-center gap-2 text-[13px] ${mutedText}`}>
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="accent-[#5b5fef]"
            />
            Publish course immediately upon approval
          </label>
          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer self-start bg-[#5b5fef] hover:bg-[#494cc9] px-4 py-2.5 rounded-[8px] font-sans font-semibold text-[13px] text-white"
          >
            {saving ? 'Saving…' : 'Create Course'}
          </button>
        </form>

        <div className={`border rounded-[16px] p-[20px] flex flex-col gap-4 ${cardClass}`}>
          <p className="font-mono text-[11px] text-[#5b5fef]">02 / ADD MODULES & LESSONS</p>
          {!createdCourse ? (
            <p className={`text-[13px] ${mutedText}`}>
              Create a course on the left first, then add modules and written/code lessons here.
            </p>
          ) : (
            <>
              <p className={`text-[13px] font-semibold ${headingText}`}>
                Active Course: {createdCourse.title}
              </p>
              <form onSubmit={handleAddModule} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={moduleTitle}
                  onChange={(e) => setModuleTitle(e.target.value)}
                  placeholder="Module title (e.g., Module 1: Foundations)"
                  className={`flex-1 border rounded-[8px] p-2.5 text-[13px] ${inputClass}`}
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer bg-[#5b5fef] text-white px-3.5 py-2 rounded-[8px] text-[12px] font-semibold"
                >
                  + Module
                </button>
              </form>

              {createdModule && (
                <form onSubmit={handleAddLesson} className="flex flex-col gap-2.5 pt-2 border-t border-[#e3e8f0]/30">
                  <p className={`text-[12px] ${mutedText}`}>Adding lesson to: <strong>{createdModule.title}</strong></p>
                  <input
                    type="text"
                    required
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    placeholder="Lesson title"
                    className={`border rounded-[8px] p-2.5 text-[13px] ${inputClass}`}
                  />
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    value={lessonContent}
                    onChange={(e) => setLessonContent(e.target.value)}
                    placeholder="Original lesson explanation…"
                    className={`border rounded-[8px] p-2.5 text-[13px] ${inputClass}`}
                  />
                  <textarea
                    rows={2}
                    value={lessonCode}
                    onChange={(e) => setLessonCode(e.target.value)}
                    placeholder="Optional code example"
                    className={`border rounded-[8px] p-2.5 text-[12px] font-mono ${inputClass}`}
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="cursor-pointer self-start bg-[#10b981] hover:bg-[#059669] text-white px-4 py-2 rounded-[8px] text-[12px] font-semibold"
                  >
                    + Add Lesson
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
}
