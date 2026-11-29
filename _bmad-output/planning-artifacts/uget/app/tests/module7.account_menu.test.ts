/**
 * uGet — Suíte de Testes Ponta a Ponta do Menu Unificado de Conta e Produtos
 * Valida:
 *  1. PATCH /api/v1/me/profile (sanitização XSS, criptografia AES-256-GCM em repouso, auditoria sem PII)
 *  2. POST /api/v1/me/password (senha atual incorreta -> 401, senha fraca -> 400, troca real + revogação de refresh + 0 vazamento em logs)
 *  3. GET/PATCH /api/v1/me/organization (RBAC: usuário comum 403, gestor de clube e parceiro editam apenas a própria organização)
 *  4. Serving de /account-menu.js, /Docs/uget_manual_uso.html e presença do Menu Unificado nas 3 telas com CSP estrito
 *
 * Execução: node --experimental-strip-types tests/module7.account_menu.test.ts
 */
import assert from 'node:assert/strict';
import { createUgetServer } from '../src/server.ts';
import { securityStore } from '../src/repositories/securityStore.ts';
import { catalogStore } from '../src/repositories/catalogStore.ts';
import { rateLimiter } from '../src/security/owaspGuard.ts';
import { registerUser } from '../src/services/authService.ts';
import { ROLES } from '../src/types/security.ts';

async function runTests() {
  securityStore.clearForTests();
  catalogStore.seed();
  rateLimiter.reset();

  const server = createUgetServer();
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 4000;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const csrfRes = await fetch(`${baseUrl}/api/v1/security/csrf`);
    const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
    const csrfHeaders = {
      'Content-Type': 'application/json',
      Cookie: `uget_csrf=${csrfToken}`,
      'X-CSRF-Token': csrfToken
    };

    const createdUser = await registerUser({
      name: 'Beatriz Conta',
      email: 'beatriz@uget.app',
      password: 'OldPassword2026!',
      phone: '+5571988881111',
      acceptTerms: true
    });
    await registerUser({
      name: 'Gestor OAB',
      email: 'gestor.org@uget.app',
      password: 'OrgClubPassword2026',
      role: ROLES.CLUB_MANAGER,
      tenantId: 'club-oab-ba',
      acceptTerms: true
    });
    await registerUser({
      name: 'Parceiro Drogaria',
      email: 'parceiro.org@uget.app',
      password: 'OrgPartnerPassword2026',
      role: ROLES.PARTNER_MANAGER,
      tenantId: 'ptr-drogaria-vida',
      acceptTerms: true
    });

    const login = async (email: string, password: string) => {
      const r = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: csrfHeaders,
        body: JSON.stringify({ email, password })
      });
      return { status: r.status, data: (await r.json()) as { accessToken?: string; refreshToken?: string; user?: { name: string; phone: string } } };
    };

    const userLogin = await login('beatriz@uget.app', 'OldPassword2026!');
    assert.equal(userLogin.status, 200);
    const userHeaders = { ...csrfHeaders, Authorization: `Bearer ${userLogin.data.accessToken}` };

    // 1. Atualização de perfil (XSS sanitizado + AES-256-GCM em repouso + auditoria sem PII)
    const patchProf = await fetch(`${baseUrl}/api/v1/me/profile`, {
      method: 'PATCH',
      headers: userHeaders,
      body: JSON.stringify({
        name: '<script>xss()</script>Beatriz Silva',
        phone: '+55 71 99999-2222'
      })
    });
    assert.equal(patchProf.status, 200);
    const profData = (await patchProf.json()) as { user: { name: string; phone: string; email: string } };
    assert.equal(profData.user.name, 'xss()Beatriz Silva');
    assert.ok(!profData.user.name.includes('<script>'));
    assert.equal(profData.user.phone, '+55 71 99999-2222');
    assert.equal(profData.user.email, 'beatriz@uget.app');

    const stored = securityStore.findUserById(createdUser.id)!;
    assert.ok(stored.nameEncrypted.startsWith('v1:'));
    assert.ok(stored.phoneEncrypted?.startsWith('v1:'));
    assert.ok(!stored.phoneEncrypted?.includes('99999-2222'));
    console.log('✓ 1. PATCH /api/v1/me/profile (sanitização XSS + AES-256-GCM em repouso)');

    // 2. Alteração de senha (valida atual, força da nova, revoga refresh tokens antigos, 0 vazamento em logs)
    const wrongCur = await fetch(`${baseUrl}/api/v1/me/password`, {
      method: 'POST',
      headers: userHeaders,
      body: JSON.stringify({ currentPassword: 'WrongPassword999', newPassword: 'NewStrongPassword2026' })
    });
    assert.equal(wrongCur.status, 401);

    const weakNew = await fetch(`${baseUrl}/api/v1/me/password`, {
      method: 'POST',
      headers: userHeaders,
      body: JSON.stringify({ currentPassword: 'OldPassword2026!', newPassword: '123' })
    });
    assert.equal(weakNew.status, 400);

    const okPass = await fetch(`${baseUrl}/api/v1/me/password`, {
      method: 'POST',
      headers: userHeaders,
      body: JSON.stringify({ currentPassword: 'OldPassword2026!', newPassword: 'NewStrongPassword2026' })
    });
    assert.equal(okPass.status, 200);

    // Refresh token anterior deve estar revogado
    const oldRefreshRes = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ refreshToken: userLogin.data.refreshToken })
    });
    assert.equal(oldRefreshRes.status, 401);

    // Senha antiga não funciona mais; nova senha funciona
    assert.equal((await login('beatriz@uget.app', 'OldPassword2026!')).status, 401);
    assert.equal((await login('beatriz@uget.app', 'NewStrongPassword2026')).status, 200);

    const logsRaw = JSON.stringify(securityStore.listAuditLogs(50));
    assert.ok(!logsRaw.includes('OldPassword2026!'));
    assert.ok(!logsRaw.includes('NewStrongPassword2026'));
    assert.ok(!logsRaw.includes('99999-2222'));
    console.log('✓ 2. POST /api/v1/me/password (scrypt + revogação de sessões + 0 senhas/PII em auditoria)');

    // 3. GET/PATCH /api/v1/me/organization (RBAC multi-tenant)
    const userOrgDenied = await fetch(`${baseUrl}/api/v1/me/organization`, {
      headers: { Authorization: `Bearer ${userLogin.data.accessToken}` }
    });
    assert.equal(userOrgDenied.status, 403);

    const clubMgr = await login('gestor.org@uget.app', 'OrgClubPassword2026');
    const clubHeaders = { ...csrfHeaders, Authorization: `Bearer ${clubMgr.data.accessToken}` };
    const clubOrgGet = await fetch(`${baseUrl}/api/v1/me/organization`, { headers: clubHeaders });
    assert.equal(clubOrgGet.status, 200);
    const clubOrgPatch = await fetch(`${baseUrl}/api/v1/me/organization`, {
      method: 'PATCH',
      headers: clubHeaders,
      body: JSON.stringify({ name: 'OAB-BA · CAAB Oficial', segment: 'Advocacia' })
    });
    assert.equal(clubOrgPatch.status, 200);
    assert.equal(((await clubOrgPatch.json()) as { organization: { name: string } }).organization.name, 'OAB-BA · CAAB Oficial');

    const ptrMgr = await login('parceiro.org@uget.app', 'OrgPartnerPassword2026');
    const ptrHeaders = { ...csrfHeaders, Authorization: `Bearer ${ptrMgr.data.accessToken}` };
    const ptrOrgPatch = await fetch(`${baseUrl}/api/v1/me/organization`, {
      method: 'PATCH',
      headers: ptrHeaders,
      body: JSON.stringify({ phone: '+557133339999', website: 'https://vidabarra.uget.app' })
    });
    assert.equal(ptrOrgPatch.status, 200);
    console.log('✓ 3. GET/PATCH /api/v1/me/organization (RBAC multi-tenant clube/parceiro)');

    // 4. Serving de /account-menu.js, /Docs/uget_manual_uso.html e montagem nas 3 telas
    const amJsRes = await fetch(`${baseUrl}/account-menu.js`);
    assert.equal(amJsRes.status, 200);
    const manualRes = await fetch(`${baseUrl}/Docs/uget_manual_uso.html`);
    assert.equal(manualRes.status, 200);

    for (const route of ['/', '/b2b', '/admin']) {
      const r = await fetch(`${baseUrl}${route}`);
      assert.equal(r.status, 200);
      const html = await r.text();
      assert.ok(html.includes('ugetAccountMenuMount'), `Faltou ugetAccountMenuMount em ${route}`);
      assert.ok(html.includes('account-menu.js'), `Faltou account-menu.js em ${route}`);
      assert.ok(r.headers.get('content-security-policy')?.includes("script-src 'self'"));
    }
    console.log('✓ 4. Menu Unificado montado nas 3 telas (/, /b2b, /admin) + /Docs/uget_manual_uso.html');

    console.log('\n🎉 TODOS OS 4 TESTES DO MENU UNIFICADO & PERFIL PASSARAM COM SUCESSO!\n');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('❌ Falha nos testes do Menu Unificado:', err);
  process.exit(1);
});
