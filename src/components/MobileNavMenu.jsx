import { useEffect } from 'react';
import { useApp } from '../context/AppContext';

const MENU_LINKS = [
  { label: 'Home', route: 'home' },
  { label: 'Login', route: 'login' },
  { label: 'Student Dashboard', route: 'student', role: 'student' },
  { label: 'My Courses', route: 'courses', role: 'student' },
  { label: 'AI Tutor', route: 'tutor', role: 'student' },
  { label: 'AI Examination Evaluator', route: 'evaluator', role: 'teacher' },
  { label: 'Learning Roadmap', route: 'roadmap', role: 'student' },
  { label: 'Teacher Dashboard', route: 'teacher', role: 'teacher' },
  { label: 'My Classes', route: 'classes', role: 'teacher' },
  { label: 'Students', route: 'students', role: 'teacher' },
  { label: 'Admin Dashboard', route: 'admin', role: 'admin' },
  { label: 'User Management', route: 'users', role: 'admin' },
  { label: 'Courses & Classes', route: 'admin-courses', role: 'admin' },
  { label: 'Examinations', route: 'admin-exams', role: 'admin' },
  { label: 'Platform Analytics', route: 'admin-analytics', role: 'admin' },
];

export function MobileNavMenu({ open, onClose }) {
  const { route, darkMode, navigate } = useApp();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation menu"
      className="lg:hidden fixed inset-0 z-50 flex items-start justify-end bg-[#171835]/60 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-[374px] rounded-[16px] p-[16px] shadow-xl flex flex-col gap-[8px] ${
          darkMode
            ? 'bg-[#171835] border border-[#272950]'
            : 'bg-white border border-[#e3e8f0]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className={`cursor-pointer flex items-center min-h-[44px] px-[12px] rounded-[8px] w-full font-sans font-semibold text-[14px] text-left whitespace-pre transition-colors ${
            darkMode
              ? 'bg-[#272950] hover:bg-[#313363] text-[#bfc0ff]'
              : 'bg-[#ededff] hover:bg-[#e1dfff] text-[#4045ad]'
          }`}
        >
          {'✕  Close menu'}
        </button>

        {MENU_LINKS.map((item) => {
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => {
                onClose();
                navigate(item.route, item.role);
              }}
              className={`cursor-pointer flex items-center min-h-[44px] px-[12px] rounded-[8px] w-full font-sans font-semibold text-[14px] text-left transition-colors ${
                active
                  ? 'bg-[#5b5fef] text-white'
                  : darkMode
                    ? 'bg-[#222447] hover:bg-[#2d305c] text-[#bfc0ff]'
                    : 'bg-[#ededff] hover:bg-[#e1dfff] text-[#4045ad]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MobileBottomBar({ workspace = 'student' }) {
  const { route, darkMode, navigate } = useApp();

  const homeRoute =
    workspace === 'admin'
      ? 'admin'
      : workspace === 'teacher'
        ? 'teacher'
        : 'student';

  const tabs = [
    { label: '◫ Home', route: homeRoute, role: workspace },
    { label: '✦ Tutor', route: 'tutor', role: 'student' },
    { label: '▣ Exam', route: 'evaluator', role: workspace === 'admin' ? 'teacher' : workspace },
    { label: '◇ Plan', route: 'roadmap', role: 'student' },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className={`lg:hidden fixed bottom-0 inset-x-0 z-40 border-t px-3 py-2 flex items-center justify-around gap-2 ${
        darkMode
          ? 'bg-[#171835]/95 border-[#272950] backdrop-blur-sm'
          : 'bg-white/95 border-[#e3e8f0] backdrop-blur-sm'
      }`}
    >
      {tabs.map((tab) => {
        const active =
          route === tab.route ||
          (tab.route === 'evaluator' && route === 'results');
        return (
          <button
            key={tab.label}
            type="button"
            onClick={() => navigate(tab.route, tab.role)}
            className={`cursor-pointer flex-1 flex items-center justify-center min-h-[44px] px-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] whitespace-nowrap transition-colors ${
              active
                ? 'bg-[#5b5fef] text-white'
                : darkMode
                  ? 'bg-[#272950] text-[#bfc0ff]'
                  : 'bg-[#eeedff] text-[#484cc9]'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
