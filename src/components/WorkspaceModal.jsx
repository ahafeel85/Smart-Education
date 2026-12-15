import { useEffect } from 'react';
import { RUBRIC_RESULTS } from '../data/homepageData';

const MODAL_CONTENT = {
  login: {
    eyebrow: 'EDUMIND AI+  ·  DEMO ACCESS',
    title: 'Sign in to EduMind AI+',
    description:
      'Choose a demo role or continue to explore the AI Personal Tutor, Examination Evaluator, and Weakness Detector.',
    highlights: [
      'Instant access with sample course data',
      'No account setup required for demo preview',
    ],
  },
  roles: {
    eyebrow: 'ROLE SELECTOR',
    title: 'Choose your workspace',
    description:
      'Switch seamlessly between Student, Teacher, and Admin perspectives in the EduMind AI+ prototype.',
    highlights: [
      'Student: AI Tutor, Weakness Detector & Study Roadmap',
      'Teacher: Rubric Builder & Examination Evaluator',
      'Admin: Cohort Analytics & Role Management',
    ],
  },
  evaluator: {
    eyebrow: 'EVALUATION #EM-1042  ·  LIVE DEMO',
    title: 'AI Examination Evaluator',
    description:
      'Algorithms assessment scored 8.5 / 10 (85%) with transparent, rubric-linked evidence.',
    highlights: RUBRIC_RESULTS.map((r) => `${r.criterion}: ${r.score}`),
  },
  tutor: {
    eyebrow: '✦  AI PERSONAL TUTOR',
    title: 'Step-by-step guidance on demand',
    description:
      'Ask conceptual questions like “Why O(log n)?” and get worked examples, hints, and concise study notes.',
    highlights: [
      'Interactive Socratic hints before revealing solutions',
      'Auto-generated revision notes per topic',
    ],
  },
  weakness: {
    eyebrow: '◈  WEAKNESS DETECTOR',
    title: 'Turn gaps into a practice plan',
    description:
      'Analyze quiz and exam performance to pinpoint weak topics like Loops & Functions (48% complete).',
    highlights: [
      'Topic-level mastery breakdown',
      'Prioritized weekly practice schedule',
    ],
  },
  student: {
    eyebrow: '04  /  STUDENT WORKSPACE',
    title: 'Built for students',
    description:
      'Get unstuck faster, find weak topics, and build a study routine you can keep.',
    highlights: [
      'Personalized 4-week learning roadmap',
      'On-demand AI Tutor & practice quizzes',
    ],
  },
  teacher: {
    eyebrow: '04  /  TEACHER WORKSPACE',
    title: 'Built for teachers',
    description:
      'Build assessments, evaluate responses against a rubric, and identify students who need support.',
    highlights: [
      'Editable rubric criteria with evidence highlighting',
      'Handwriting image & PDF answer sheet support',
    ],
  },
};

export default function WorkspaceModal({ modalKey, onClose }) {
  useEffect(() => {
    if (!modalKey) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalKey, onClose]);

  if (!modalKey) return null;

  const content = MODAL_CONTENT[modalKey] || MODAL_CONTENT.roles;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171835]/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] bg-white border border-[#e3e8f0] rounded-[20px] p-6 shadow-xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <p className="font-mono text-[11px] leading-[15px] text-[#494cc9] whitespace-pre">
            {content.eyebrow}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cursor-pointer text-[#64748b] hover:text-[#172033] text-[14px] font-semibold px-2 py-1 rounded-[6px] hover:bg-[#f8fafc]"
          >
            ✕
          </button>
        </div>

        <h3
          id="modal-title"
          className="font-display font-extrabold text-[24px] leading-[32px] text-[#172033]"
        >
          {content.title}
        </h3>

        <p className="font-sans text-[14px] leading-[20px] text-[#64748b]">
          {content.description}
        </p>

        <ul className="bg-[#f8fafc] border border-[#e3e8f0] rounded-[12px] p-4 flex flex-col gap-2">
          {content.highlights.map((item) => (
            <li
              key={item}
              className="font-sans text-[13px] leading-[18px] text-[#172033] flex items-center gap-2"
            >
              <span className="text-[#5b5fef] font-semibold">✦</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer bg-[#eeedff] hover:bg-[#e1dfff] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9] transition-colors"
          >
            Close preview
          </button>
        </div>
      </div>
    </div>
  );
}
