import { useRef, useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { examService } from '../services/examService';

export default function ExamEvaluator() {
  const { darkMode, role, navigate, setActiveOverlay, showToast, setLastEvaluation } = useApp();
  const [title, setTitle] = useState('Algorithms — Unit 2 assessment');
  const [maxMarks, setMaxMarks] = useState('10');
  const [subject, setSubject] = useState('Computer Science');
  const [topic, setTopic] = useState('Algorithms & Complexity');
  const [question, setQuestion] = useState(
    'Explain how binary search works, state its precondition, and justify its O(log n) time complexity.',
  );
  const [answer, setAnswer] = useState(
    'Binary search checks the middle of a sorted array. If the target is smaller, search the left half; if it is larger, search the right half. This repeats until the target is found. Because each step halves the list, the time complexity is O(log n).',
  );
  const [selectedFile, setSelectedFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const imageInputRef = useRef(null);
  const pdfInputRef = useRef(null);
  const [editingRubric, setEditingRubric] = useState(false);
  const [rubric, setRubric] = useState({
    modelFile: 'Binary search requires a sorted array, compares midpoint, halves search space in O(log n), and terminates returning not found when low > high.',
    concept: 'States sorted input and midpoint logic · 4 marks',
    method: 'Explains halving and O(log n) · 3 marks',
    completeness: 'Covers the not-found condition and edge cases · 3 marks',
  });

  const cardClass = darkMode
    ? 'bg-[#171835] border-[#272950]'
    : 'bg-white border-[#e3e8f0]';
  const inputClass = darkMode
    ? 'bg-[#222447] border-[#313363] text-white'
    : 'bg-[#f8fafc] border-[#e3e8f0] text-[#172033]';
  const headingText = darkMode ? 'text-white' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#9aa0c4]' : 'text-[#64748b]';
  const pillBtn = darkMode
    ? 'bg-[#272950] hover:bg-[#313363] text-[#bfc0ff]'
    : 'bg-[#eeedff] hover:bg-[#e1dfff] text-[#454ac7]';

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError('Uploaded file exceeds the 10 MB maximum size limit.');
      return;
    }
    setError('');
    setSelectedFile(file);
    showToast(`Attached ${file.name}`);
  };

  const handleEvaluate = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('subject', subject);
      formData.append('topic', topic);
      formData.append('question', question.trim() || title);
      formData.append('maximum_marks', String(Number(maxMarks) || 10));
      formData.append('model_answer', rubric.modelFile);
      formData.append(
        'marking_rubric',
        `${rubric.concept}; ${rubric.method}; ${rubric.completeness}`,
      );
      if (answer.trim()) {
        formData.append('student_answer', answer.trim());
      }
      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      const result = await examService.evaluate(formData);
      setLastEvaluation({ ...result, exam_title: title, subject, topic });
      showToast('AI Evaluation complete — provisional marks ready');
      navigate('results', role);
    } catch (err) {
      setError(
        err?.message ||
          'Evaluation failed. Sign in and verify the FastAPI backend is running.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkspaceLayout
      workspace={role === 'admin' ? 'teacher' : role}
      breadcrumb="Assessment Studio   /   New evaluation"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-[5px]">
          <p className="font-mono text-[11px] leading-[15px] text-[#5b5fef] whitespace-pre">
            {'✦   ASSESSMENT INTELLIGENCE'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[38px] leading-[1.3] ${headingText}`}>
            AI Examination Evaluator
          </h1>
          <p className={`font-sans text-[14px] leading-[19px] ${mutedText}`}>
            Evaluate student answers intelligently with AI-powered accuracy and
            detailed feedback.
          </p>
        </div>

        <span className={`px-[12px] py-[8px] rounded-[9px] font-sans font-semibold text-[12px] whitespace-pre ${pillBtn}`}>
          {'●  Draft · EM-1042'}
        </span>
      </div>

      <form
        onSubmit={handleEvaluate}
        className="grid grid-cols-1 xl:grid-cols-12 gap-[20px] items-start"
      >
        {/* Left Evaluation Input */}
        <div
          className={`xl:col-span-7 border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}
        >
          <p className="font-mono text-[11px] text-[#5b5fef] whitespace-pre">
            {'01  /  EXAM DETAILS'}
          </p>
          <h2 className={`font-display font-extrabold text-[23px] leading-[32px] ${headingText}`}>
            Set up the evaluation
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
            <label className="flex flex-col gap-[6px]">
              <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
                Examination Title
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={`border rounded-[8px] p-[11px] font-sans text-[13px] outline-none focus:border-[#5b5fef] ${inputClass}`}
              />
            </label>

            <label className="flex flex-col gap-[6px]">
              <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
                Maximum Marks
              </span>
              <input
                type="number"
                value={maxMarks}
                onChange={(e) => setMaxMarks(e.target.value)}
                className={`border rounded-[8px] p-[11px] font-sans text-[13px] outline-none focus:border-[#5b5fef] ${inputClass}`}
              />
            </label>

            <label className="flex flex-col gap-[6px]">
              <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
                Subject Selection
              </span>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className={`border rounded-[8px] p-[11px] font-sans text-[13px] outline-none focus:border-[#5b5fef] ${inputClass}`}
              >
                <option>Computer Science</option>
                <option>Mathematics</option>
                <option>Physics</option>
                <option>English</option>
              </select>
            </label>

            <label className="flex flex-col gap-[6px]">
              <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
                Topic Selection
              </span>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className={`border rounded-[8px] p-[11px] font-sans text-[13px] outline-none focus:border-[#5b5fef] ${inputClass}`}
              >
                <option>Algorithms & Complexity</option>
                <option>Loops & Functions</option>
                <option>Integration & Calculus</option>
                <option>Data Structures</option>
              </select>
            </label>
          </div>

          <p className="font-mono text-[11px] text-[#5b5fef] whitespace-pre pt-2">
            {'02  /  STUDENT RESPONSE'}
          </p>

          <label className="flex flex-col gap-[6px]">
            <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
              Question Prompt
            </span>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className={`border rounded-[8px] p-[11px] font-sans text-[13px] outline-none focus:border-[#5b5fef] ${inputClass}`}
            />
          </label>

          <label className="flex flex-col gap-[6px]">
            <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
              Student Answer Input
            </span>
            <textarea
              rows={5}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              className={`border rounded-[8px] p-[11px] font-sans text-[13px] leading-[19px] outline-none focus:border-[#5b5fef] ${inputClass}`}
            />
          </label>

          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap gap-[12px]">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className={`cursor-pointer p-[12px] rounded-[9px] font-sans font-semibold text-[12px] ${pillBtn}`}
            >
              ＋ Handwritten answer image
            </button>
            <button
              type="button"
              onClick={() => pdfInputRef.current?.click()}
              className={`cursor-pointer p-[12px] rounded-[9px] font-sans font-semibold text-[12px] ${pillBtn}`}
            >
              ＋ PDF upload
            </button>
          </div>

          {selectedFile && (
            <div className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[8px] border text-[12px] ${inputClass}`}>
              <span>Attached: <strong>{selectedFile.name}</strong> ({(selectedFile.size / 1024).toFixed(1)} KB)</span>
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                className="cursor-pointer text-red-500 font-semibold"
              >
                Remove
              </button>
            </div>
          )}

          {error && (
            <p className="font-sans text-[12px] font-medium text-red-600 bg-red-50 border border-red-200 rounded-[8px] px-3 py-2">
              {error}
            </p>
          )}

          <p className={`font-sans text-[11px] leading-[15px] ${mutedText}`}>
            Accepted formats: JPG, PNG and PDF · 10 MB max
          </p>

          <div className="flex flex-wrap items-center gap-[12px] pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer disabled:opacity-60 bg-[#5b5fef] hover:bg-[#494cc9] p-[12px] rounded-[9px] font-sans font-semibold text-[12px] text-white whitespace-pre transition-colors"
            >
              {submitting ? '✦  Evaluating with Gemini AI…' : '✦  Evaluate Answer'}
            </button>
            <span className={`font-sans text-[12px] ${mutedText}`}>
              {selectedFile ? 'Document ready for OCR/PDF extraction' : 'Typed answer ready for evaluation'}
            </span>
          </div>
        </div>

        {/* Right Rubric & References Panel */}
        <div
          className={`xl:col-span-5 border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}
        >
          <p className="font-mono text-[11px] text-[#5b5fef] whitespace-pre">
            {'03  /  MARKING RUBRIC'}
          </p>
          <h2 className={`font-display font-extrabold text-[22px] leading-[30px] ${headingText}`}>
            Rubric & references
          </h2>

          {[
            { key: 'modelFile', label: 'Model Answer Upload' },
            { key: 'concept', label: 'Concept accuracy' },
            { key: 'method', label: 'Method and reasoning' },
            { key: 'completeness', label: 'Completeness' },
          ].map((item) => (
            <label key={item.key} className="flex flex-col gap-[6px]">
              <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
                {item.label}
              </span>
              <input
                type="text"
                value={rubric[item.key]}
                readOnly={!editingRubric}
                onChange={(e) =>
                  setRubric((prev) => ({ ...prev, [item.key]: e.target.value }))
                }
                className={`border rounded-[8px] p-[11px] font-sans text-[13px] outline-none ${inputClass} ${
                  editingRubric ? 'focus:border-[#5b5fef]' : 'opacity-90'
                }`}
              />
            </label>
          ))}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                if (editingRubric) {
                  setEditingRubric(false);
                  showToast('Rubric criteria saved');
                } else {
                  setEditingRubric(true);
                }
              }}
              className={`cursor-pointer p-[12px] rounded-[9px] font-sans font-semibold text-[12px] ${pillBtn}`}
            >
              {editingRubric ? 'Save rubric' : 'Edit rubric'}
            </button>
            <button
              type="button"
              onClick={() => setActiveOverlay('breakdown')}
              className={`cursor-pointer p-[12px] rounded-[9px] font-sans font-semibold text-[12px] ${pillBtn}`}
            >
              Preview breakdown
            </button>
          </div>
        </div>
      </form>

      {/* Human Review Note */}
      <div
        className={`border rounded-[16px] p-[20px] flex flex-col gap-[8px] ${
          darkMode
            ? 'bg-[#222447] border-[#313363]'
            : 'bg-[#eeedff] border-[#e3e8f0]'
        }`}
      >
        <p className="font-sans font-semibold text-[15px] leading-[21px] text-[#5b5fef] whitespace-pre">
          {'✦  AI-assisted assessment, with teacher review'}
        </p>
        <p className={`font-sans text-[13px] leading-[18px] ${mutedText}`}>
          AI feedback stays provisional until a teacher reviews it. Marks are
          traced to rubric criteria so the evidence can be checked before release.
        </p>
      </div>
    </WorkspaceLayout>
  );
}
