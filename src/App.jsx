import AppModals from './components/AppModals';
import AudienceSection from './components/AudienceSection';
import CtaFooter from './components/CtaFooter';
import EvaluatorShowcase from './components/EvaluatorShowcase';
import FaqSection from './components/FaqSection';
import FeaturesSection from './components/FeaturesSection';
import Hero from './components/Hero';
import HowItWorksSection from './components/HowItWorksSection';
import Navbar from './components/Navbar';
import StatsBar from './components/StatsBar';
import TestimonialsSection from './components/TestimonialsSection';
import { AppProvider, useApp } from './context/AppContext';
import { useEffect } from 'react';
import AdminCoursesClasses from './pages/AdminCoursesClasses';
import AdminDashboard from './pages/AdminDashboard';
import AdminExaminations from './pages/AdminExaminations';
import AdminPlatformAnalytics from './pages/AdminPlatformAnalytics';
import AiPersonalTutor from './pages/AiPersonalTutor';
import {
  ForgotPasswordPage,
  LoginPage,
  PasswordResetPage,
  RoleSelectionPage,
  StudentRegistrationPage,
  TeacherRegistrationPage,
} from './pages/AuthPages';
import CoursePlayer from './pages/CoursePlayer';
import EvaluationResults from './pages/EvaluationResults';
import ExamEvaluator from './pages/ExamEvaluator';
import LearningRoadmap from './pages/LearningRoadmap';
import MyCourses from './pages/MyCourses';
import QuestionPaperGenerator from './pages/QuestionPaperGenerator';
import StudentDashboard from './pages/StudentDashboard';
import TeacherClasses from './pages/TeacherClasses';
import TeacherCourseStudio from './pages/TeacherCourseStudio';
import TeacherDashboard from './pages/TeacherDashboard';
import TeacherStudents from './pages/TeacherStudents';
import UserManagement from './pages/UserManagement';
import WeaknessDetector from './pages/WeaknessDetector';

function HomepageView() {
  const { navigate } = useApp();

  const handleAction = (key) => {
    const routeMap = {
      login: ['login'],
      roles: ['roles'],
      tutor: ['tutor', 'student'],
      evaluator: ['evaluator', 'teacher'],
      weakness: ['weakness', 'student'],
      student: ['student', 'student'],
      teacher: ['teacher', 'teacher'],
    };
    const [target, targetRole] = routeMap[key] || ['roles'];
    navigate(target, targetRole);
  };

  return (
    <div className="min-h-screen w-full bg-white text-[#172033] font-sans flex flex-col">
      <Navbar onOpenModal={handleAction} />
      <main className="flex-1 flex flex-col">
        <Hero onOpenModal={handleAction} />
        <StatsBar />
        <FeaturesSection onOpenModal={handleAction} />
        <HowItWorksSection />
        <EvaluatorShowcase onOpenModal={handleAction} />
        <AudienceSection onOpenModal={handleAction} />
        <TestimonialsSection />
        <FaqSection />
      </main>
      <CtaFooter onOpenModal={handleAction} />
    </div>
  );
}

function AppRouter() {
  const { route, toast, user, authLoading, navigate } = useApp();

  const studentRoutes = new Set([
    'student', 'courses', 'course-player', 'tutor', 'evaluator', 'results', 'weakness', 'roadmap',
  ]);
  const teacherRoutes = new Set([
    'teacher', 'classes', 'students', 'teacher-studio', 'generator', 'evaluator', 'results',
  ]);
  const adminRoutes = new Set([
    ...studentRoutes, ...teacherRoutes, 'admin', 'users', 'admin-courses', 'admin-exams', 'admin-analytics',
  ]);
  const needsAuthentication = studentRoutes.has(route) || teacherRoutes.has(route) || adminRoutes.has(route);
  const allowed = user && (
    (user.role === 'student' && studentRoutes.has(route)) ||
    (user.role === 'teacher' && teacherRoutes.has(route)) ||
    (user.role === 'admin' && adminRoutes.has(route))
  );
  const homeRoute = user?.role === 'teacher' ? 'teacher' : user?.role === 'admin' ? 'admin' : 'student';

  useEffect(() => {
    if (user && needsAuthentication && !allowed) navigate(homeRoute, user.role);
  }, [user, needsAuthentication, allowed, homeRoute, navigate]);

  if (authLoading && needsAuthentication) {
    return <main className="min-h-screen grid place-items-center text-slate-600" role="status">Loading your session…</main>;
  }
  if (needsAuthentication && !user) return <LoginPage />;
  if (needsAuthentication && !allowed) return null;

  const renderPage = () => {
    switch (route) {
      case 'login':
        return <LoginPage />;
      case 'roles':
        return <RoleSelectionPage />;
      case 'signup-student':
        return <StudentRegistrationPage />;
      case 'signup-teacher':
        return <TeacherRegistrationPage />;
      case 'forgot-password':
        return <ForgotPasswordPage />;
      case 'reset-password':
        return <PasswordResetPage />;
      case 'student':
        return <StudentDashboard />;
      case 'courses':
        return <MyCourses />;
      case 'course-player':
        return <CoursePlayer />;
      case 'tutor':
        return <AiPersonalTutor />;
      case 'evaluator':
        return <ExamEvaluator />;
      case 'results':
        return <EvaluationResults />;
      case 'weakness':
        return <WeaknessDetector />;
      case 'roadmap':
        return <LearningRoadmap />;
      case 'teacher':
        return <TeacherDashboard />;
      case 'classes':
        return <TeacherClasses />;
      case 'students':
        return <TeacherStudents />;
      case 'teacher-studio':
        return <TeacherCourseStudio />;
      case 'generator':
        return <QuestionPaperGenerator />;
      case 'admin':
        return <AdminDashboard />;
      case 'users':
        return <UserManagement />;
      case 'admin-courses':
        return <AdminCoursesClasses />;
      case 'admin-exams':
        return <AdminExaminations />;
      case 'admin-analytics':
        return <AdminPlatformAnalytics />;
      case 'home':
      default:
        return <HomepageView />;
    }
  };

  return (
    <>
      {renderPage()}
      <AppModals />
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#171835] text-white border border-[#5b5fef]/40 px-4 py-3 rounded-[12px] shadow-lg font-sans text-[13px] font-medium flex items-center gap-2"
        >
          <span className="text-[#bfc0ff]">✦</span>
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
