import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MobileBottomBar, MobileNavMenu } from './MobileNavMenu';

const SIDEBAR_MENUS = {
  student: {
    label: 'STUDENT WORKSPACE',
    items: [
      { id: 'student', icon: '◫', label: 'Dashboard' },
      { id: 'tutor', icon: '✧', label: 'AI Tutor' },
      { id: 'courses', icon: '▥', label: 'My Courses' },
      { id: 'evaluator', icon: '▣', label: 'AI Examination' },
      { id: 'weakness', icon: '◷', label: 'My Performance' },
      { id: 'roadmap-alt', route: 'roadmap', icon: '◇', label: 'Learning Roadmap' },
      { id: 'materials', route: 'tutor', icon: '▤', label: 'Study Materials' },
    ],
  },
  teacher: {
    label: 'TEACHER WORKSPACE',
    items: [
      { id: 'teacher', icon: '◫', label: 'Dashboard' },
      { id: 'teacher-studio', icon: '✦', label: 'Course Studio' },
      { id: 'classes', icon: '▥', label: 'My Classes' },
      { id: 'students', icon: '◎', label: 'Students' },
      { id: 'generator', icon: '✧', label: 'Question Generator' },
      { id: 'evaluator', icon: '▣', label: 'Exam Evaluator' },
      { id: 'results', icon: '◷', label: 'Evaluation Results' },
      { id: 'weakness', icon: '◇', label: 'Learning Insights' },
    ],
  },
  admin: {
    label: 'ADMIN WORKSPACE',
    items: [
      { id: 'admin', icon: '◫', label: 'Dashboard' },
      { id: 'users', icon: '◎', label: 'User Management' },
      { id: 'admin-courses', icon: '▥', label: 'Courses & Classes' },
      { id: 'admin-exams', icon: '▣', label: 'Examinations' },
      { id: 'admin-analytics', icon: '◷', label: 'Platform Analytics' },
    ],
  },
};

export default function WorkspaceLayout({
  workspace = 'student',
  breadcrumb,
  sidebarExtra,
  children,
}) {
  const {
    route,
    darkMode,
    toggleDarkMode,
    navigate,
    setActiveOverlay,
    user,
  } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const menu = SIDEBAR_MENUS[workspace] || SIDEBAR_MENUS.student;
  const profileLabel = user?.full_name?.trim() || user?.email?.split('@')[0] || 'Account';

  const isDark = darkMode;
  const pageBg = isDark ? 'bg-[#111224] text-[#f8f9ff]' : 'bg-[#f8fafc] text-[#172033]';
  const sidebarBg = isDark
    ? 'bg-[#171832] border-r border-[#2a2c4f]'
    : 'bg-white border-r border-[#e3e8f0]';
  const pillBg = isDark
    ? 'bg-[#26284b] hover:bg-[#323562] text-[#bfc2ff]'
    : 'bg-[#eeedff] hover:bg-[#e1dfff] text-[#4549c3]';
  const mutedText = isDark ? 'text-[#a8b5d5]' : 'text-[#64748b]';

  const renderNavItems = () => (
    <div className="flex flex-col gap-[6px] w-full">
      {menu.items.map((item) => {
        const targetRoute = item.route || item.id;
        const active =
          route === item.id ||
          (item.id === 'evaluator' && route === 'results' && workspace === 'student');
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              navigate(targetRoute, workspace);
            }}
            className={`cursor-pointer flex items-center gap-[9px] p-[10px] rounded-[8px] w-full text-left font-sans font-semibold text-[12px] leading-[17px] transition-colors ${
              active
                ? isDark
                  ? 'bg-[#272950] text-[#bfc0ff]'
                  : 'bg-[#eeedff] text-[#4549c3]'
                : isDark
                  ? 'text-[#9aa0c4] hover:bg-[#222447] hover:text-white'
                  : 'text-[#64748b] hover:bg-[#f8fafc] hover:text-[#172033]'
            }`}
          >
            <span className="text-[15px] leading-[21px] text-[#5b5fef] shrink-0">
              {item.icon}
            </span>
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => {
          setDrawerOpen(false);
          toggleDarkMode();
        }}
        className={`cursor-pointer flex items-center gap-[9px] p-[10px] rounded-[8px] w-full text-left font-sans font-semibold text-[12px] leading-[17px] transition-colors ${
          isDark
            ? 'text-[#9aa0c4] hover:bg-[#222447] hover:text-white'
            : 'text-[#64748b] hover:bg-[#f8fafc] hover:text-[#172033]'
        }`}
      >
        <span className="text-[15px] leading-[21px] text-[#5b5fef] shrink-0">
          ⚙
        </span>
        <span>{isDark ? 'Light theme' : 'Dark theme'}</span>
      </button>
    </div>
  );

  return (
    <div className={`min-h-screen w-full flex ${pageBg} transition-colors`}>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col gap-[10px] w-[224px] shrink-0 p-[16px] ${sidebarBg}`}
      >
        <button
          type="button"
          onClick={() => navigate('home')}
          className="cursor-pointer flex items-center gap-[8px] w-full text-left mb-1"
        >
          <span className="bg-[#5b5fef] px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] leading-[17px] text-white shrink-0">
            ✦
          </span>
          <span
            className={`font-display font-extrabold text-[18px] leading-[25px] ${
              isDark ? 'text-white' : 'text-[#172033]'
            }`}
          >
            EduMind AI+
          </span>
        </button>

        <p
          className={`font-mono font-normal text-[10px] leading-[14px] ${mutedText} px-1`}
        >
          {menu.label}
        </p>

        {renderNavItems()}

        {sidebarExtra && <div className="mt-2 flex flex-col gap-3">{sidebarExtra}</div>}

        <div className="mt-auto pt-4 border-t border-[#e3e8f0]/30 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => navigate('roles')}
            className={`cursor-pointer text-left text-[12px] font-semibold px-2 py-1.5 rounded-[8px] ${mutedText} hover:text-[#5b5fef]`}
          >
            ⇄ Switch role
          </button>
          <button
            type="button"
            onClick={() => navigate('home')}
            className={`cursor-pointer text-left text-[12px] font-semibold px-2 py-1.5 rounded-[8px] ${mutedText} hover:text-[#5b5fef]`}
          >
            ← Homepage
          </button>
          <p className={`font-mono text-[10px] px-2 ${mutedText}`}>
            EDUMIND AI+ WORKSPACE
          </p>
        </div>
      </aside>

      {/* Mobile/Tablet Responsive Navigation Menu (Figma 2:5114) */}
      <MobileNavMenu open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      {/* Main Workspace Area */}
      <div className="flex-1 min-w-0 flex flex-col max-w-[1216px] pb-[76px] lg:pb-0">
        {/* Responsive App Bar (< lg, Figma 2:2071) */}
        <header
          className={`lg:hidden sticky top-0 z-30 flex items-center gap-[8px] p-[12px] border-b ${
            isDark
              ? 'bg-[#171835] border-[#272950]'
              : 'bg-white border-[#e3e8f0]'
          }`}
        >
          <button
            type="button"
            onClick={() => navigate('home')}
            className="cursor-pointer bg-[#5b5fef] flex items-center justify-center min-h-[44px] px-[12px] rounded-[9px] font-sans font-semibold text-[13px] text-white shrink-0"
          >
            ✦
          </button>
          <span
            className={`flex-1 font-display font-extrabold text-[19px] leading-[26px] ${
              isDark ? 'text-white' : 'text-[#172033]'
            }`}
          >
            EduMind AI+
          </span>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`cursor-pointer flex items-center min-h-[44px] px-[12px] rounded-[9px] font-sans font-semibold text-[13px] whitespace-pre shrink-0 ${pillBg}`}
          >
            {'☰  Menu'}
          </button>
        </header>

        <div className="flex-1 flex flex-col gap-[18px] p-4 sm:p-5 md:p-[30px]">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center gap-[10px] w-full">
          <p
            className={`flex-1 min-w-[160px] font-sans font-normal text-[13px] leading-[18px] ${mutedText} whitespace-pre-wrap`}
          >
            {breadcrumb}
          </p>

          <button
            type="button"
            onClick={() => setActiveOverlay('notifications')}
            className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] leading-[17px] transition-colors whitespace-nowrap ${pillBg}`}
          >
            Notifications
          </button>

          <button
            type="button"
            onClick={toggleDarkMode}
            className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] leading-[17px] transition-colors whitespace-pre ${pillBg}`}
          >
            {isDark ? '☀  Light mode' : '☾  Dark mode'}
          </button>

          <button
            type="button"
            onClick={() => navigate('roles')}
            className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] leading-[17px] transition-colors whitespace-nowrap ${pillBg}`}
          >
            Switch role
          </button>

          <div
            className={`px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] leading-[17px] whitespace-nowrap ${
              isDark
                ? 'bg-[#5b5fef] text-white'
                : 'bg-[#262650] text-white'
            }`}
          >
            {profileLabel}
          </div>
        </div>

        {children}
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (< lg, Figma 2:2115-2:2122) */}
      <MobileBottomBar workspace={workspace} />
    </div>
  );
}
