UPDATE private.pysmanaba_admin_auth
SET
  pin_hash = extensions.crypt('SMABAHEBAT2026', extensions.gen_salt('bf')),
  updated_at = now()
WHERE id = 1;
