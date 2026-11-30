-- Tabla de imágenes para portadas subidas desde el formulario de proyectos
CREATE TABLE IF NOT EXISTS public.imagenes (
  id SERIAL PRIMARY KEY,
  clave TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  url TEXT,
  tipo_mime TEXT,
  datos_base64 TEXT,
  tamano_bytes INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.imagenes
  ADD COLUMN IF NOT EXISTS url TEXT,
  ADD COLUMN IF NOT EXISTS tipo_mime TEXT,
  ADD COLUMN IF NOT EXISTS datos_base64 TEXT,
  ADD COLUMN IF NOT EXISTS tamano_bytes INTEGER,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

