CREATE OR REPLACE FUNCTION public.pysmanaba_check_already_submitted(
  p_session_token text,
  p_student_name text,
  p_class_name text,
  p_exam_title text DEFAULT 'Ulangan Harian Python'
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_exam_title text;
  v_exists boolean;
BEGIN
  v_exam_title := COALESCE(NULLIF(trim(p_exam_title), ''), 'Ulangan Harian Python');

  SELECT EXISTS (
    SELECT 1
    FROM public.pysmanaba_code_submissions s
    WHERE NOT s.is_deleted
      AND (
        (p_session_token IS NOT NULL AND length(trim(p_session_token)) >= 16 AND s.session_token = trim(p_session_token))
        OR (
          lower(trim(s.student_name)) = lower(trim(COALESCE(p_student_name, '')))
          AND lower(trim(s.class_name)) = lower(trim(COALESCE(p_class_name, '')))
          AND lower(trim(s.exam_title)) = lower(trim(v_exam_title))
        )
      )
  ) INTO v_exists;

  RETURN COALESCE(v_exists, false);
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
  v_exam_title text;
  v_already boolean;
BEGIN
  IF p_session_token IS NULL OR length(trim(p_session_token)) < 16 THEN
    RAISE EXCEPTION 'Invalid session token';
  END IF;
  IF p_code IS NULL OR length(trim(p_code)) = 0 THEN
    RAISE EXCEPTION 'Code cannot be empty';
  END IF;

  v_exam_title := COALESCE(NULLIF(trim(p_exam_title), ''), 'Ulangan Harian Python');

  SELECT EXISTS (
    SELECT 1
    FROM public.pysmanaba_code_submissions s
    WHERE NOT s.is_deleted
      AND (
        s.session_token = trim(p_session_token)
        OR (
          lower(trim(s.student_name)) = lower(trim(p_student_name))
          AND lower(trim(s.class_name)) = lower(trim(p_class_name))
          AND lower(trim(s.exam_title)) = lower(trim(v_exam_title))
        )
      )
  ) INTO v_already;

  IF v_already THEN
    RAISE EXCEPTION 'Anda sudah mengirim jawaban untuk ulangan ini. Setiap siswa hanya dapat mengirim 1 kali.' USING ERRCODE = '23505';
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
    v_exam_title,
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

GRANT EXECUTE ON FUNCTION public.pysmanaba_check_already_submitted(text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pysmanaba_submit_code(text, text, text, text, text, text, text, text, boolean, text, integer) TO anon, authenticated;
