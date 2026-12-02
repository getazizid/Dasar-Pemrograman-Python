ALTER TABLE public.pysmanaba_exam_config
  ADD COLUMN IF NOT EXISTS hide_material boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.pysmanaba_admin_update_exam_config(
  p_admin_pin text,
  p_exam_title text,
  p_exam_instructions text,
  p_is_exam_active boolean,
  p_hide_material boolean DEFAULT false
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
    hide_material = COALESCE(p_hide_material, false),
    updated_at = now()
  WHERE id = 1;

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.pysmanaba_admin_update_exam_config(text, text, text, boolean, boolean) TO anon, authenticated;
