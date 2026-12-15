import { useEffect, useState } from 'react';
import adminWeeklyChart from '../assets/admin-weekly-chart.svg';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { dashboardService } from '../services/dashboardService';

export const ADMIN_KPIS = [
  { code: '01   /   Total Students', value: '2,480', note: '↑ 12.4% this term' },
  { code: '02   /   Total Teachers', value: '186', note: '↑ 18 this term' },
  { code: '03   /   Total Courses', value: '64', note: '8 added this month' },
  { code: '04   /   Total Examinations', value: '1,372', note: '↑ 16.8% this term' },
  { code: '05   /   Active Users', value: '842', note: 'Past 7 days' },
];

export const COURSE_ACTIVITY = [
  { name: 'Mathematics', pct: 88, color: 'bg-[#5b5fef]' },
  { name: 'Computer Science', pct: 82, color: 'bg-[#5b5fef]' },
  { name: 'Physics', pct: 69, color: 'bg-[#5b5fef]' },
  { name: 'English', pct: 60, color: 'bg-[#eaa74a]' },
];

const PREVIEW_USERS = [
  { name: 'Alex Morgan', role: 'Student', lastActive: 'Today, 09:42', status: 'Active' },
  { name: 'Maya Patel', role: 'Teacher', lastActive: 'Today, 08:15', status: 'Active' },
  { name: 'Noah Brooks', role: 'Student', lastActive: 'Yesterday', status: 'Active' },
];

export function AdminBottomCards({ cardClass, headingText, mutedText, pillBtn, navigate }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-[12px]">
      <div className={`border rounded-[16px] p-[18px] flex flex-col items-start gap-[12px] ${cardClass}`}>
        <p className="font-mono text-[10px] leading-[14px] text-[#4549c3]">
          SYSTEM HEALTH
        </p>
        <h3 className={`font-display font-extrabold text-[17px] leading-[24px] ${headingText}`}>
          All systems operational
        </h3>
        <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
          API, authentication and reporting · healthy
        </p>
        <button
          type="button"
          onClick={() => navigate('admin', 'admin')}
          className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
        >
          View details →
        </button>
      </div>

      <div className={`border rounded-[16px] p-[18px] flex flex-col items-start gap-[12px] ${cardClass}`}>
        <p className="font-mono text-[10px] leading-[14px] text-[#4549c3]">
          RECENT ACTIVITY
        </p>
        <h3 className={`font-display font-extrabold text-[17px] leading-[24px] ${headingText}`}>
          18 teacher accounts added
        </h3>
        <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
          Most recent import · Today
        </p>
        <button
          type="button"
          onClick={() => navigate('users', 'admin')}
          className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
        >
          View details →
        </button>
      </div>

      <div className={`border rounded-[16px] p-[18px] flex flex-col items-start gap-[12px] ${cardClass}`}>
        <p className="font-mono text-[10px] leading-[14px] text-[#4549c3]">
          COURSE STATISTICS
        </p>
        <h3 className={`font-display font-extrabold text-[17px] leading-[24px] ${headingText}`}>
          64 courses live
        </h3>
        <p className={`font-sans text-[12px] leading-[17px] ${mutedText}`}>
          Computer Science leads new enrollments.
        </p>
        <button
          type="button"
          onClick={() => navigate('users', 'admin')}
          className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
        >
          View details →
        </button>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { darkMode, period, isAuthenticated, setActiveOverlay, navigate, showToast } = useApp();
  const [live, setLive] = useState(null);
  const [aiMonitor, setAiMonitor] = useState(null);
  const [nvidiaModelInput, setNvidiaModelInput] = useState('');
  const [geminiModelInput, setGeminiModelInput] = useState('');
  const [savingAiConfig, setSavingAiConfig] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    dashboardService
      .getAdmin()
      .then((data) => setLive(data))
      .catch(() => {});
    dashboardService
      .getAdminAIMonitoring()
      .then((snap) => {
        setAiMonitor(snap);
        if (snap?.nvidia?.model) setNvidiaModelInput(snap.nvidia.model);
        if (snap?.gemini?.model) setGeminiModelInput(snap.gemini.model);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const handleSaveAiConfig = async (resetBreakers = false) => {
    setSavingAiConfig(true);
    try {
      const updated = await dashboardService.updateAdminAIConfig({
        nvidia_model: nvidiaModelInput.trim() || undefined,
        gemini_model: geminiModelInput.trim() || undefined,
        reset_circuit_breakers: resetBreakers,
      });
      setAiMonitor(updated);
      showToast(resetBreakers ? 'Circuit breakers reset & config saved.' : 'AI provider models updated.');
    } catch (err) {
      showToast(err?.message || 'Admin authorization required to update AI configuration.');
    } finally {
      setSavingAiConfig(false);
    }
  };

  const adminKpis = live
    ? [
        { code: '01   /   Total Students', value: String(live.total_students ?? 0), note: 'Live profiles' },
        { code: '02   /   Total Teachers', value: String(live.total_teachers ?? 0), note: 'Verified educators' },
        { code: '03   /   Total Courses', value: String(live.total_courses ?? 0), note: 'Active catalog' },
        { code: '04   /   Total Examinations', value: String(live.total_examinations ?? 0), note: `${live.total_evaluations ?? 0} evaluated` },
        { code: '05   /   Active Users', value: String(live.active_users ?? 0), note: 'Registered accounts' },
      ]
    : ADMIN_KPIS;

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
      breadcrumb="Admin workspace   /   Platform overview"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-[4px]">
          <p className="font-mono text-[11px] text-[#5b5fef] whitespace-pre">
            {'MONDAY  /  WORKSPACE OVERVIEW'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[37px] leading-[1.3] ${headingText}`}>
            Platform overview
          </h1>
          <p className={`font-sans text-[14px] ${mutedText}`}>
            Monitor adoption, academic operations, and platform health.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('users', 'admin')}
          className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[8px] font-sans font-semibold text-[12px] text-white"
        >
          Manage users
        </button>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-[12px]">
        {adminKpis.map((kpi) => (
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

      {/* User Management Preview Table */}
      <div className={`border rounded-[16px] p-[18px] flex flex-col gap-[12px] ${cardClass}`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className={`font-display font-extrabold text-[20px] ${headingText}`}>
            User management
          </h2>
          <button
            type="button"
            onClick={() => navigate('users', 'admin')}
            className={`cursor-pointer px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
          >
            View all
          </button>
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

            {PREVIEW_USERS.map((u, idx) => (
              <div
                key={u.name}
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

      {/* AI Provider Monitoring (Primary: NVIDIA NIM, Backup: Google Gemini) */}
      <div className={`border rounded-[16px] p-[18px] flex flex-col gap-[14px] ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] leading-[14px] text-[#5b5fef]">
              DUAL-PROVIDER AI ORCHESTRATION
            </p>
            <h2 className={`font-display font-extrabold text-[20px] ${headingText}`}>
              AI Provider Monitoring
            </h2>
          </div>
          <span className={`px-[12px] py-[7px] rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}>
            Active:{' '}
            {aiMonitor?.active_provider === 'gemini'
              ? 'Gemini Backup'
              : aiMonitor?.active_provider === 'unavailable'
                ? 'Unavailable'
                : 'NVIDIA NIM (Primary)'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-[10px]">
          {[
            { label: 'NVIDIA Status', value: aiMonitor?.nvidia?.status || 'healthy' },
            { label: 'Gemini Status', value: aiMonitor?.gemini?.status || 'healthy' },
            { label: 'Total Requests', value: String(aiMonitor?.total_requests ?? 0) },
            { label: 'Succeeded / Failed', value: `${aiMonitor?.successful_requests ?? 0} / ${aiMonitor?.failed_requests ?? 0}` },
            { label: 'Avg Response', value: `${aiMonitor?.average_response_time_ms ?? 0} ms` },
            { label: 'Auto Switches', value: String(aiMonitor?.automatic_provider_switches ?? 0) },
          ].map((m) => (
            <div
              key={m.label}
              className={`rounded-[10px] p-[12px] border ${
                darkMode ? 'bg-[#222447] border-[#313363]' : 'bg-[#f8fafc] border-[#e3e8f0]'
              }`}
            >
              <p className={`font-sans text-[11px] font-semibold ${mutedText}`}>{m.label}</p>
              <p className={`font-display font-extrabold text-[16px] mt-1 capitalize ${headingText}`}>
                {m.value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-end">
          <label className="flex flex-col gap-1">
            <span className={`font-sans text-[11px] font-semibold ${mutedText}`}>
              Primary Model (NVIDIA NIM)
            </span>
            <input
              type="text"
              value={nvidiaModelInput}
              onChange={(e) => setNvidiaModelInput(e.target.value)}
              placeholder="meta/llama-3.3-70b-instruct"
              className={`border rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-[#5b5fef] ${
                darkMode
                  ? 'bg-[#222447] border-[#313363] text-white'
                  : 'bg-[#f8fafc] border-[#e3e8f0] text-[#172033]'
              }`}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={`font-sans text-[11px] font-semibold ${mutedText}`}>
              Backup Model (Google Gemini)
            </span>
            <input
              type="text"
              value={geminiModelInput}
              onChange={(e) => setGeminiModelInput(e.target.value)}
              placeholder="gemini-3.5-flash-lite"
              className={`border rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-[#5b5fef] ${
                darkMode
                  ? 'bg-[#222447] border-[#313363] text-white'
                  : 'bg-[#f8fafc] border-[#e3e8f0] text-[#172033]'
              }`}
            />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={savingAiConfig}
              onClick={() => handleSaveAiConfig(false)}
              className="cursor-pointer disabled:opacity-60 bg-[#5b5fef] hover:bg-[#494cc9] px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] text-white"
            >
              Save Models
            </button>
            <button
              type="button"
              disabled={savingAiConfig}
              onClick={() => handleSaveAiConfig(true)}
              className={`cursor-pointer disabled:opacity-60 px-[12px] py-[8px] rounded-[8px] font-sans font-semibold text-[12px] ${pillBtn}`}
            >
              Reset Breakers
            </button>
          </div>
        </div>

        <div>
          <p className={`font-mono text-[10px] mb-1.5 ${mutedText}`}>
            PROVIDER ERROR HISTORY (RECENT)
          </p>
          {aiMonitor?.error_history?.length > 0 ? (
            <div className="flex flex-col gap-1">
              {aiMonitor.error_history.slice(0, 5).map((err, i) => (
                <div
                  key={`${err.timestamp}-${i}`}
                  className={`flex flex-wrap justify-between gap-2 text-[12px] px-3 py-1.5 rounded-[7px] ${
                    darkMode ? 'bg-[#222447] text-[#fca5a5]' : 'bg-[#fff5f5] text-[#a3373a]'
                  }`}
                >
                  <span>
                    <strong>{err.provider.toUpperCase()}</strong> ({err.error_type}): {err.message}
                  </span>
                  <span className={`font-mono text-[11px] ${mutedText}`}>
                    {new Date(err.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className={`font-sans text-[12px] ${mutedText}`}>
              No provider errors recorded.
            </p>
          )}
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
