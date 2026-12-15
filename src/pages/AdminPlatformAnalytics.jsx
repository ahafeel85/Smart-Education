import adminWeeklyChart from '../assets/admin-weekly-chart.svg';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { ADMIN_KPIS, COURSE_ACTIVITY } from './AdminDashboard';

const HEALTH_SERVICES = ['API', 'Authentication', 'Reporting'];

export default function AdminPlatformAnalytics() {
  const { darkMode, period, setActiveOverlay, showToast } = useApp();

  const cardClass = darkMode
    ? 'bg-[#171832] border-[#303256]'
    : 'bg-white border-[#e3e8f0]';
  const headingText = darkMode ? 'text-[#f8f9ff]' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#a8b5d5]' : 'text-[#52647d]';
  const accentText = darkMode ? 'text-[#bfc2ff]' : 'text-[#4549c3]';
  const pillBtn = darkMode
    ? 'bg-[#26284b] hover:bg-[#323562] text-[#bfc2ff]'
    : 'bg-[#eeedff] hover:bg-[#e1dfff] text-[#4549c3]';
  const dividerClass = darkMode ? 'border-[#303256]' : 'border-[#e3e8f0]';

  return (
    <WorkspaceLayout
      workspace="admin"
      breadcrumb="Admin workspace   /   Platform Analytics"
    >
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-[5px]">
          <p className={`font-mono text-[11px] leading-[16px] whitespace-pre ${accentText}`}>
            {'ADMIN WORKSPACE  /  PLATFORM ANALYTICS'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[37px] leading-[1.3] ${headingText}`}>
            Platform Analytics
          </h1>
          <p className={`font-sans text-[14px] leading-[21px] ${mutedText}`}>
            Track user adoption, course engagement, and platform health.
          </p>
        </div>

        <button
          type="button"
          onClick={() => showToast('Exported platform analytics report (CSV/PDF)')}
          className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[12px] py-[9px] rounded-[8px] font-sans font-semibold text-[12px] leading-[16px] text-white transition-colors"
        >
          Export report
        </button>
      </div>

      {/* 5 Platform-Wide KPIs */}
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
            <p className="font-sans font-semibold text-[11px] text-[#167052] dark:text-[#76e5c2]">
              {kpi.note}
            </p>
          </div>
        ))}
      </div>

      {/* Engagement Charts */}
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

        <div className={`xl:col-span-5 border rounded-[16px] p-[18px] flex flex-col gap-[10px] ${cardClass}`}>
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
                  darkMode ? 'bg-[#26284b]' : 'bg-[#eeedff]'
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

      {/* Accounts by Role & Platform Health */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-[14px]">
        <div className={`xl:col-span-7 border rounded-[16px] px-[18px] py-[16px] flex flex-col gap-[12px] ${cardClass}`}>
          <div className="flex flex-col gap-[3px]">
            <h2 className={`font-display font-extrabold text-[20px] leading-[27px] ${headingText}`}>
              Accounts by role
            </h2>
            <p className={`font-sans text-[12px] leading-[18px] ${mutedText}`}>
              2,666 student and teacher accounts
            </p>
          </div>

          <div className="flex gap-[2px] w-full h-[12px] rounded-[8px] overflow-hidden">
            <div className="bg-[#5b5fef] h-full w-[93%]" />
            <div className="bg-[#a78bfa] h-full w-[7%]" />
          </div>

          <div className="grid grid-cols-2 gap-[24px]">
            <div className="flex flex-col gap-[3px]">
              <div className="flex items-center gap-[6px]">
                <span className="size-[8px] rounded-full bg-[#5b5fef] inline-block" />
                <span className={`font-sans font-semibold text-[12px] ${mutedText}`}>
                  Students
                </span>
              </div>
              <p className={`font-display font-extrabold text-[23px] leading-[29px] ${headingText}`}>
                2,480
              </p>
              <p className={`font-sans text-[11px] ${mutedText}`}>
                93% of accounts
              </p>
            </div>

            <div className="flex flex-col gap-[3px]">
              <div className="flex items-center gap-[6px]">
                <span className="size-[8px] rounded-full bg-[#a78bfa] inline-block" />
                <span className={`font-sans font-semibold text-[12px] ${mutedText}`}>
                  Teachers
                </span>
              </div>
              <p className={`font-display font-extrabold text-[23px] leading-[29px] ${headingText}`}>
                186
              </p>
              <p className={`font-sans text-[11px] ${mutedText}`}>
                7% of accounts
              </p>
            </div>
          </div>
        </div>

        <div className={`xl:col-span-5 border rounded-[16px] px-[18px] py-[16px] flex flex-col gap-[10px] ${cardClass}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className={`font-display font-extrabold text-[20px] leading-[27px] ${headingText}`}>
              Platform health
            </h2>
            <span
              className={`px-[8px] py-[4px] rounded-[7px] font-sans font-semibold text-[11px] ${
                darkMode
                  ? 'bg-[#183c3d] text-[#76e5c2]'
                  : 'bg-[#e5f6ef] text-[#167052]'
              }`}
            >
              All systems operational
            </span>
          </div>

          <div className="flex flex-col">
            {HEALTH_SERVICES.map((svc, idx) => (
              <div
                key={svc}
                className={`flex items-center justify-between py-[8px] font-sans font-semibold ${
                  idx > 0 ? `border-t ${dividerClass}` : ''
                }`}
              >
                <span className={`text-[13px] ${headingText}`}>{svc}</span>
                <span className="text-[12px] text-[#167052] dark:text-[#76e5c2]">
                  Operational
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
