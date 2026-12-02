CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE IF NOT EXISTS private.pysmanaba_admin_auth (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  pin_hash text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE private.pysmanaba_admin_auth ENABLE ROW LEVEL SECURITY;

INSERT INTO private.pysmanaba_admin_auth (id, pin_hash)
VALUES (1, extensions.crypt('smanaba2026', extensions.gen_salt('bf')))
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.pysmanaba_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token text NOT NULL UNIQUE,
  student_name text NOT NULL,
  class_name text NOT NULL,
  nisn text,
  login_at timestamptz NOT NULL DEFAULT now(),
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  end_reason text NOT NULL DEFAULT 'active' CHECK (end_reason IN ('active', 'logout', 'idle_timeout')),
  progress_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  completed_chapters integer NOT NULL DEFAULT 0,
  total_chapters integer NOT NULL DEFAULT 4,
  average_score integer NOT NULL DEFAULT 0,
  is_course_completed boolean NOT NULL DEFAULT false,
  total_violations integer NOT NULL DEFAULT 0,
  violations_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pysmanaba_sessions_created_at
  ON public.pysmanaba_sessions (created_at DESC) WHERE NOT is_deleted;
CREATE INDEX IF NOT EXISTS idx_pysmanaba_sessions_class_name
  ON public.pysmanaba_sessions (class_name) WHERE NOT is_deleted;

CREATE TABLE IF NOT EXISTS public.pysmanaba_code_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid REFERENCES public.pysmanaba_sessions(id),
  session_token text NOT NULL,
  student_name text NOT NULL,
  class_name text NOT NULL,
  nisn text,
  exam_title text NOT NULL DEFAULT 'Ulangan Harian Python',
  code text NOT NULL,
  stdin_input text NOT NULL DEFAULT '',
  output_text text NOT NULL DEFAULT '',
  is_success boolean NOT NULL DEFAULT true,
  error_text text,
  execution_time_ms integer NOT NULL DEFAULT 0,
  teacher_score integer CHECK (teacher_score IS NULL OR (teacher_score >= 0 AND teacher_score <= 100)),
  teacher_notes text,
  is_deleted boolean NOT NULL DEFAULT false,
  submitted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pysmanaba_submissions_submitted_at
  ON public.pysmanaba_code_submissions (submitted_at DESC) WHERE NOT is_deleted;
CREATE INDEX IF NOT EXISTS idx_pysmanaba_submissions_session_id
  ON public.pysmanaba_code_submissions (session_id) WHERE NOT is_deleted;
CREATE INDEX IF NOT EXISTS idx_pysmanaba_submissions_session_token
  ON public.pysmanaba_code_submissions (session_token) WHERE NOT is_deleted;
CREATE INDEX IF NOT EXISTS idx_pysmanaba_submissions_class_name
  ON public.pysmanaba_code_submissions (class_name) WHERE NOT is_deleted;

CREATE TABLE IF NOT EXISTS public.pysmanaba_exam_config (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  exam_title text NOT NULL DEFAULT 'Ulangan Harian Python',
  exam_instructions text NOT NULL DEFAULT 'Kerjakan soal ulangan harian pemrograman Python di editor, uji dengan tombol Jalankan Program (Run), lalu tekan tombol Kirim Jawaban Ulangan ke Guru.',
  is_exam_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.pysmanaba_exam_config (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.pysmanaba_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pysmanaba_code_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pysmanaba_exam_config ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.pysmanaba_exam_config TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'pysmanaba_exam_config'
      AND policyname = 'Public read exam config'
  ) THEN
    CREATE POLICY "Public read exam config"
      ON public.pysmanaba_exam_config
      FOR SELECT
      TO anon, authenticated
      USING (true);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION private.pysmanaba_check_admin_pin(p_pin text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_hash text;
BEGIN
  IF p_pin IS NULL OR length(trim(p_pin)) = 0 THEN
    RETURN false;
  END IF;
  SELECT pin_hash INTO v_hash FROM private.pysmanaba_admin_auth WHERE id = 1;
  IF v_hash IS NULL THEN
    RETURN false;
  END IF;
  RETURN extensions.crypt(p_pin, v_hash) = v_hash;
END;
$$;

CREATE OR REPLACE FUNCTION public.pysmanaba_sync_session(
  p_session_token text,
  p_student_name text,
  p_class_name text,
  p_nisn text DEFAULT NULL,
  p_login_at timestamptz DEFAULT now(),
  p_progress_json jsonb DEFAULT '[]'::jsonb,
  p_completed_chapters integer DEFAULT 0,
  p_total_chapters integer DEFAULT 4,
  p_average_score integer DEFAULT 0,
  p_is_course_completed boolean DEFAULT false,
  p_total_violations integer DEFAULT 0,
  p_violations_json jsonb DEFAULT '[]'::jsonb,
  p_end_reason text DEFAULT 'active'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id uuid;
  v_safe_reason text;
BEGIN
  IF p_session_token IS NULL OR length(trim(p_session_token)) < 16 THEN
    RAISE EXCEPTION 'Invalid session token';
  END IF;

  v_safe_reason := CASE
    WHEN p_end_reason IN ('active', 'logout', 'idle_timeout') THEN p_end_reason
    ELSE 'active'
  END;

  INSERT INTO public.pysmanaba_sessions (
    session_token, student_name, class_name, nisn, login_at,
    last_activity_at, ended_at, end_reason, progress_json,
    completed_chapters, total_chapters, average_score,
    is_course_completed, total_violations, violations_json, updated_at
  )
  VALUES (
    trim(p_session_token),
    trim(p_student_name),
    trim(p_class_name),
    NULLIF(trim(COALESCE(p_nisn, '')), ''),
    COALESCE(p_login_at, now()),
    now(),
    CASE WHEN v_safe_reason = 'active' THEN NULL ELSE now() END,
    v_safe_reason,
    COALESCE(p_progress_json, '[]'::jsonb),
    COALESCE(p_completed_chapters, 0),
    COALESCE(p_total_chapters, 4),
    COALESCE(p_average_score, 0),
    COALESCE(p_is_course_completed, false),
    COALESCE(p_total_violations, 0),
    COALESCE(p_violations_json, '[]'::jsonb),
    now()
  )
  ON CONFLICT (session_token) DO UPDATE SET
    student_name = EXCLUDED.student_name,
    class_name = EXCLUDED.class_name,
    nisn = EXCLUDED.nisn,
    last_activity_at = now(),
    ended_at = CASE WHEN v_safe_reason = 'active' THEN public.pysmanaba_sessions.ended_at ELSE now() END,
    end_reason = v_safe_reason,
    progress_json = EXCLUDED.progress_json,
    completed_chapters = EXCLUDED.completed_chapters,
    total_chapters = EXCLUDED.total_chapters,
    average_score = EXCLUDED.average_score,
    is_course_completed = EXCLUDED.is_course_completed,
    total_violations = EXCLUDED.total_violations,
    violations_json = EXCLUDED.violations_json,
    updated_at = now()
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.pysmanaba_submit_code(
  p_session_token text,
  p_student_name text,
  p_class_name text,
  p_nisn text DEFAULT NULL,
  p_exam_title text DEFAULT 'Ulangan Harian Python',
  p_code text DEFAULT '',
  p_stdin_input text DEFAULT '',
  p_output_text text DEFAULT '',
  p_is_success boolean DEFAULT true,
  p_error_text text DEFAULT NULL,
  p_execution_time_ms integer DEFAULT 0
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_session_id uuid;
  v_sub_id uuid;
BEGIN
  IF p_session_token IS NULL OR length(trim(p_session_token)) < 16 THEN
    RAISE EXCEPTION 'Invalid session token';
  END IF;
  IF p_code IS NULL OR length(trim(p_code)) = 0 THEN
    RAISE EXCEPTION 'Code cannot be empty';
  END IF;

  SELECT id INTO v_session_id
  FROM public.pysmanaba_sessions
  WHERE session_token = trim(p_session_token);

  IF v_session_id IS NULL THEN
    INSERT INTO public.pysmanaba_sessions (
      session_token, student_name, class_name, nisn
    )
    VALUES (
      trim(p_session_token),
      trim(p_student_name),
      trim(p_class_name),
      NULLIF(trim(COALESCE(p_nisn, '')), '')
    )
    RETURNING id INTO v_session_id;
  END IF;

  INSERT INTO public.pysmanaba_code_submissions (
    session_id, session_token, student_name, class_name, nisn,
    exam_title, code, stdin_input, output_text, is_success,
    error_text, execution_time_ms
  )
  VALUES (
    v_session_id,
    trim(p_session_token),
    trim(p_student_name),
    trim(p_class_name),
    NULLIF(trim(COALESCE(p_nisn, '')), ''),
    COALESCE(NULLIF(trim(p_exam_title), ''), 'Ulangan Harian Python'),
    p_code,
    COALESCE(p_stdin_input, ''),
    COALESCE(p_output_text, ''),
    COALESCE(p_is_success, true),
    p_error_text,
    COALESCE(p_execution_time_ms, 0)
  )
  RETURNING id INTO v_sub_id;

  UPDATE public.pysmanaba_sessions
  SET last_activity_at = now(), updated_at = now()
  WHERE id = v_session_id;

  RETURN v_sub_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.pysmanaba_get_student_submissions(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_result jsonb;
BEGIN
  IF p_session_token IS NULL OR length(trim(p_session_token)) < 16 THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'exam_title', s.exam_title,
        'is_success', s.is_success,
        'submitted_at', s.submitted_at,
        'teacher_score', s.teacher_score,
        'teacher_notes', s.teacher_notes
      )
      ORDER BY s.submitted_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_result
  FROM public.pysmanaba_code_submissions s
  WHERE s.session_token = trim(p_session_token)
    AND NOT s.is_deleted;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.pysmanaba_admin_verify_pin(p_admin_pin text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RETURN private.pysmanaba_check_admin_pin(p_admin_pin);
END;
$$;

CREATE OR REPLACE FUNCTION public.pysmanaba_admin_get_dashboard(p_admin_pin text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_sessions jsonb;
  v_submissions jsonb;
  v_exam_config jsonb;
BEGIN
  IF NOT private.pysmanaba_check_admin_pin(p_admin_pin) THEN
    RAISE EXCEPTION 'Unauthorized: PIN Admin salah' USING ERRCODE = '28P01';
  END IF;

  SELECT COALESCE(
    jsonb_agg(to_jsonb(s) ORDER BY s.updated_at DESC),
    '[]'::jsonb
  )
  INTO v_sessions
  FROM public.pysmanaba_sessions s
  WHERE NOT s.is_deleted;

  SELECT COALESCE(
    jsonb_agg(to_jsonb(c) ORDER BY c.submitted_at DESC),
    '[]'::jsonb
  )
  INTO v_submissions
  FROM public.pysmanaba_code_submissions c
  WHERE NOT c.is_deleted;

  SELECT to_jsonb(e)
  INTO v_exam_config
  FROM public.pysmanaba_exam_config e
  WHERE e.id = 1;

  RETURN jsonb_build_object(
    'sessions', v_sessions,
    'submissions', v_submissions,
    'examConfig', v_exam_config
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.pysmanaba_admin_grade_submission(
  p_admin_pin text,
  p_submission_id uuid,
  p_teacher_score integer,
  p_teacher_notes text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.pysmanaba_check_admin_pin(p_admin_pin) THEN
    RAISE EXCEPTION 'Unauthorized: PIN Admin salah' USING ERRCODE = '28P01';
  END IF;

  UPDATE public.pysmanaba_code_submissions
  SET
    teacher_score = p_teacher_score,
    teacher_notes = NULLIF(trim(COALESCE(p_teacher_notes, '')), '')
  WHERE id = p_submission_id
    AND NOT is_deleted;

  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.pysmanaba_admin_delete_session(
  p_admin_pin text,
  p_session_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.pysmanaba_check_admin_pin(p_admin_pin) THEN
    RAISE EXCEPTION 'Unauthorized: PIN Admin salah' USING ERRCODE = '28P01';
  END IF;

  UPDATE public.pysmanaba_sessions
  SET is_deleted = true, updated_at = now()
  WHERE id = p_session_id;
  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.pysmanaba_admin_delete_submission(
  p_admin_pin text,
  p_submission_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.pysmanaba_check_admin_pin(p_admin_pin) THEN
    RAISE EXCEPTION 'Unauthorized: PIN Admin salah' USING ERRCODE = '28P01';
  END IF;

  UPDATE public.pysmanaba_code_submissions
  SET is_deleted = true
  WHERE id = p_submission_id;
  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.pysmanaba_admin_clear_all(
  p_admin_pin text,
  p_target text DEFAULT 'all'
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.pysmanaba_check_admin_pin(p_admin_pin) THEN
    RAISE EXCEPTION 'Unauthorized: PIN Admin salah' USING ERRCODE = '28P01';
  END IF;

  IF p_target = 'submissions' THEN
    UPDATE public.pysmanaba_code_submissions SET is_deleted = true WHERE NOT is_deleted;
  ELSIF p_target = 'sessions' THEN
    UPDATE public.pysmanaba_sessions SET is_deleted = true, updated_at = now() WHERE NOT is_deleted;
  ELSIF p_target = 'all' THEN
    UPDATE public.pysmanaba_code_submissions SET is_deleted = true WHERE NOT is_deleted;
    UPDATE public.pysmanaba_sessions SET is_deleted = true, updated_at = now() WHERE NOT is_deleted;
  ELSE
    RAISE EXCEPTION 'Invalid target';
  END IF;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.pysmanaba_admin_update_exam_config(
  p_admin_pin text,
  p_exam_title text,
  p_exam_instructions text,
  p_is_exam_active boolean
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.pysmanaba_check_admin_pin(p_admin_pin) THEN
    RAISE EXCEPTION 'Unauthorized: PIN Admin salah' USING ERRCODE = '28P01';
  END IF;

  UPDATE public.pysmanaba_exam_config
  SET
    exam_title = COALESCE(NULLIF(trim(p_exam_title), ''), 'Ulangan Harian Python'),
    exam_instructions = COALESCE(trim(p_exam_instructions), ''),
    is_exam_active = COALESCE(p_is_exam_active, true),
    updated_at = now()
  WHERE id = 1;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.pysmanaba_admin_change_pin(
  p_current_pin text,
  p_new_pin text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.pysmanaba_check_admin_pin(p_current_pin) THEN
    RAISE EXCEPTION 'Unauthorized: PIN lama salah' USING ERRCODE = '28P01';
  END IF;
  IF p_new_pin IS NULL OR length(trim(p_new_pin)) < 4 THEN
    RAISE EXCEPTION 'PIN baru minimal 4 karakter';
  END IF;

  UPDATE private.pysmanaba_admin_auth
  SET
    pin_hash = extensions.crypt(trim(p_new_pin), extensions.gen_salt('bf')),
    updated_at = now()
  WHERE id = 1;

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.pysmanaba_sync_session(text, text, text, text, timestamptz, jsonb, integer, integer, integer, boolean, integer, jsonb, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pysmanaba_submit_code(text, text, text, text, text, text, text, text, boolean, text, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pysmanaba_get_student_submissions(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pysmanaba_admin_verify_pin(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pysmanaba_admin_get_dashboard(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pysmanaba_admin_grade_submission(text, uuid, integer, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pysmanaba_admin_delete_session(text, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pysmanaba_admin_delete_submission(text, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pysmanaba_admin_clear_all(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pysmanaba_admin_update_exam_config(text, text, text, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pysmanaba_admin_change_pin(text, text) TO anon, authenticated;
