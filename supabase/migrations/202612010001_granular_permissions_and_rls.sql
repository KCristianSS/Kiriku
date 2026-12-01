-- Permisos granulares por módulo (incluyendo cada etapa de evaluación y publicación)
-- + Activación idempotente de Row Level Security (RLS) en todas las tablas públicas.
-- El backend (Render / Node.js) se conecta por DATABASE_URL y sigue operando con normalidad,
-- mientras la API pública de Supabase (ANON_KEY) queda protegida.

INSERT INTO public.permissions (code, name, description) VALUES
  ('evaluations.initial', 'Evaluación Inicial', 'Validar mayoría de edad (+18) y requisitos de admisión inicial'),
  ('evaluations.technical', 'Evaluación Técnica', 'Valorar perfil técnico y aprobar paso a entrevista'),
  ('evaluations.personal', 'Evaluación Personal', 'Registrar entrevistas personales, motivación y compromiso social'),
  ('evaluations.competency', 'Evaluación por Competencias', 'Calificar trabajo en equipo, liderazgo, comunicación y adaptación'),
  ('evaluations.health', 'Evaluación de Salud', 'Registrar aptitud física y psicológica de los postulantes'),
  ('projects.publish', 'Publicar proyectos', 'Controlar publicación y visibilidad de proyectos aprobados en el catálogo')
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description;

-- Administrador recibe todos los nuevos permisos automáticamente
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code IN (
  'evaluations.initial',
  'evaluations.technical',
  'evaluations.personal',
  'evaluations.competency',
  'evaluations.health',
  'projects.publish'
)
WHERE r.code = 'administrador'
ON CONFLICT DO NOTHING;

-- Evaluador recibe los 5 permisos granulares de evaluación
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code IN (
  'evaluations.initial',
  'evaluations.technical',
  'evaluations.personal',
  'evaluations.competency',
  'evaluations.health'
)
WHERE r.code = 'evaluador'
ON CONFLICT DO NOTHING;

-- Gestor de proyectos recibe permiso de publicación de proyectos
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code IN ('projects.publish')
WHERE r.code = 'gestor_proyectos'
ON CONFLICT DO NOTHING;

-- Activar Row Level Security (RLS) en todas las tablas del esquema public
DO $$
DECLARE
  tbl TEXT;
  tablas TEXT[] := ARRAY[
    'public.usuarios',
    'public.organizaciones',
    'public.proyectos',
    'public.postulantes',
    'public.postulaciones',
    'public.evaluaciones_etapas',
    'public.donaciones',
    'public.donantes',
    'public.receptores',
    'public.entregas_donaciones',
    'public.imagenes',
    'public.roles',
    'public.permissions',
    'public.role_permissions',
    'public.user_roles',
    'public.system_logs',
    'public.receptores_donacion',
    'public.necesidades_donacion'
  ];
BEGIN
  FOREACH tbl IN ARRAY tablas LOOP
    IF to_regclass(tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', tbl);
    END IF;
  END LOOP;
END $$;
