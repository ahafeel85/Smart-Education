import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { authService } from '../services/authService';

function AuthLayout({ children }) {
  const { navigate } = useApp();

  return (
    <div className="min-h-screen w-full bg-white flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <aside
        className="w-full lg:w-[615px] shrink-0 p-8 md:p-[56px] flex flex-col gap-[24px] items-start justify-center"
        style={{
          backgroundImage:
            'linear-gradient(106.87deg, rgb(21, 22, 49) 0%, rgb(48, 48, 113) 101.01%)',
        }}
      >
        <button
          type="button"
          onClick={() => navigate('home')}
          className="cursor-pointer flex items-center gap-[8px]"
        >
          <span className="bg-[#5b5fef] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-white">
            ✦
          </span>
          <span className="font-display font-extrabold text-[19px] leading-[27px] text-white">
            EduMind AI+
          </span>
        </button>

        <p className="font-mono font-normal text-[11px] leading-[15px] text-[#bfc0ff] whitespace-pre-wrap">
          {'✦  LEARN SMARTER. EVALUATE BETTER. GROW FASTER.'}
        </p>

        <h1 className="font-display font-extrabold text-[40px] sm:text-[52px] lg:text-[59px] leading-[1.08] lg:leading-[64px] text-white">
          Make every
          <br />
          study session
          <br />
          count.
        </h1>

        <p className="font-sans font-normal text-[17px] leading-[24px] text-[#d1d1ee]">
          Intelligent tutoring, clearer feedback, and a learning plan that grows
          with you.
        </p>

        <div className="bg-[#28294e] rounded-[16px] p-[20px] w-full flex flex-col gap-[12px]">
          <p className="font-mono font-normal text-[10px] leading-[14px] text-[#bfc0ff]">
            YOUR NEXT MILESTONE
          </p>
          <p className="font-display font-extrabold text-[22px] leading-[31px] text-white">
            Loops and Functions
          </p>
          <p className="font-sans font-semibold text-[14px] leading-[20px] text-[#d6d6f3]">
            ✓  Python Fundamentals
          </p>
          <p className="font-sans font-semibold text-[14px] leading-[20px] text-[#d6d6f3]">
            ✓  Conditional Statements
          </p>
          <p className="font-sans font-semibold text-[14px] leading-[20px] text-[#d6d6f3]">
            ◉  Loops and Functions
          </p>
          <p className="font-sans font-semibold text-[14px] leading-[20px] text-[#d6d6f3]">
            ○  Data Structures
          </p>
        </div>
      </aside>

      {/* Right Auth Panel */}
      <main className="flex-1 bg-white flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-[455px] flex flex-col gap-[15px] p-[18px]">
          {children}
        </div>
      </main>
    </div>
  );
}

function AuthInput({ label, helper, ...props }) {
  return (
    <label className="flex flex-col gap-[5px] w-full">
      <span className="font-sans font-semibold text-[12px] leading-[17px] text-[#172033]">
        {label}
      </span>
      <input
        {...props}
        className="bg-[#f8fafc] border border-[#e3e8f0] rounded-[8px] p-[12px] font-sans text-[13px] leading-[18px] text-[#172033] placeholder:text-[#64748b] outline-none focus:border-[#5b5fef]"
      />
      {helper && (
        <span className="font-sans font-normal text-[11px] leading-[15px] text-[#64748b]">
          {helper}
        </span>
      )}
    </label>
  );
}

export function LoginPage() {
  const { navigate, refreshSession, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await authService.login(email.trim(), password);
      const me = await refreshSession();
      const target = me?.role || 'student';
      showToast(`Signed in as ${me?.full_name || email}`);
      navigate(target, target);
    } catch (err) {
      setError(err?.message || 'Sign-in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = () => {
    const url = authService.getGoogleOAuthUrl();
    if (!url) {
      setError('Google OAuth requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.');
      return;
    }
    window.location.assign(url);
  };

  return (
    <AuthLayout>
      <p className="font-mono text-[10px] leading-[14px] text-[#494cc9] whitespace-pre">
        {'ACCOUNT ACCESS    /    EDUMIND AI+'}
      </p>
      <h2 className="font-display font-extrabold text-[34px] leading-[48px] text-[#172033]">
        Welcome back
      </h2>
      <p className="font-sans text-[14px] leading-[20px] text-[#64748b]">
        Sign in to continue to your workspace.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col items-start gap-[15px] w-full">
        <AuthInput
          label="Email"
          type="email"
          placeholder="you@example.edu"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <AuthInput
          label="Password"
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && (
          <p className="font-sans text-[12px] font-medium text-red-600 bg-red-50 border border-red-200 rounded-[8px] px-3 py-2 w-full">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={() => navigate('forgot-password')}
          className="cursor-pointer bg-white hover:bg-[#f8fafc] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9]"
        >
          Forgot password?
        </button>

        <button
          type="submit"
          disabled={submitting}
          className="cursor-pointer disabled:opacity-60 bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-white transition-colors"
        >
          {submitting ? 'Signing in…' : 'Continue →'}
        </button>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          className="cursor-pointer bg-[#eeedff] hover:bg-[#e1dfff] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9] whitespace-pre transition-colors"
        >
          {'G   Continue with Google'}
        </button>

        <button
          type="button"
          onClick={() => navigate('roles')}
          className="cursor-pointer bg-white hover:bg-[#f8fafc] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9]"
        >
          New here? Create an account
        </button>

        <button
          type="button"
          onClick={() => navigate('home')}
          className="cursor-pointer bg-white hover:bg-[#f8fafc] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9]"
        >
          ← Back to homepage
        </button>
      </form>
    </AuthLayout>
  );
}

export function RoleSelectionPage() {
  const { navigate } = useApp();

  const roles = [
    {
      title: 'Student  →',
      desc: 'Study with AI and follow your roadmap.',
      route: 'student',
      role: 'student',
    },
    {
      title: 'Teacher  →',
      desc: 'Generate papers and evaluate answers.',
      route: 'teacher',
      role: 'teacher',
    },
    {
      title: 'Admin  →',
      desc: 'Review activity and manage users.',
      route: 'admin',
      role: 'admin',
    },
  ];

  return (
    <AuthLayout>
      <p className="font-mono text-[10px] leading-[14px] text-[#494cc9] whitespace-pre">
        {'ACCOUNT ACCESS    /    EDUMIND AI+'}
      </p>
      <h2 className="font-display font-extrabold text-[34px] leading-[48px] text-[#172033]">
        Choose your workspace
      </h2>
      <p className="font-sans text-[14px] leading-[20px] text-[#64748b]">
        Pick a role to explore EduMind AI+.
      </p>

      <div className="flex flex-col gap-[12px] w-full">
        {roles.map((item) => (
          <button
            key={item.role}
            type="button"
            onClick={() => navigate(item.route, item.role)}
            className="cursor-pointer bg-white border border-[#e3e8f0] hover:border-[#5b5fef] rounded-[16px] p-[20px] flex flex-col gap-[8px] text-left transition-colors"
          >
            <span className="font-display font-extrabold text-[18px] leading-[25px] text-[#172033]">
              {item.title}
            </span>
            <span className="font-sans text-[13px] leading-[18px] text-[#64748b]">
              {item.desc}
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-[8px] pt-1">
        <button
          type="button"
          onClick={() => navigate('signup-student')}
          className="cursor-pointer bg-[#eeedff] hover:bg-[#e1dfff] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9]"
        >
          Student signup
        </button>
        <button
          type="button"
          onClick={() => navigate('signup-teacher')}
          className="cursor-pointer bg-[#eeedff] hover:bg-[#e1dfff] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9]"
        >
          Teacher signup
        </button>
      </div>

      <button
        type="button"
        onClick={() => navigate('login')}
        className="cursor-pointer self-start px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9] hover:bg-[#f8fafc]"
      >
        ← Back to login
      </button>
    </AuthLayout>
  );
}

function RegistrationForm({
  heading,
  subtitle,
  submitLabel,
  targetRoute,
  targetRole,
}) {
  const { navigate, refreshSession, showToast } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreed) {
      setError('Please agree to the Terms and Conditions.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await authService.register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role: targetRole,
      });
      if (authService.isSupabaseClientConfigured()) {
        try {
          await authService.login(email.trim(), password);
          await refreshSession();
        } catch {
          // Email confirmation may be enabled in Supabase Auth
        }
      }
      showToast(`Welcome, ${fullName.trim()}! Account registered.`);
      navigate(targetRoute, targetRole);
    } catch (err) {
      setError(err?.message || 'Registration failed. Please verify backend connectivity.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = () => {
    const url = authService.getGoogleOAuthUrl();
    if (!url) {
      setError('Google OAuth requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.');
      return;
    }
    window.location.assign(url);
  };

  return (
    <AuthLayout>
      <p className="font-mono text-[10px] leading-[14px] text-[#494cc9] whitespace-pre">
        {'ACCOUNT ACCESS    /    EDUMIND AI+'}
      </p>
      <h2 className="font-display font-extrabold text-[34px] leading-[48px] text-[#172033]">
        {heading}
      </h2>
      <p className="font-sans text-[14px] leading-[20px] text-[#64748b]">
        {subtitle}
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col items-start gap-[15px] w-full">
        <AuthInput
          label="Full name"
          type="text"
          placeholder="Alex Morgan"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />
        <AuthInput
          label="Email"
          type="email"
          placeholder="alex@example.edu"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <AuthInput
          label="Password"
          type="password"
          placeholder="Minimum 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          helper="Use at least 8 characters."
          required
        />
        <AuthInput
          label="Confirm password"
          type="password"
          placeholder="Re-enter password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        <label className="cursor-pointer flex items-center gap-2 font-sans text-[12px] leading-[17px] text-[#64748b]">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="accent-[#5b5fef] rounded"
          />
          <span>I agree to the Terms and Conditions.</span>
        </label>

        {error && (
          <p className="font-sans text-[12px] font-medium text-red-600 bg-red-50 border border-red-200 rounded-[8px] px-3 py-2 w-full">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="cursor-pointer disabled:opacity-60 bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-white transition-colors"
        >
          {submitting ? 'Creating account…' : submitLabel}
        </button>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          className="cursor-pointer bg-[#eeedff] hover:bg-[#e1dfff] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9] whitespace-pre transition-colors"
        >
          {'G   Continue with Google'}
        </button>

        <button
          type="button"
          onClick={() => navigate('login')}
          className="cursor-pointer bg-white hover:bg-[#f8fafc] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9]"
        >
          ← Back to login
        </button>
      </form>
    </AuthLayout>
  );
}

export function StudentRegistrationPage() {
  return (
    <RegistrationForm
      heading="Create a student account"
      subtitle="Start a more focused learning routine."
      submitLabel="Create student account →"
      targetRoute="student"
      targetRole="student"
    />
  );
}

export function TeacherRegistrationPage() {
  return (
    <RegistrationForm
      heading="Create a teacher account"
      subtitle="Create assessments and review learning progress."
      submitLabel="Create teacher account →"
      targetRoute="teacher"
      targetRole="teacher"
    />
  );
}

export function ForgotPasswordPage() {
  const { navigate, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await authService.requestPasswordReset(email.trim());
      showToast(`Password reset link sent to ${email.trim()}`);
      navigate('login');
    } catch (err) {
      setError(err?.message || 'Could not send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <p className="font-mono text-[10px] leading-[14px] text-[#494cc9] whitespace-pre">
        {'ACCOUNT ACCESS    /    EDUMIND AI+'}
      </p>
      <h2 className="font-display font-extrabold text-[34px] leading-[48px] text-[#172033]">
        Forgot your password?
      </h2>
      <p className="font-sans text-[14px] leading-[20px] text-[#64748b]">
        Enter the email address associated with your account.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col items-start gap-[15px] w-full">
        <AuthInput
          label="Email"
          type="email"
          placeholder="you@example.edu"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        {error && (
          <p className="font-sans text-[12px] font-medium text-red-600 bg-red-50 border border-red-200 rounded-[8px] px-3 py-2 w-full">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="cursor-pointer disabled:opacity-60 bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-white transition-colors"
        >
          {submitting ? 'Sending link…' : 'Send reset link →'}
        </button>

        <button
          type="button"
          onClick={() => navigate('login')}
          className="cursor-pointer bg-white hover:bg-[#f8fafc] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9]"
        >
          ← Back to login
        </button>
      </form>
    </AuthLayout>
  );
}

export function PasswordResetPage() {
  const { navigate, showToast } = useApp();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await authService.updatePassword(password);
      showToast('Password updated! Please sign in.');
      navigate('login');
    } catch (err) {
      setError(err?.message || 'Could not update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <p className="font-mono text-[10px] leading-[14px] text-[#494cc9] whitespace-pre">
        {'ACCOUNT ACCESS    /    EDUMIND AI+'}
      </p>
      <h2 className="font-display font-extrabold text-[34px] leading-[48px] text-[#172033]">
        Set a new password
      </h2>
      <p className="font-sans text-[14px] leading-[20px] text-[#64748b]">
        Choose a password you haven’t used on EduMind AI+.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col items-start gap-[15px] w-full">
        <AuthInput
          label="Password"
          type="password"
          placeholder="Minimum 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          helper="Use at least 8 characters."
          required
        />
        <AuthInput
          label="Confirm password"
          type="password"
          placeholder="Re-enter password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        {error && (
          <p className="font-sans text-[12px] font-medium text-red-600 bg-red-50 border border-red-200 rounded-[8px] px-3 py-2 w-full">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="cursor-pointer disabled:opacity-60 bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-white transition-colors"
        >
          {submitting ? 'Updating password…' : 'Reset password →'}
        </button>

        <button
          type="button"
          onClick={() => navigate('login')}
          className="cursor-pointer bg-white hover:bg-[#f8fafc] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9]"
        >
          ← Back to login
        </button>
      </form>
    </AuthLayout>
  );
}
