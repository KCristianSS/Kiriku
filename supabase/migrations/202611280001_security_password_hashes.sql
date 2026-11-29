-- Migración de seguridad: garantizar extensión pgcrypto y convertir contraseñas heredadas a hash BCrypt ($2a$10$...)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

UPDATE public.usuarios
SET password = crypt(password, gen_salt('bf', 10)),
    updated_at = NOW()
WHERE password IS NOT NULL
  AND password <> ''
  AND password <> '!INVITE_PENDING'
  AND password !~ '^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$';
