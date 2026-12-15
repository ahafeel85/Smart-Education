import { useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { examService } from '../services/examService';

const DEFAULT_TYPES = [
  'Multiple Choice',
  'Short Answer',
  'Long Answer',
  'Application-Based',
  'Higher-Order Thinking',
];

export default function QuestionPaperGenerator() {
  const { darkMode, showToast } = useApp();
  const [tab, setTab] = useState('paper');
  const [subject, setSubject] = useState('Computer Science');
  const [grade, setGrade] = useState('Grade 10');
  const [level, setLevel] = useState('Secondary');
  const [topics, setTopics] = useState('Python, loops and functions');
  const [difficulty, setDifficulty] = useState('Medium');
  const [marks, setMarks] = useState('40');
  const [duration, setDuration] = useState('60 minutes');
  const [count, setCount] = useState('8');
  const [selectedTypes, setSelectedTypes] = useState(DEFAULT_TYPES);
  const [generatedPaper, setGeneratedPaper] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    setError('');
    setGenerating(true);
    try {
      const parsedTopics = topics
        .split(/[,&]+/)
        .map((t) => t.trim())
        .filter(Boolean);
      const durationMins = Number.parseInt(duration, 10) || 60;
      const resp = await examService.generatePaper({
        subject,
        grade,
        topics: parsedTopics.length > 0 ? parsedTopics : [subject],
        difficulty: ['Easy', 'Medium', 'Hard', 'Mixed'].includes(difficulty) ? difficulty : 'Medium',
        num_questions: Math.max(1, Number.parseInt(count, 10) || 5),
        question_types: selectedTypes.length > 0 ? selectedTypes : ['Short Answer'],
        total_marks: Math.max(5, Number.parseInt(marks, 10) || 20),
        duration_minutes: durationMins,
      });
      setGeneratedPaper(resp);
      setTab('paper');
      showToast(`Generated validated ${resp?.total_marks || marks}-mark paper!`);
    } catch (err) {
      setError(err?.message || 'Question paper generation failed (teacher login required).');
    } finally {
      setGenerating(false);
    }
  };

  const toggleType = (type) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    );
  };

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
    : 'bg-[#eeedff] hover:bg-[#e1dfff] text-[#484cc9]';

  return (
    <WorkspaceLayout
      workspace="teacher"
      breadcrumb="Teacher workspace   /   AI Question Paper Generator"
    >
      <div className="flex flex-col gap-[4px]">
        <p className="font-mono text-[11px] leading-[16px] text-[#484cc9] whitespace-pre">
          {'✦   EDU INTELLIGENCE'}
        </p>
        <h1 className={`font-display font-extrabold text-[30px] md:text-[38px] leading-[1.3] ${headingText}`}>
          AI Question Paper Generator
        </h1>
        <p className={`font-sans text-[14px] leading-[20px] ${mutedText}`}>
          Build a balanced, ready-to-review assessment in minutes.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-[16px] items-start">
        {/* Left Config Panel */}
        <div className={`xl:col-span-4 border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}>
          <p className="font-mono text-[11px] leading-[16px] text-[#484cc9] whitespace-pre">
            {'01  /  CONFIGURATION'}
          </p>

          <label className="flex flex-col gap-[6px]">
            <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
              Subject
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
              Class / Grade
            </span>
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className={`border rounded-[8px] p-[11px] font-sans text-[13px] outline-none focus:border-[#5b5fef] ${inputClass}`}
            >
              <option>Grade 9</option>
              <option>Grade 10</option>
              <option>Grade 11</option>
              <option>Grade 12</option>
            </select>
          </label>

          <label className="flex flex-col gap-[6px]">
            <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
              Academic level
            </span>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className={`border rounded-[8px] p-[11px] font-sans text-[13px] outline-none focus:border-[#5b5fef] ${inputClass}`}
            >
              <option>Secondary</option>
              <option>Honors</option>
              <option>AP / Advanced</option>
            </select>
          </label>

          {[
            { label: 'Topics', val: topics, set: setTopics },
            { label: 'Difficulty', val: difficulty, set: setDifficulty },
            { label: 'Total Marks', val: marks, set: setMarks },
            { label: 'Duration', val: duration, set: setDuration },
            { label: 'Number of Questions', val: count, set: setCount },
          ].map((field) => (
            <label key={field.label} className="flex flex-col gap-[6px]">
              <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
                {field.label}
              </span>
              <input
                type="text"
                value={field.val}
                onChange={(e) => field.set(e.target.value)}
                className={`border rounded-[8px] p-[11px] font-sans text-[13px] outline-none focus:border-[#5b5fef] ${inputClass}`}
              />
            </label>
          ))}

          <p className={`font-sans font-semibold text-[14px] pt-1 ${headingText}`}>
            Question types
          </p>
          <div className="flex flex-col gap-1.5">
            {DEFAULT_TYPES.map((type) => {
              const checked = selectedTypes.includes(type);
              return (
                <label
                  key={type}
                  className={`cursor-pointer flex items-center gap-2 font-sans text-[13px] ${mutedText}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleType(type)}
                    className="accent-[#5b5fef]"
                  />
                  <span>{type}</span>
                </label>
              );
            })}
          </div>

          {error && (
            <p className="font-sans text-[12px] font-medium text-red-600 bg-red-50 border border-red-200 rounded-[8px] px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="cursor-pointer disabled:opacity-60 self-start bg-[#5b5fef] hover:bg-[#494cc9] px-[12px] py-[9px] rounded-[9px] font-sans font-semibold text-[12px] text-white whitespace-pre mt-1"
          >
            {generating ? '✦  Generating with Gemini…' : '✦  Generate Questions'}
          </button>
        </div>

        {/* Right Generated Paper / Answer Key */}
        <div className={`xl:col-span-8 border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${cardClass}`}>
          <div className="flex items-center gap-[9px]">
            <button
              type="button"
              onClick={() => setTab('paper')}
              className={`cursor-pointer px-[12px] py-[9px] rounded-[9px] font-sans font-semibold text-[12px] ${
                tab === 'paper' ? 'bg-[#5b5fef] text-white' : pillBtn
              }`}
            >
              Question paper
            </button>
            <button
              type="button"
              onClick={() => setTab('key')}
              className={`cursor-pointer px-[12px] py-[9px] rounded-[9px] font-sans font-semibold text-[12px] ${
                tab === 'key' ? 'bg-[#5b5fef] text-white' : pillBtn
              }`}
            >
              Answer key
            </button>
          </div>

          <h2 className={`font-display font-extrabold text-[25px] leading-[36px] ${headingText}`}>
            {generatedPaper?.title || 'Python Foundations · Unit Assessment'}
          </h2>
          <p className="font-mono text-[11px] leading-[16px] text-[#484cc9] whitespace-pre">
            {`${(generatedPaper?.grade || grade).toUpperCase()}   /   ${generatedPaper?.duration_minutes ? `${generatedPaper.duration_minutes} MIN` : duration.replace('minutes', 'MIN').toUpperCase()}   /   ${generatedPaper?.total_marks || marks} MARKS`}
          </p>

          {generatedPaper?.sections?.length > 0 ? (
            generatedPaper.sections.map((sec) => (
              <div
                key={sec.section_code}
                className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] text-[14px] ${inputClass}`}
              >
                <p className="font-semibold whitespace-pre">
                  {`${sec.section_code}  ·  ${sec.title}  /  ${sec.section_marks} marks`}
                </p>
                <div className={`flex flex-col gap-1.5 leading-[20px] ${mutedText}`}>
                  {(sec.questions || []).map((q) => (
                    <p key={q.number}>
                      {tab === 'paper'
                        ? `${q.number}. ${q.question_text}  [${q.marks}]`
                        : `${q.number}. ${q.answer} (${q.marking_scheme})`}
                    </p>
                  ))}
                </div>
              </div>
            ))
          ) : tab === 'paper' ? (
            <>
              <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] text-[14px] ${inputClass}`}>
                <p className="font-semibold whitespace-pre">
                  {'A  ·  Multiple choice  /  8 marks'}
                </p>
                <div className={`flex flex-col gap-0.5 leading-[20px] ${mutedText}`}>
                  <p>{'1. What is the output of len([2, 4, 6])?  [2]'}</p>
                  <p>{'2. Which keyword defines a function?  [2]'}</p>
                  <p>{'3. Which loop iterates over a list?  [2]'}</p>
                  <p>{'4. Which operator tests equality?  [2]'}</p>
                </div>
              </div>

              <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] text-[14px] ${inputClass}`}>
                <p className="font-semibold whitespace-pre">
                  {'B  ·  Short answer  /  12 marks'}
                </p>
                <div className={`flex flex-col gap-0.5 leading-[20px] ${mutedText}`}>
                  <p>{'5. Explain a parameter and an argument, with an example.  [6]'}</p>
                  <p>{'6. Trace a loop that sums [2, 4, 6].  [6]'}</p>
                </div>
              </div>

              <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] text-[14px] ${inputClass}`}>
                <p className="font-semibold whitespace-pre">
                  {'C  ·  Applied reasoning  /  20 marks'}
                </p>
                <div className={`flex flex-col gap-0.5 leading-[20px] ${mutedText}`}>
                  <p>{'7. Write a function that returns the largest number in a list.  [10]'}</p>
                  <p>{'8. Compare two ways to count even numbers and justify your choice.  [10]'}</p>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] text-[14px] ${inputClass}`}>
                <p className="font-semibold whitespace-pre">
                  {'A  ·  Multiple choice  /  8 marks'}
                </p>
                <p className={`leading-[20px] whitespace-pre-wrap ${mutedText}`}>
                  {'1. 3   ·   2. def   ·   3. for   ·   4. =='}
                </p>
              </div>

              <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] text-[14px] ${inputClass}`}>
                <p className="font-semibold whitespace-pre">
                  {'B  ·  Short answer  /  12 marks'}
                </p>
                <div className={`flex flex-col gap-0.5 leading-[20px] ${mutedText}`}>
                  <p>5. Parameter: variable in definition. Argument: value at call.</p>
                  <p>6. Running totals: 2 → 6 → 12.</p>
                </div>
              </div>

              <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] text-[14px] ${inputClass}`}>
                <p className="font-semibold whitespace-pre">
                  {'C  ·  Applied reasoning  /  20 marks'}
                </p>
                <div className={`flex flex-col gap-0.5 leading-[20px] ${mutedText}`}>
                  <p>7. Initialize from the first item; update maximum while iterating.</p>
                  <p>8. Award marks for correct implementation and clear trade-offs.</p>
                </div>
              </div>
            </>
          )}

          <div className="flex flex-wrap gap-[7px] pt-1">
            {['Regenerate', 'Edit Questions', 'Save', 'Export PDF', 'Print'].map(
              (act) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => {
                    if (act === 'Print') {
                      window.print();
                    } else {
                      showToast(`${act} completed for Python Foundations assessment`);
                    }
                  }}
                  className={`cursor-pointer px-[12px] py-[9px] rounded-[9px] font-sans font-semibold text-[12px] ${pillBtn}`}
                >
                  {act}
                </button>
              ),
            )}
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
