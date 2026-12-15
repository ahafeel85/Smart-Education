export const NAV_LINKS = [
  { label: 'Home', targetId: 'home' },
  { label: 'Features', targetId: 'features' },
  { label: 'How It Works', targetId: 'how-it-works' },
  { label: 'For Students', targetId: 'for-students' },
  { label: 'For Teachers', targetId: 'for-teachers' },
  { label: 'About', targetId: 'about' },
];

export const PLATFORM_STATS = [
  { value: '2,480', label: 'Learners in demo data' },
  { value: '186', label: 'Educators in demo data' },
  { value: '1,372', label: 'Examinations in demo data' },
  { value: '3 roles', label: 'Student · Teacher · Admin' },
];

export const CORE_FEATURES = [
  {
    id: 'tutor',
    icon: '✦',
    title: 'AI Personal Tutor',
    description:
      'Get step-by-step help, worked examples, and study notes on demand.',
    modalTitle: 'AI Personal Tutor',
    modalSubtitle: 'Interactive step-by-step guidance & worked examples',
  },
  {
    id: 'evaluator',
    icon: '▣',
    title: 'Examination Evaluator',
    description:
      'Score answers against a rubric and show exactly where each mark came from.',
    modalTitle: 'AI Examination Evaluator',
    modalSubtitle: 'Rubric-aligned grading with evidence-linked feedback',
  },
  {
    id: 'weakness',
    icon: '◈',
    title: 'Weakness Detector',
    description:
      'Spot topic-level gaps and turn them into a prioritized practice plan.',
    modalTitle: 'Weakness Detector',
    modalSubtitle: 'Topic-level mastery tracking & prioritized study roadmap',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Bring your material',
    description: 'Ask a question, paste an answer, or upload a sample.',
  },
  {
    step: '02',
    title: 'Get specific feedback',
    description: 'Review the explanation, score, and the evidence behind it.',
  },
  {
    step: '03',
    title: 'Act on the next step',
    description: 'Practice priority topics and track mastery over time.',
  },
];

export const RUBRIC_RESULTS = [
  { criterion: 'Concept accuracy', score: '3.5 / 4' },
  { criterion: 'Method and reasoning', score: '3 / 3' },
  { criterion: 'Completeness', score: '2 / 3' },
];

export const ROLE_BENEFITS = [
  {
    id: 'for-students',
    eyebrow: '04  /  BUILT FOR YOU',
    title: 'For students',
    description:
      'Get unstuck faster, find weak topics, and build a study routine you can keep.',
    modalKey: 'student',
  },
  {
    id: 'for-teachers',
    eyebrow: '04  /  BUILT FOR YOU',
    title: 'For teachers',
    description:
      'Build assessments, evaluate responses against a rubric, and identify students who need support.',
    modalKey: 'teacher',
  },
];

export const TESTIMONIALS = [
  {
    quote:
      '“I knew what to practice next, instead of just seeing what I got wrong.”',
    author: 'Alex Morgan  ·  Grade 10 student',
  },
  {
    quote:
      '“The rubric makes it much easier to review why a response earned each mark.”',
    author: 'Maya Patel  ·  Computer Science teacher',
  },
];

export const FAQS = [
  {
    question: 'Does AI replace the teacher’s judgment?',
    answer:
      'No. The rubric and evidence are visible so a teacher can review scores before sharing them.',
  },
  {
    question: 'Can I assess handwritten answers?',
    answer:
      'The evaluator includes a handwriting image upload and a PDF input.',
  },
  {
    question: 'What can I try in the demo?',
    answer:
      'Use the sample assessment, open the student workspace, or switch roles from the role screen.',
  },
];
