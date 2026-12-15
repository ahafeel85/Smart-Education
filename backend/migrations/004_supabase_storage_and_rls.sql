-- ============================================================================
-- EduMind AI+ — Private Storage Bucket ('exam-submissions') & Secure Policies
-- Migration: 004_supabase_storage_and_rls.sql
-- ============================================================================

-- 1. Create / update private 'exam-submissions' Storage bucket (10 MB, PDF + Images)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'exam-submissions',
  'exam-submissions',
  FALSE,
  10485760,
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = FALSE,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage Object RLS Policies (path convention: <student_uuid>/<submission_file>)
-- Note: Supabase Storage upsert requires INSERT + SELECT + UPDATE policies.

DROP POLICY IF EXISTS "exam_submissions_student_insert" ON storage.objects;
CREATE POLICY "exam_submissions_student_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'exam-submissions'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "exam_submissions_student_select" ON storage.objects;
CREATE POLICY "exam_submissions_student_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'exam-submissions'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "exam_submissions_student_update" ON storage.objects;
CREATE POLICY "exam_submissions_student_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'exam-submissions'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'exam-submissions'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "exam_submissions_student_delete" ON storage.objects;
CREATE POLICY "exam_submissions_student_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'exam-submissions'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

-- Authorized Teachers: SELECT only for students belonging to their assigned classes
DROP POLICY IF EXISTS "exam_submissions_teacher_select" ON storage.objects;
CREATE POLICY "exam_submissions_teacher_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'exam-submissions'
    AND public.current_user_role() = 'teacher'
    AND EXISTS (
      SELECT 1
      FROM public.teacher_assignments ta
      JOIN public.class_memberships cm ON cm.class_id = ta.class_id
      WHERE ta.teacher_id = (SELECT auth.uid())
        AND cm.student_id::text = (storage.foldername(name))[1]
    )
  );

-- Administrators: full management access
DROP POLICY IF EXISTS "exam_submissions_admin_all" ON storage.objects;
CREATE POLICY "exam_submissions_admin_all"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id = 'exam-submissions'
    AND public.current_user_role() = 'admin'
  )
  WITH CHECK (
    bucket_id = 'exam-submissions'
    AND public.current_user_role() = 'admin'
  );
