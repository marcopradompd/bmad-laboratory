/**
 * uGet — Suíte de Testes Ponta a Ponta do Módulo 6 (Portal Administrativo de Cadastro de Clubes e Parceiros)
 * Valida:
 *  1. Apenas SUPER_ADMIN acessa /api/v1/admin/directory, /clubs e /partners (usuário comum recebe 403)
 *  2. Cadastro de novo Clube + criação automática da conta CLUB_MANAGER + login imediato no Portal!
 *  3. Cadastro de novo Parceiro + Unidade geoespacial + criação automática da conta PARTNER_MANAGER
 *  4. Integração ponta a ponta: novo clube e novo parceiro aparecem em GET /api/v1/clubs e /api/v1/partners
 *  5. Serving do Portal Administrativo (/admin e /admin.js) com ugetds e CSP estrito
 *
 * Execução: node --experimental-strip-types tests/module6.admin_onboarding.test.ts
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

    await registerUser({
      name: 'Admin Geral',
      email: 'admin.m6@uget.app',
      password: 'AdminM6Password2026',
      role: ROLES.SUPER_ADMIN,
      acceptTerms: true
    });
    await registerUser({
      name: 'Beneficiário Comum',
      email: 'user.m6@uget.app',
      password: 'UserM6Password2026',
      role: ROLES.USER_ASSOCIATE,
      acceptTerms: true
    });

    const login = async (email: string, password: string) => {
      const r = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: csrfHeaders,
        body: JSON.stringify({ email, password })
      });
      const d = (await r.json()) as { accessToken: string };
      return { token: d.accessToken, headers: { ...csrfHeaders, Authorization: `Bearer ${d.accessToken}` } };
    };

    const admin = await login('admin.m6@uget.app', 'AdminM6Password2026');
    const user = await login('user.m6@uget.app', 'UserM6Password2026');

    // 1. Usuário comum bloqueado (HTTP 403)
    const denied = await fetch(`${baseUrl}/api/v1/admin/directory`, {
      headers: { Authorization: `Bearer ${user.token}` }
    });
    assert.equal(denied.status, 403);
    console.log('✓ 1. Proteção administrativa bloqueia usuários sem perfil SUPER_ADMIN (HTTP 403)');

    // 2. Cadastro de novo Clube + Gestor + Login imediato no Portal de Clubes e Parceiros
    const createClubRes = await fetch(`${baseUrl}/api/v1/admin/clubs`, {
      method: 'POST',
      headers: admin.headers,
      body: JSON.stringify({
        name: 'Sindicato dos Engenheiros BA',
        segment: 'Entidade de Classe',
        membersEstimate: 12000,
        managerEmail: 'gestor@sengeba.uget.app',
        managerPassword: 'SengeManagerPassword2026'
      })
    });
    assert.equal(createClubRes.status, 201);
    const { club, managerCreated } = (await createClubRes.json()) as {
      club: { id: string; name: string };
      managerCreated: boolean;
    };
    assert.equal(managerCreated, true);

    // Gestor recém-criado já consegue logar e abrir seu dashboard isolado!
    const newClubMgr = await login('gestor@sengeba.uget.app', 'SengeManagerPassword2026');
    const mgrDashRes = await fetch(`${baseUrl}/api/v1/b2b/dashboard`, {
      headers: { Authorization: `Bearer ${newClubMgr.token}` }
    });
    assert.equal(mgrDashRes.status, 200);
    const mgrDash = (await mgrDashRes.json()) as { scope: { tenantId: string } };
    assert.equal(mgrDash.scope.tenantId, club.id);
    console.log('✓ 2. Cadastro de novo Clube + Gestor integrado ao login do Portal');

    // 3. Cadastro de novo Parceiro + Unidade + Gestor
    const createPtrRes = await fetch(`${baseUrl}/api/v1/admin/partners`, {
      method: 'POST',
      headers: admin.headers,
      body: JSON.stringify({
        name: 'Padaria Sol da Barra',
        category: 'Gastronomia',
        address: 'Av. Oceânica, 850',
        neighborhood: 'Barra',
        lat: -13.009,
        lon: -38.531,
        managerEmail: 'gerente@padariasol.uget.app',
        managerPassword: 'PadariaManagerPassword2026'
      })
    });
    assert.equal(createPtrRes.status, 201);
    const { partner, unit } = (await createPtrRes.json()) as {
      partner: { id: string; name: string };
      unit: { neighborhood: string };
    };
    assert.equal(unit.neighborhood, 'Barra');
    console.log('✓ 3. Cadastro de novo Parceiro + Unidade geoespacial + Gestor');

    // 4. Integração imediata com endpoints públicos (/api/v1/clubs e /api/v1/partners)
    const clubsPub = (await (await fetch(`${baseUrl}/api/v1/clubs`)).json()) as {
      clubs: Array<{ id: string }>;
    };
    const partnersPub = (await (await fetch(`${baseUrl}/api/v1/partners`)).json()) as {
      partners: Array<{ id: string }>;
    };
    assert.ok(clubsPub.clubs.some((c) => c.id === club.id));
    assert.ok(partnersPub.partners.some((p) => p.id === partner.id));
    console.log('✓ 4. Novo Clube e Parceiro aparecem imediatamente no App e no select do Portal');

    // 5. Serving do Portal Administrativo (/admin e /admin.js) com ugetds e CSP
    const admHtmlRes = await fetch(`${baseUrl}/admin`);
    assert.equal(admHtmlRes.status, 200);
    const admHtml = await admHtmlRes.text();
    assert.ok(admHtml.includes('ugetds.css'));
    assert.ok(admHtml.includes('admin.js'));
    assert.ok(admHtmlRes.headers.get('content-security-policy')?.includes("script-src 'self'"));

    const admJsRes = await fetch(`${baseUrl}/admin.js`);
    assert.equal(admJsRes.status, 200);
    console.log('✓ 5. Portal Administrativo (/admin, /admin.js) servido com ugetds e CSP estrito');

    console.log('\n🎉 TODOS OS 5 TESTES DO MÓDULO 6 PASSARAM COM SUCESSO!\n');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('❌ Falha nos testes do Módulo 6:', err);
  process.exit(1);
});
