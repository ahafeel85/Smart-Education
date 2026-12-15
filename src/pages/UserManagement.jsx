import { useEffect, useState } from 'react';
import adminWeeklyChart from '../assets/admin-weekly-chart.svg';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import {
  ADMIN_KPIS,
  AdminBottomCards,
  COURSE_ACTIVITY,
} from './AdminDashboard';

const INITIAL_USERS = [
  { name: 'Alex Morgan', role: 'Student', lastActive: 'Today, 09:42', status: 'Active' },
  { name: 'Maya Patel', role: 'Teacher', lastActive: 'Today, 08:15', status: 'Active' },
  { name: 'Noah Brooks', role: 'Student', lastActive: 'Yesterday', status: 'Active' },
  { name: 'Avery Lin', role: 'Teacher', lastActive: 'May 14', status: 'Invited' },
  { name: 'Sofia Reyes', role: 'Student', lastActive: 'May 12', status: 'Active' },
];

export default function UserManagement() {
  const { darkMode, period, setActiveOverlay, navigate } = useApp();
  const [users, setUsers] = useState(INITIAL_USERS);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');

  useEffect(() => {
    const onAddUser = (e) => {
      const { name, role } = e.detail;
      setUsers((prev) => [
        { name, role, lastActive: 'Just now', status: 'Invited' },
        ...prev,
      ]);
    };
    window.addEventListener('edumind:add-user', onAddUser);
    return () => window.removeEventListener('edumind:add-user', onAddUser);
  }, []);

  const filtered = users.filter((u) => {
    const matchesRole = roleFilter === 'All' || u.role === roleFilter;
    const matchesQuery =
      u.name.toLowerCase().includes(query.toLowerCase()) ||
      u.role.toLowerCase().includes(query.toLowerCase());
    return matchesRole && matchesQuery;
  });

  const cardClass = darkMode
    ? 'bg-[#171835] border-[#272950]'
    : 'bg-white border-[#e3e8f0]';
  const headingText = darkMode ? 'text-white' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#9aa0c4]' : 'text-[#64748b]';
  const pillBtn = darkMode
    ? 'bg-[#272950] hover:bg-[#313363] text-[#bfc0ff]'
    : 'bg-[#eeedff] hover:bg-[#e1dfff] text-[#4549c3]';

  return (
    <WorkspaceLayout
      workspace="admin"
      breadcrumb="Admin workspace   /   User Management"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-[4px]">
          <p className="font-mono text-[11px] text-[#5b5fef] whitespace-pre">
            {'MONDAY  /  WORKSPACE OVERVIEW'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[37px] leading-[1.3] ${headingText}`}>
            User Management
          </h1>
          <p className={`font-sans text-[14px] ${mutedText}`}>
            Review accounts, roles, and enrollment status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveOverlay('invite')}
          className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[8px] font-sans font-semibold text-[12px] text-white"
        >
          ＋ Invite user
        </button>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-[12px]">
        {ADMIN_KPIS.map((kpi) => (
          <div
            key={kpi.code}
            className={`border rounded-[16px] p-[18px] min-h-[120px] flex flex-col gap-[12px] ${cardClass}`}
          >
            <p className={`font-sans font-semibold text-[12px] whitespace-pre ${mutedText}`}>
              {kpi.code}
            </p>
            <p className={`font-display font-extrabold text-[29px] leading-[41px] ${headingText}`}>
              {kpi.value}
            </p>
            <p className="font-sans font-semibold text-[11px] text-[#10b981]">
              {kpi.note}
            </p>
          </div>
        ))}
      </div>

      {/* Table Card */}
      <div className={`border rounded-[16px] p-[18px] flex flex-col gap-[14px] ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={`font-display font-extrabold text-[20px] ${headingText}`}>
            User management ({filtered.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search users…"
              className={`border rounded-[8px] px-3 py-1.5 text-[12px] outline-none focus:border-[#5b5fef] ${
                darkMode
                  ? 'bg-[#222447] border-[#313363] text-white'
                  : 'bg-[#f8fafc] border-[#e3e8f0] text-[#172033]'
              }`}
            />
            {['All', 'Student', 'Teacher'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`cursor-pointer px-3 py-1.5 rounded-[8px] font-sans font-semibold text-[12px] ${
                  roleFilter === r ? 'bg-[#5b5fef] text-white' : pillBtn
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[520px] flex flex-col gap-1">
            <div
              className={`grid grid-cols-4 gap-2 p-[10px] rounded-[7px] font-sans font-semibold text-[12px] ${
                darkMode ? 'bg-[#222447] text-[#9aa0c4]' : 'bg-[#f1f4fa] text-[#64748b]'
              }`}
            >
              <span>Name</span>
              <span>Role</span>
              <span>Last active</span>
              <span>Status</span>
            </div>

            {filtered.map((u, idx) => (
              <div
                key={`${u.name}-${idx}`}
                className={`grid grid-cols-4 gap-2 p-[10px] rounded-[7px] font-sans text-[12px] ${
                  idx % 2 === 1 ? (darkMode ? 'bg-[#1c1e40]' : 'bg-[#fafbfe]') : ''
                }`}
              >
                <span className={`font-semibold ${headingText}`}>{u.name}</span>
                <span className={headingText}>{u.role}</span>
                <span className={headingText}>{u.lastActive}</span>
                <span className="text-[#167052] dark:text-[#10b981] font-medium">
                  {u.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Analytics Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-[14px]">
        <div className={`xl:col-span-7 border rounded-[16px] p-[18px] flex flex-col gap-[12px] ${cardClass}`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className={`font-display font-extrabold text-[20px] ${headingText}`}>
              User growth
            </h2>
            <button
              type="button"
              onClick={() => setActiveOverlay('period')}
              className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
            >
              {period} ⌄
            </button>
          </div>

          <img
            src={adminWeeklyChart}
            alt="Weekly user growth chart"
            width={590}
            height={166}
            className="w-full max-w-[590px] h-auto block"
          />

          <div className={`flex items-center justify-between font-mono text-[11px] ${mutedText}`}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
        </div>

        <div className={`xl:col-span-5 border rounded-[16px] p-[18px] flex flex-col gap-[12px] ${cardClass}`}>
          <h2 className={`font-display font-extrabold text-[20px] ${headingText}`}>
            Course activity
          </h2>

          {COURSE_ACTIVITY.map((c) => (
            <div key={c.name} className="flex flex-col gap-[6px]">
              <div className="flex items-center justify-between">
                <span className={`font-sans font-semibold text-[12px] ${headingText}`}>
                  {c.name}
                </span>
                <span className={`font-mono text-[11px] ${mutedText}`}>
                  {c.pct}%
                </span>
              </div>
              <div
                className={`w-full h-[6px] rounded-[5px] overflow-hidden ${
                  darkMode ? 'bg-[#272950]' : 'bg-[#eeedff]'
                }`}
              >
                <div
                  className={`${c.color} h-full rounded-[5px]`}
                  style={{ width: `${c.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recommended Next Actions */}
      <AdminBottomCards
        cardClass={cardClass}
        headingText={headingText}
        mutedText={mutedText}
        pillBtn={pillBtn}
        navigate={navigate}
      />
    </WorkspaceLayout>
  );
}
