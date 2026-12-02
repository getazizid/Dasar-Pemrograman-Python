CREATE OR REPLACE FUNCTION public.pysmanaba_admin_delete_submissions_bulk(
  p_admin_pin text,
  p_submission_ids uuid[]
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
BEGIN
  IF NOT private.pysmanaba_check_admin_pin(p_admin_pin) THEN
    RAISE EXCEPTION 'Unauthorized: PIN Admin salah' USING ERRCODE = '28P01';
  END IF;

  IF p_submission_ids IS NULL OR array_length(p_submission_ids, 1) IS NULL THEN
    RETURN 0;
  END IF;

  UPDATE public.pysmanaba_code_submissions
  SET is_deleted = true
  WHERE id = ANY(p_submission_ids)
    AND NOT is_deleted;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.pysmanaba_admin_delete_sessions_bulk(
  p_admin_pin text,
  p_session_ids uuid[]
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
BEGIN
  IF NOT private.pysmanaba_check_admin_pin(p_admin_pin) THEN
    RAISE EXCEPTION 'Unauthorized: PIN Admin salah' USING ERRCODE = '28P01';
  END IF;

  IF p_session_ids IS NULL OR array_length(p_session_ids, 1) IS NULL THEN
    RETURN 0;
  END IF;

  UPDATE public.pysmanaba_sessions
  SET is_deleted = true, updated_at = now()
  WHERE id = ANY(p_session_ids)
    AND NOT is_deleted;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.pysmanaba_admin_delete_submissions_bulk(text, uuid[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pysmanaba_admin_delete_sessions_bulk(text, uuid[]) TO anon, authenticated;
