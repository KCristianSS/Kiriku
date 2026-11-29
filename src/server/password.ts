import bcrypt from 'bcryptjs';

export const BCRYPT_COST = 10;
const BCRYPT_HASH_REGEX = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;
export const LOCKED_PASSWORD_SENTINEL = '!INVITE_PENDING';

export function isBcryptHash(value: string | null | undefined): boolean {
  if (typeof value !== 'string') return false;
  return BCRYPT_HASH_REGEX.test(value);
}

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== 'string' || password.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }
  if (password.length > 128) {
    return 'La contraseña no puede superar los 128 caracteres.';
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'La contraseña debe incluir al menos una letra y un número.';
  }
  return null;
}

export async function hashPassword(plainPassword: string): Promise<string> {
  if (typeof plainPassword !== 'string' || plainPassword.length === 0) {
    throw new Error('La contraseña no puede estar vacía');
  }
  return bcrypt.hash(plainPassword, BCRYPT_COST);
}

export async function verifyPassword(
  plainPassword: string,
  storedHash: string | null | undefined
): Promise<boolean> {
  if (typeof plainPassword !== 'string' || plainPassword.length === 0) {
    return false;
  }
  if (!isBcryptHash(storedHash)) {
    return false;
  }
  return bcrypt.compare(plainPassword, storedHash as string);
}

export async function migrateLegacyPlaintextPasswords(
  queryFn: <T = any>(text: string, params?: any[]) => Promise<T[]>
): Promise<number> {
  const rows = await queryFn<{ id: string; password: string }>(
    `SELECT id, password
     FROM public.usuarios
     WHERE password IS NOT NULL
       AND password <> ''
       AND password <> $1`,
    [LOCKED_PASSWORD_SENTINEL]
  );

  let migrated = 0;
  for (const row of rows) {
    if (!isBcryptHash(row.password)) {
      const hashed = await hashPassword(row.password);
      await queryFn(
        `UPDATE public.usuarios
         SET password = $1, updated_at = NOW()
         WHERE id = $2`,
        [hashed, row.id]
      );
      migrated++;
    }
  }
  return migrated;
}
