import { useEffect, useState } from 'react';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useApp } from '../context/AppContext';
import { tutorService } from '../services/tutorService';

const MODE_MAP = {
  'Explain Like I’m 10': 'explain_like_10',
  'Generate Notes': 'generate_notes',
  'Generate Quiz': 'generate_quiz',
  'Summarize Chapter': 'summarize_chapter',
  'Give Examples': 'practice_questions',
  'Create Flashcards': 'generate_flashcards',
};

const TUTOR_ACTIONS = [
  {
    label: 'Explain Like I’m 10',
    outputTitle: 'Simple Analogy — Guessing a Page in a Book',
    bullets: [
      'Imagine looking for page 42 in a 100-page book. Instead of flipping page 1, 2, 3… you open right in the middle (page 50).',
      'Since 42 is smaller than 50, you ignore the entire second half of the book in one move!',
      'Every guess cuts the remaining pages in half, so even a 1,000-page book takes at most 10 guesses.',
    ],
  },
  {
    label: 'Generate Notes',
    outputTitle: 'Generated Study Notes · Binary Search',
    bullets: [
      'Precondition: Input collection must be sorted in monotonic order.',
      'Recurrence: T(n) = T(n / 2) + O(1) → O(log₂ n) worst-case time, O(1) iterative space.',
      'Edge Cases: Empty array (low > high), target at index 0 or n-1, integer overflow in mid = low + (high - low) // 2.',
    ],
  },
  {
    label: 'Generate Quiz',
    outputTitle: 'Quick Check Quiz · 3 Questions',
    bullets: [
      'Q1: How many comparisons at most to search 32 sorted items? (Answer: 5)',
      'Q2: What happens if you run binary search on an unsorted array? (Answer: Incorrect / undefined result)',
      'Q3: What is the space complexity of iterative binary search? (Answer: O(1))',
    ],
  },
  {
    label: 'Summarize Chapter',
    outputTitle: 'Chapter Summary · Divide & Conquer Search',
    bullets: [
      'Linear search inspects O(n) elements; binary search reduces this to O(log n) using sorted order.',
      'Each iteration updates low or high pointers around mid until the target is found or low > high.',
    ],
  },
  {
    label: 'Give Examples',
    outputTitle: 'Worked Examples',
    bullets: [
      'Example 1: Array [2, 5, 8, 12, 16, 23, 38], target 23 → mid=12 (go right) → mid=23 (found in 2 steps).',
      'Example 2: Dictionary lookup, Git bisect debugging, database B-tree index lookups.',
    ],
  },
  {
    label: 'Create Flashcards',
    outputTitle: 'Flashcards Ready (2 Cards)',
    bullets: [
      'Front: Why is binary search O(log n)?  |  Back: Because each comparison eliminates half the remaining elements.',
      'Front: Safe midpoint formula?  |  Back: low + Math.floor((high - low) / 2)',
    ],
  },
];

export default function AiPersonalTutor() {
  const { darkMode, isAuthenticated, showToast } = useApp();
  const [selectedAction, setSelectedAction] = useState(null);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [sessionId, setSessionId] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [providerStatus, setProviderStatus] = useState('nvidia'); // 'nvidia' | 'gemini' | 'unavailable'
  const [fallbackNotice, setFallbackNotice] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;
    tutorService
      .listSessions()
      .then((rows) => {
        if (Array.isArray(rows)) setSessions(rows);
      })
      .catch(() => {});
    tutorService
      .getStatus()
      .then((st) => {
        if (st?.active_provider) setProviderStatus(st.active_provider);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const cardClass = darkMode
    ? 'bg-[#171835] border-[#272950]'
    : 'bg-white border-[#e3e8f0]';
  const headingText = darkMode ? 'text-white' : 'text-[#172033]';
  const mutedText = darkMode ? 'text-[#9aa0c4]' : 'text-[#64748b]';

  const handleLoadSession = async (id) => {
    try {
      const detail = await tutorService.getSession(id);
      setSessionId(id);
      const msgs = detail?.messages || [];
      const paired = [];
      for (let i = 0; i < msgs.length; i += 2) {
        paired.push({
          user: msgs[i]?.content || '',
          ai: msgs[i + 1]?.content || '',
        });
      }
      setMessages(paired);
      setError('');
    } catch (err) {
      showToast(err?.message || 'Could not load conversation.');
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setError('');
    setSending(true);
    try {
      const mode = selectedAction ? MODE_MAP[selectedAction.label] || 'detailed_explanation' : 'detailed_explanation';
      const resp = await tutorService.sendMessage({
        message: trimmed,
        mode,
        session_id: sessionId || undefined,
      });
      if (resp?.session_id) setSessionId(resp.session_id);
      if (resp?.provider) setProviderStatus(resp.provider);
      if (resp?.fallback_used) {
        const notice =
          resp.fallback_notice ||
          'Your primary AI service is temporarily unavailable. EduMind AI has switched to Gemini to continue your session.';
        setFallbackNotice(notice);
        showToast('Switched to Gemini Backup to continue your session.');
      } else {
        setFallbackNotice('');
      }
      setMessages((prev) => [
        ...prev,
        {
          user: trimmed,
          ai: resp?.reply || resp?.assistant_message?.content || 'Response received.',
        },
      ]);
      setInput('');
      if (isAuthenticated) {
        tutorService.listSessions().then((rows) => {
          if (Array.isArray(rows)) setSessions(rows);
        }).catch(() => {});
      }
    } catch (err) {
      if (err?.status === 503 || err?.status === 502 || err?.status === 504) {
        setProviderStatus('unavailable');
      }
      setError(err?.message || 'Our AI tutors are temporarily unavailable. Please try again shortly.');
    } finally {
      setSending(false);
    }
  };

  const sidebarExtra = (
    <div className="flex flex-col gap-3 pt-2 border-t border-[#e3e8f0]/30">
      <button
        type="button"
        onClick={() => {
          setMessages([]);
          setSessionId(null);
          setSelectedAction(null);
          setError('');
        }}
        className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[12px] py-[9px] rounded-[9px] font-sans font-semibold text-[12px] text-white text-left"
      >
        ＋ New Chat
      </button>
      <div>
        <p className={`font-mono text-[10px] mb-1 ${mutedText}`}>
          RECENT CONVERSATIONS
        </p>
        <div className={`text-[12px] flex flex-col gap-1 ${headingText}`}>
          {sessions.length > 0 ? (
            sessions.slice(0, 6).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleLoadSession(s.id)}
                className={`cursor-pointer text-left truncate hover:text-[#5b5fef] ${
                  sessionId === s.id ? 'font-semibold text-[#5b5fef]' : mutedText
                }`}
              >
                {s.title || 'Tutor session'}
              </button>
            ))
          ) : (
            <span className={mutedText}>No saved sessions yet</span>
          )}
        </div>
      </div>
      {error && (
        <p className="text-[11px] text-red-500">{error}</p>
      )}
      <div>
        <p className={`font-mono text-[10px] mb-1 ${mutedText}`}>SUBJECTS</p>
        <div className={`text-[12px] flex flex-col gap-1 ${mutedText}`}>
          <span>Computer Science</span>
          <span>Mathematics</span>
          <span>Physics</span>
        </div>
      </div>
    </div>
  );

  return (
    <WorkspaceLayout
      workspace="student"
      breadcrumb="Student workspace   /   AI Personal Tutor"
      sidebarExtra={sidebarExtra}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-[4px]">
          <p className="font-mono text-[11px] leading-[16px] text-[#5b5fef] whitespace-pre">
            {'✦   EDU INTELLIGENCE'}
          </p>
          <h1 className={`font-display font-extrabold text-[30px] md:text-[38px] leading-[1.3] ${headingText}`}>
            AI Personal Tutor
          </h1>
          <p className={`font-sans text-[14px] leading-[20px] ${mutedText}`}>
            A patient study partner for every question.
          </p>
        </div>

        {/* Subtle Dual-Provider Status Indicator */}
        <span
          className={`inline-flex items-center gap-2 px-[12px] py-[7px] rounded-full border font-sans font-semibold text-[12px] ${
            providerStatus === 'nvidia'
              ? darkMode
                ? 'bg-[#122e24] border-[#1f5642] text-[#6ee7b7]'
                : 'bg-[#e8f8ef] border-[#bdebd1] text-[#087653]'
              : providerStatus === 'gemini'
                ? darkMode
                  ? 'bg-[#2e2612] border-[#594619] text-[#fcd34d]'
                  : 'bg-[#fff7df] border-[#f3d48c] text-[#8a590b]'
                : darkMode
                  ? 'bg-[#361922] border-[#612737] text-[#fca5a5]'
                  : 'bg-[#fff0f0] border-[#f5c2c2] text-[#a3373a]'
          }`}
        >
          <span
            className={`size-2 rounded-full ${
              providerStatus === 'nvidia'
                ? 'bg-[#10b981]'
                : providerStatus === 'gemini'
                  ? 'bg-[#f59e0b]'
                  : 'bg-[#ef4444]'
            }`}
          />
          {providerStatus === 'nvidia'
            ? 'NVIDIA AI — Active'
            : providerStatus === 'gemini'
              ? 'Gemini Backup — Active'
              : 'AI Temporarily Unavailable'}
        </span>
      </div>

      {fallbackNotice && (
        <div
          role="status"
          className={`border rounded-[12px] px-4 py-3 flex items-center justify-between gap-3 font-sans text-[13px] ${
            darkMode
              ? 'bg-[#2e2612] border-[#594619] text-[#fcd34d]'
              : 'bg-[#fff7df] border-[#f3d48c] text-[#8a590b]'
          }`}
        >
          <span>{fallbackNotice}</span>
          <button
            type="button"
            onClick={() => setFallbackNotice('')}
            className="cursor-pointer font-semibold text-[12px] underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Conversation Card */}
      <div className={`border rounded-[16px] p-[20px] flex flex-col gap-[14px] ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={`font-display font-extrabold text-[20px] leading-[29px] ${headingText}`}>
            Binary search, step by step
          </h2>
          <span
            className={`px-[12px] py-[8px] rounded-[9px] font-sans font-semibold text-[12px] ${
              darkMode
                ? 'bg-[#272950] text-[#bfc0ff]'
                : 'bg-[#eeedff] text-[#484cc9]'
            }`}
          >
            Computer Science
          </span>
        </div>

        {/* Student Message */}
        <div
          className={`flex items-center gap-[12px] p-[15px] rounded-[12px] ${
            darkMode ? 'bg-[#272950]' : 'bg-[#eeedff]'
          }`}
        >
          <span className="font-mono text-[11px] text-[#5b5fef] shrink-0">
            ALEX
          </span>
          <p className={`font-sans font-semibold text-[15px] leading-[22px] ${headingText}`}>
            Why does binary search take O(log n) instead of O(n)?
          </p>
        </div>

        {/* AI Explanation */}
        <div
          className={`border rounded-[16px] p-[20px] flex flex-col gap-[12px] ${
            darkMode
              ? 'bg-[#222447] border-[#313363]'
              : 'bg-[#f9faff] border-[#e3e8f0]'
          }`}
        >
          <p className="font-sans font-semibold text-[16px] text-[#5b5fef] whitespace-pre">
            {'✦  EduMind Tutor'}
          </p>
          <p className={`font-sans text-[15px] leading-[22px] ${headingText}`}>
            Binary search doesn’t look at every item. After one comparison, it
            keeps only half the search space. Starting with 16 sorted values,
            the possible search space shrinks like this:
          </p>
          <div className="bg-[#24243d] rounded-[9px] p-[14px] font-mono text-[14px] leading-[20px] text-[#ecebff] overflow-x-auto">
            <p>{'16 → 8 → 4 → 2 → 1   // four halvings'}</p>
            <p>{'16 ÷ 2⁴ = 1   ⟹   log₂(16) = 4'}</p>
          </div>
          <p className={`font-sans text-[14px] leading-[20px] ${mutedText}`}>
            Try it: how many times can you halve 32 values before only one
            remains?
          </p>
        </div>

        {/* Interactive Tutor Actions */}
        <div className="flex flex-wrap gap-[8px]">
          {TUTOR_ACTIONS.map((action) => {
            const active = selectedAction?.label === action.label;
            return (
              <button
                key={action.label}
                type="button"
                onClick={() => setSelectedAction(action)}
                className={`cursor-pointer px-[12px] py-[9px] rounded-[9px] font-sans font-semibold text-[12px] transition-colors ${
                  active
                    ? 'bg-[#5b5fef] text-white'
                    : darkMode
                      ? 'bg-[#272950] hover:bg-[#313363] text-[#bfc0ff]'
                      : 'bg-[#eeedff] hover:bg-[#e1dfff] text-[#484cc9]'
                }`}
              >
                {action.label}
              </button>
            );
          })}
        </div>

        {/* Generated Notes / Output Panel */}
        {selectedAction && (
          <div
            className={`border rounded-[14px] p-[18px] flex flex-col gap-[10px] ${
              darkMode
                ? 'bg-[#1d1f42] border-[#5b5fef]/50'
                : 'bg-[#f8fafc] border-[#bfc0ff]'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] text-[#5b5fef]">
                ✦  AI GENERATED OUTPUT
              </p>
              <button
                type="button"
                onClick={() => setSelectedAction(null)}
                className={`cursor-pointer text-[12px] font-semibold ${mutedText}`}
              >
                Dismiss
              </button>
            </div>
            <h3 className={`font-display font-extrabold text-[18px] ${headingText}`}>
              {selectedAction.outputTitle}
            </h3>
            <ul className="flex flex-col gap-2">
              {selectedAction.bullets.map((b) => (
                <li
                  key={b}
                  className={`font-sans text-[13px] leading-[20px] flex gap-2 ${headingText}`}
                >
                  <span className="text-[#5b5fef] font-bold">•</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Follow-up Messages */}
        {messages.map((msg, i) => (
          <div key={i} className="flex flex-col gap-3">
            <div
              className={`flex items-center gap-[12px] p-[14px] rounded-[12px] ${
                darkMode ? 'bg-[#272950]' : 'bg-[#eeedff]'
              }`}
            >
              <span className="font-mono text-[11px] text-[#5b5fef]">ALEX</span>
              <p className={`font-sans font-semibold text-[14px] ${headingText}`}>
                {msg.user}
              </p>
            </div>
            <div
              className={`border rounded-[14px] p-[16px] flex flex-col gap-2 ${
                darkMode
                  ? 'bg-[#222447] border-[#313363]'
                  : 'bg-[#f9faff] border-[#e3e8f0]'
              }`}
            >
              <p className="font-sans font-semibold text-[14px] text-[#5b5fef]">
                ✦  EduMind Tutor
              </p>
              <p className={`font-sans text-[14px] leading-[21px] ${headingText}`}>
                {msg.ai}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Message Composer */}
      <form
        onSubmit={handleSend}
        className={`border rounded-[16px] p-[16px] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center ${cardClass}`}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question or paste a problem…"
          className={`flex-1 bg-transparent outline-none font-sans text-[14px] ${headingText} placeholder:text-[#64748b]`}
        />
        <button
          type="submit"
          className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[16px] py-[10px] rounded-[9px] font-sans font-semibold text-[12px] text-white transition-colors shrink-0"
        >
          Send →
        </button>
      </form>
    </WorkspaceLayout>
  );
}
