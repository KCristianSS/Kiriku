import 'dotenv/config';
import { query, dbPool, isDatabaseConfigured } from './supabase';
import { hashPassword, validatePasswordStrength } from './password';

async function seed() {
  if (!isDatabaseConfigured) {
    console.error('❌ DATABASE_URL no está configurada en el entorno (.env).');
    process.exit(1);
  }

  const rawPassword = process.env.SEED_ADMIN_PASSWORD?.trim() || '';
  if (!rawPassword) {
    console.error(
      '❌ Debes definir SEED_ADMIN_PASSWORD en tu .env o entorno antes de ejecutar seed-users.ts (sin contraseñas literales en código).'
    );
    process.exit(1);
  }

  const strengthError = validatePasswordStrength(rawPassword);
  if (strengthError) {
    console.error(`❌ SEED_ADMIN_PASSWORD inválida: ${strengthError}`);
    process.exit(1);
  }

  const passwordHash = await hashPassword(rawPassword);

  await query('ALTER TABLE public.usuarios DROP CONSTRAINT IF EXISTS usuarios_rol_check');
  await query(
    `ALTER TABLE public.usuarios
     ADD CONSTRAINT usuarios_rol_check
     CHECK (rol::text = ANY (ARRAY['admin', 'administrador', 'coordinador', 'evaluador', 'gestor_proyectos', 'socio_territorial', 'voluntario']::text[]))`
  );

  const users = [
    { email: 'admin@kiriku.org', name: 'Administrador Principal', roleCode: 'administrador' },
    { email: 'evaluador@kiriku.org', name: 'Lic. Mariana Ramos (Evaluadora)', roleCode: 'evaluador' },
    { email: 'gestor@kiriku.org', name: 'Ing. Carlos Mendoza (Gestor)', roleCode: 'gestor_proyectos' },
  ];

  for (const u of users) {
    const existing = await query<{ id: string }>(
      'SELECT id FROM auth.users WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [u.email]
    );

    let userId: string;
    if (existing.length === 0) {
      const ins = await query<{ id: string }>(
        `INSERT INTO auth.users (id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
         VALUES (gen_random_uuid(), 'authenticated', 'authenticated', $1, json_build_object('full_name', $2::text), json_build_object('provider', 'email', 'providers', array['email']), NOW(), NOW())
         RETURNING id`,
        [u.email, u.name]
      );
      userId = ins[0].id;
    } else {
      userId = existing[0].id;
    }

    const roleRow = await query<{ id: number }>('SELECT id FROM roles WHERE code = $1', [u.roleCode]);
    if (roleRow.length > 0) {
      await query(
        `INSERT INTO user_roles (user_id, role_id)
         VALUES ($1, $2)
         ON CONFLICT (user_id, role_id) DO NOTHING`,
        [userId, roleRow[0].id]
      );
    }

    await query(
      `INSERT INTO public.usuarios (id, nombre, email, password, rol, activo, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, TRUE, NOW(), NOW())
       ON CONFLICT (email) DO UPDATE
       SET nombre = EXCLUDED.nombre,
           password = EXCLUDED.password,
           rol = EXCLUDED.rol,
           activo = TRUE,
           updated_at = NOW()`,
      [userId, u.name, u.email, passwordHash, u.roleCode]
    );
  }

  const allPub = await query<{ id: string; nombre: string; email: string; rol: string; activo: boolean }>(
    'SELECT id, nombre, email, rol, activo FROM public.usuarios ORDER BY email ASC'
  );
  console.log(`✅ Usuarios sembrados/actualizados con hash BCrypt (${allPub.length} registros):`, allPub);

  await dbPool.end();
}

seed().catch(async (err) => {
  console.error('❌ Error en seed-users:', err);
  await dbPool.end().catch(() => {});
  process.exit(1);
});
