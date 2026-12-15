-- ============================================================================
-- EduMind AI+ — Initial PostgreSQL / Supabase Schema (20 Tables + RLS)
-- Migration: 001_initial_schema.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. profiles
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'admin')),
  academic_level TEXT,
  grade TEXT,
  avatar_url TEXT,
  learning_streak INTEGER NOT NULL DEFAULT 0 CHECK (learning_streak >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper: check current user's role from profiles (never user_metadata).
-- Keep this after the table declaration so fresh databases can resolve it.
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT role FROM public.profiles WHERE id = (SELECT auth.uid());
$$;

-- ============================================================================
-- 2. subjects
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  code TEXT UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_subjects_updated_at
  BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. topics
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('beginner', 'easy', 'medium', 'intermediate', 'hard', 'advanced')),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, name)
);

CREATE INDEX IF NOT EXISTS idx_topics_subject_id ON public.topics(subject_id);

CREATE TRIGGER trg_topics_updated_at
  BEFORE UPDATE ON public.topics
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. courses
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  academic_level TEXT,
  total_lessons INTEGER NOT NULL DEFAULT 0 CHECK (total_lessons >= 0),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_courses_subject_id ON public.courses(subject_id);

CREATE TRIGGER trg_courses_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 5. classes
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  grade TEXT,
  academic_year TEXT,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_classes_course_id ON public.classes(course_id);

CREATE TRIGGER trg_classes_updated_at
  BEFORE UPDATE ON public.classes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 6. class_memberships
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.class_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (class_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_class_memberships_class_id ON public.class_memberships(class_id);
CREATE INDEX IF NOT EXISTS idx_class_memberships_student_id ON public.class_memberships(student_id);

CREATE TRIGGER trg_class_memberships_updated_at
  BEFORE UPDATE ON public.class_memberships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. teacher_assignments
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.teacher_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (teacher_id, class_id, subject_id)
);

CREATE INDEX IF NOT EXISTS idx_teacher_assignments_teacher_id ON public.teacher_assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_assignments_class_id ON public.teacher_assignments(class_id);

CREATE TRIGGER trg_teacher_assignments_updated_at
  BEFORE UPDATE ON public.teacher_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 8. enrollments
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  completed_lessons INTEGER NOT NULL DEFAULT 0 CHECK (completed_lessons >= 0),
  progress_percentage NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'paused')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, course_id)
);

CREATE INDEX IF NOT EXISTS idx_enrollments_student_id ON public.enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON public.enrollments(course_id);

CREATE TRIGGER trg_enrollments_updated_at
  BEFORE UPDATE ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 9. study_materials
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.study_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file_path TEXT,
  mime_type TEXT,
  extracted_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_study_materials_uploaded_by ON public.study_materials(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_study_materials_course_id ON public.study_materials(course_id);

CREATE TRIGGER trg_study_materials_updated_at
  BEFORE UPDATE ON public.study_materials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 10. chat_sessions
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New Conversation',
  subject TEXT,
  mode TEXT NOT NULL DEFAULT 'detailed_explanation',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON public.chat_sessions(user_id);

CREATE TRIGGER trg_chat_sessions_updated_at
  BEFORE UPDATE ON public.chat_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 11. chat_messages
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  mode TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON public.chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON public.chat_messages(user_id);

CREATE TRIGGER trg_chat_messages_updated_at
  BEFORE UPDATE ON public.chat_messages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 12. examinations
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.examinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  topic TEXT,
  academic_level TEXT,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  maximum_marks NUMERIC(6,2) NOT NULL CHECK (maximum_marks > 0),
  duration_minutes INTEGER DEFAULT 60 CHECK (duration_minutes > 0),
  scheduled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examinations_created_by ON public.examinations(created_by);
CREATE INDEX IF NOT EXISTS idx_examinations_class_id ON public.examinations(class_id);

CREATE TRIGGER trg_examinations_updated_at
  BEFORE UPDATE ON public.examinations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 13. questions
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  examination_id UUID NOT NULL REFERENCES public.examinations(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  model_answer TEXT NOT NULL,
  marking_rubric JSONB NOT NULL DEFAULT '[]'::jsonb,
  maximum_marks NUMERIC(6,2) NOT NULL CHECK (maximum_marks > 0),
  topic TEXT,
  difficulty TEXT DEFAULT 'medium',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_questions_examination_id ON public.questions(examination_id);

CREATE TRIGGER trg_questions_updated_at
  BEFORE UPDATE ON public.questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 14. student_answers
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.student_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  examination_id UUID REFERENCES public.examinations(id) ON DELETE SET NULL,
  question_id UUID REFERENCES public.questions(id) ON DELETE SET NULL,
  original_answer TEXT,
  extracted_answer TEXT,
  storage_path TEXT,
  file_mime_type TEXT,
  ocr_confidence NUMERIC(5,2),
  ocr_warning TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_answers_student_id ON public.student_answers(student_id);
CREATE INDEX IF NOT EXISTS idx_student_answers_examination_id ON public.student_answers(examination_id);

CREATE TRIGGER trg_student_answers_updated_at
  BEFORE UPDATE ON public.student_answers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 15. evaluation_results
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.evaluation_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  examination_id UUID REFERENCES public.examinations(id) ON DELETE SET NULL,
  question_id UUID REFERENCES public.questions(id) ON DELETE SET NULL,
  student_answer_id UUID REFERENCES public.student_answers(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  topic TEXT NOT NULL,
  question_text TEXT NOT NULL,
  original_answer TEXT,
  extracted_answer TEXT,
  ai_total_marks NUMERIC(6,2) NOT NULL CHECK (ai_total_marks >= 0),
  final_total_marks NUMERIC(6,2) NOT NULL CHECK (final_total_marks >= 0),
  maximum_marks NUMERIC(6,2) NOT NULL CHECK (maximum_marks > 0),
  percentage NUMERIC(5,2) NOT NULL CHECK (percentage >= 0 AND percentage <= 100),
  grade TEXT NOT NULL,
  correct_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  incorrect_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_feedback TEXT NOT NULL DEFAULT '',
  final_feedback TEXT NOT NULL DEFAULT '',
  improvement_suggestions JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommended_topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  topic_performance JSONB NOT NULL DEFAULT '[]'::jsonb,
  marking_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
  evaluation_confidence TEXT NOT NULL DEFAULT 'medium' CHECK (evaluation_confidence IN ('low', 'medium', 'high')),
  requires_teacher_review BOOLEAN NOT NULL DEFAULT TRUE,
  evaluation_status TEXT NOT NULL DEFAULT 'provisional' CHECK (evaluation_status IN ('provisional', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  teacher_comments TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_ai_marks_le_max CHECK (ai_total_marks <= maximum_marks),
  CONSTRAINT chk_final_marks_le_max CHECK (final_total_marks <= maximum_marks)
);

CREATE INDEX IF NOT EXISTS idx_evaluation_results_student_id ON public.evaluation_results(student_id);
CREATE INDEX IF NOT EXISTS idx_evaluation_results_subject ON public.evaluation_results(subject);
CREATE INDEX IF NOT EXISTS idx_evaluation_results_topic ON public.evaluation_results(topic);
CREATE INDEX IF NOT EXISTS idx_evaluation_results_created_at ON public.evaluation_results(created_at DESC);

CREATE TRIGGER trg_evaluation_results_updated_at
  BEFORE UPDATE ON public.evaluation_results
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 16. student_performance
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.student_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  topic TEXT NOT NULL,
  attempts_count INTEGER NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
  average_percentage NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (average_percentage >= 0 AND average_percentage <= 100),
  mastery_level TEXT NOT NULL DEFAULT 'developing' CHECK (mastery_level IN ('weak', 'developing', 'strong')),
  last_assessed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject, topic)
);

CREATE INDEX IF NOT EXISTS idx_student_performance_student_id ON public.student_performance(student_id);

CREATE TRIGGER trg_student_performance_updated_at
  BEFORE UPDATE ON public.student_performance
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 17. learning_roadmaps
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.learning_roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  goal TEXT,
  academic_level TEXT,
  weekly_hours NUMERIC(4,1) NOT NULL DEFAULT 5.0 CHECK (weekly_hours > 0),
  overall_progress NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (overall_progress >= 0 AND overall_progress <= 100),
  weekly_schedule JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_roadmaps_student_id ON public.learning_roadmaps(student_id);

CREATE TRIGGER trg_learning_roadmaps_updated_at
  BEFORE UPDATE ON public.learning_roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 18. roadmap_tasks
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.roadmap_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES public.learning_roadmaps(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  week_number INTEGER NOT NULL DEFAULT 1 CHECK (week_number >= 1),
  title TEXT NOT NULL,
  topic TEXT,
  description TEXT,
  estimated_minutes INTEGER NOT NULL DEFAULT 30 CHECK (estimated_minutes > 0),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_roadmap_id ON public.roadmap_tasks(roadmap_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_student_id ON public.roadmap_tasks(student_id);

CREATE TRIGGER trg_roadmap_tasks_updated_at
  BEFORE UPDATE ON public.roadmap_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 19. generated_question_papers
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.generated_question_papers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  grade TEXT NOT NULL,
  academic_level TEXT,
  topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  difficulty TEXT NOT NULL,
  total_marks NUMERIC(6,2) NOT NULL CHECK (total_marks > 0),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  answer_key JSONB NOT NULL DEFAULT '[]'::jsonb,
  marking_scheme JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_generated_papers_teacher_id ON public.generated_question_papers(teacher_id);

CREATE TRIGGER trg_generated_question_papers_updated_at
  BEFORE UPDATE ON public.generated_question_papers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 20. notifications
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);

CREATE TRIGGER trg_notifications_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — Enabled on ALL 20 tables
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generated_question_papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1
      FROM public.class_memberships cm
      JOIN public.teacher_assignments ta ON ta.class_id = cm.class_id
      WHERE cm.student_id = profiles.id AND ta.teacher_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "profiles_update_own_non_role" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()) OR public.current_user_role() = 'admin')
  WITH CHECK (
    (id = (SELECT auth.uid()) AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (SELECT auth.uid())))
    OR public.current_user_role() = 'admin'
  );

-- Catalog tables (subjects, topics, courses): readable by authenticated, writable by admin/teacher
CREATE POLICY "subjects_select_auth" ON public.subjects FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "subjects_manage_admin" ON public.subjects FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "topics_select_auth" ON public.topics FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "topics_manage_admin" ON public.topics FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "courses_select_auth" ON public.courses FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "courses_manage_admin_teacher" ON public.courses FOR ALL TO authenticated
  USING (public.current_user_role() IN ('admin', 'teacher'))
  WITH CHECK (public.current_user_role() IN ('admin', 'teacher'));

-- Classes, memberships, teacher_assignments
CREATE POLICY "classes_select_authorized" ON public.classes FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'admin'
    OR created_by = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.teacher_assignments ta WHERE ta.class_id = classes.id AND ta.teacher_id = (SELECT auth.uid()))
    OR EXISTS (SELECT 1 FROM public.class_memberships cm WHERE cm.class_id = classes.id AND cm.student_id = (SELECT auth.uid()))
  );

CREATE POLICY "class_memberships_select_authorized" ON public.class_memberships FOR SELECT TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    OR public.current_user_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.teacher_assignments ta WHERE ta.class_id = class_memberships.class_id AND ta.teacher_id = (SELECT auth.uid()))
  );

CREATE POLICY "teacher_assignments_select_authorized" ON public.teacher_assignments FOR SELECT TO authenticated
  USING (teacher_id = (SELECT auth.uid()) OR public.current_user_role() = 'admin');

-- Enrollments
CREATE POLICY "enrollments_own_or_admin" ON public.enrollments FOR SELECT TO authenticated
  USING (student_id = (SELECT auth.uid()) OR public.current_user_role() = 'admin');
CREATE POLICY "enrollments_insert_own" ON public.enrollments FOR INSERT TO authenticated
  WITH CHECK (student_id = (SELECT auth.uid()) OR public.current_user_role() = 'admin');
CREATE POLICY "enrollments_update_own" ON public.enrollments FOR UPDATE TO authenticated
  USING (student_id = (SELECT auth.uid()) OR public.current_user_role() = 'admin')
  WITH CHECK (student_id = (SELECT auth.uid()) OR public.current_user_role() = 'admin');

-- Study materials
CREATE POLICY "study_materials_select_auth" ON public.study_materials FOR SELECT TO authenticated
  USING (uploaded_by = (SELECT auth.uid()) OR public.current_user_role() IN ('teacher', 'admin'));
CREATE POLICY "study_materials_insert_own" ON public.study_materials FOR INSERT TO authenticated
  WITH CHECK (uploaded_by = (SELECT auth.uid()));

-- Chat sessions & messages (strict ownership)
CREATE POLICY "chat_sessions_own" ON public.chat_sessions FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "chat_messages_own" ON public.chat_messages FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Examinations & questions
CREATE POLICY "examinations_select_auth" ON public.examinations FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "examinations_manage_teacher_admin" ON public.examinations FOR ALL TO authenticated
  USING (created_by = (SELECT auth.uid()) OR public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() IN ('teacher', 'admin'));

CREATE POLICY "questions_select_auth" ON public.questions FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "questions_manage_teacher_admin" ON public.questions FOR ALL TO authenticated
  USING (public.current_user_role() IN ('teacher', 'admin'))
  WITH CHECK (public.current_user_role() IN ('teacher', 'admin'));

-- Student answers & evaluation results
CREATE POLICY "student_answers_select_authorized" ON public.student_answers FOR SELECT TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    OR public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.class_memberships cm
      JOIN public.teacher_assignments ta ON ta.class_id = cm.class_id
      WHERE cm.student_id = student_answers.student_id AND ta.teacher_id = (SELECT auth.uid())
    )
  );
CREATE POLICY "student_answers_insert_own" ON public.student_answers FOR INSERT TO authenticated
  WITH CHECK (student_id = (SELECT auth.uid()) OR public.current_user_role() IN ('teacher', 'admin'));

CREATE POLICY "evaluation_results_select_authorized" ON public.evaluation_results FOR SELECT TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    OR public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.class_memberships cm
      JOIN public.teacher_assignments ta ON ta.class_id = cm.class_id
      WHERE cm.student_id = evaluation_results.student_id AND ta.teacher_id = (SELECT auth.uid())
    )
  );
CREATE POLICY "evaluation_results_insert_authorized" ON public.evaluation_results FOR INSERT TO authenticated
  WITH CHECK (student_id = (SELECT auth.uid()) OR public.current_user_role() IN ('teacher', 'admin'));
CREATE POLICY "evaluation_results_update_teacher_admin" ON public.evaluation_results FOR UPDATE TO authenticated
  USING (
    public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.class_memberships cm
      JOIN public.teacher_assignments ta ON ta.class_id = cm.class_id
      WHERE cm.student_id = evaluation_results.student_id AND ta.teacher_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (public.current_user_role() IN ('teacher', 'admin'));

-- Student performance
CREATE POLICY "student_performance_select_authorized" ON public.student_performance FOR SELECT TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    OR public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.class_memberships cm
      JOIN public.teacher_assignments ta ON ta.class_id = cm.class_id
      WHERE cm.student_id = student_performance.student_id AND ta.teacher_id = (SELECT auth.uid())
    )
  );

-- Learning roadmaps & tasks (strict ownership)
CREATE POLICY "learning_roadmaps_own" ON public.learning_roadmaps FOR ALL TO authenticated
  USING (student_id = (SELECT auth.uid()) OR public.current_user_role() = 'admin')
  WITH CHECK (student_id = (SELECT auth.uid()) OR public.current_user_role() = 'admin');

CREATE POLICY "roadmap_tasks_own" ON public.roadmap_tasks FOR ALL TO authenticated
  USING (student_id = (SELECT auth.uid()) OR public.current_user_role() = 'admin')
  WITH CHECK (student_id = (SELECT auth.uid()) OR public.current_user_role() = 'admin');

-- Generated question papers (teacher-only ownership + admin)
CREATE POLICY "generated_papers_teacher_own" ON public.generated_question_papers FOR ALL TO authenticated
  USING (teacher_id = (SELECT auth.uid()) OR public.current_user_role() = 'admin')
  WITH CHECK (teacher_id = (SELECT auth.uid()) AND public.current_user_role() IN ('teacher', 'admin'));

-- Notifications (own only)
CREATE POLICY "notifications_own" ON public.notifications FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
