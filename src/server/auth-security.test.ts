import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Response } from 'express';
import {
  areDevTokensEnabled,
  authenticate,
  requirePermission,
  signAuthToken,
  validateSecurityConfiguration,
  verifyAuthToken,
  type AuthenticatedRequest,
} from './authorization';
import { clearMemoryLogsForTest, setMemoryLogsModeForTest } from './audit-logs';
import {
  hashPassword,
  isBcryptHash,
  LOCKED_PASSWORD_SENTINEL,
  validatePasswordStrength,
  verifyPassword,
} from './password';

function createMockRes() {
  const state: { statusCode: number; body: any } = { statusCode: 200, body: null };
  const res = {
    status(code: number) {
      state.statusCode = code;
      return this;
    },
    json(payload: any) {
      state.body = payload;
      return this;
    },
  } as unknown as Response;
  return { res, state };
}

describe('Seguridad de Autenticación (BCrypt, JWT_SECRET y bloqueo de tokens dev en producción)', () => {
  it('almacena contraseñas con hash BCrypt y rechaza contraseñas incorrectas o texto plano', async () => {
    const plain = 'KirikuSegura2026!';
    const hash = await hashPassword(plain);

    assert.notEqual(hash, plain);
    assert.equal(isBcryptHash(hash), true);
    assert.match(hash, /^\$2[aby]\$10\$/);

    assert.equal(await verifyPassword(plain, hash), true);
    assert.equal(await verifyPassword('ClaveIncorrecta1', hash), false);
    assert.equal(await verifyPassword(plain, plain), false);
    assert.equal(await verifyPassword(plain, LOCKED_PASSWORD_SENTINEL), false);
  });

  it('valida fortaleza mínima de contraseñas', () => {
    assert.notEqual(validatePasswordStrength('12345'), null);
    assert.notEqual(validatePasswordStrength('sololetras'), null);
    assert.notEqual(validatePasswordStrength('12345678'), null);
    assert.equal(validatePasswordStrength('Kiriku2026!'), null);
  });

  it('firma y valida JWT usando JWT_SECRET persistente y rechaza secretos distintos', () => {
    const prevSecret = process.env.JWT_SECRET;
    try {
      process.env.JWT_SECRET = 'secreto-persistente-kiriku-de-32-caracteres-minimo';
      const token = signAuthToken({ sub: 'u-10', email: 'admin@kiriku.org', rol: 'administrador' }, 300);
      const verified = verifyAuthToken(token);
      assert.ok(verified);
      assert.equal(verified?.sub, 'u-10');
      assert.equal(verified?.rol, 'administrador');

      process.env.JWT_SECRET = 'otro-secreto-completamente-distinto-de-prueba';
      assert.equal(verifyAuthToken(token), null);
    } finally {
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
    }
  });

  it('exige JWT_SECRET cuando REQUIRE_PERSISTENT_JWT=true', () => {
    const prevSecret = process.env.JWT_SECRET;
    const prevReq = process.env.REQUIRE_PERSISTENT_JWT;
    try {
      delete process.env.JWT_SECRET;
      process.env.REQUIRE_PERSISTENT_JWT = 'true';
      assert.throws(() => validateSecurityConfiguration(), /JWT_SECRET/);

      process.env.JWT_SECRET = 'secreto-persistente-valido-para-produccion-32bytes';
      assert.doesNotThrow(() => validateSecurityConfiguration());
    } finally {
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
      if (prevReq === undefined) delete process.env.REQUIRE_PERSISTENT_JWT;
      else process.env.REQUIRE_PERSISTENT_JWT = prevReq;
    }
  });

  it('deshabilita explícitamente dev-admin-token y admin-test-token cuando NODE_ENV=production', async () => {
    const prevEnv = process.env.NODE_ENV;
    clearMemoryLogsForTest(true);
    try {
      process.env.NODE_ENV = 'production';
      assert.equal(areDevTokensEnabled(), false);

      for (const devTok of ['dev-admin-token', 'admin-test-token']) {
        const req = { headers: { authorization: `Bearer ${devTok}` } } as AuthenticatedRequest;
        const { res, state } = createMockRes();
        let nextCalled = false;
        await authenticate(req, res, () => {
          nextCalled = true;
        });
        assert.equal(nextCalled, false, `${devTok} no debe autorizarse en producción`);
        assert.equal(state.statusCode, 401);
        assert.match(String(state.body?.error || ''), /deshabilitado/i);
      }

      // Tampoco debe aceptar correos o UUID planos sin firma JWT
      const rawEmailReq = { headers: { authorization: 'Bearer admin@kiriku.org' } } as AuthenticatedRequest;
      const rawEmailRes = createMockRes();
      let emailNext = false;
      await authenticate(rawEmailReq, rawEmailRes.res, () => {
        emailNext = true;
      });
      assert.equal(emailNext, false);
      assert.equal(rawEmailRes.state.statusCode, 401);
    } finally {
      setMemoryLogsModeForTest(false);
      if (prevEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevEnv;
    }
  });

  it('permite acceso autorizado con permiso y deniega (403) sin permiso', () => {
    const guard = requirePermission('projects.review');

    let allowed = false;
    const okRes = createMockRes();
    guard(
      {
        userId: 'u-gestor',
        userEmail: 'gestor@kiriku.org',
        userRole: 'gestor_proyectos',
        permissions: ['projects.review'],
        params: {},
        path: '/proyectos/1/revision',
      } as unknown as AuthenticatedRequest,
      okRes.res,
      () => {
        allowed = true;
      }
    );
    assert.equal(allowed, true);

    let deniedNext = false;
    const deniedRes = createMockRes();
    clearMemoryLogsForTest(true);
    try {
      guard(
        {
          userId: 'u-eval',
          userEmail: 'eval@kiriku.org',
          userRole: 'evaluador',
          permissions: ['applications.read'],
          params: {},
          path: '/proyectos/1/revision',
        } as unknown as AuthenticatedRequest,
        deniedRes.res,
        () => {
          deniedNext = true;
        }
      );
      assert.equal(deniedNext, false);
      assert.equal(deniedRes.state.statusCode, 403);
    } finally {
      setMemoryLogsModeForTest(false);
    }
  });
});
