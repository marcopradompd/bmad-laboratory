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

    // 2. Cadastro de novo Clube + Gestor + Links de Promoções -> Extração automática e integração B2B!
    const ssrfClubRes = await fetch(`${baseUrl}/api/v1/admin/clubs`, {
      method: 'POST',
      headers: admin.headers,
      body: JSON.stringify({
        name: 'Clube Teste SSRF',
        segment: 'Teste',
        promoLinks: [{ url: 'http://localhost:4000/interno', alias: 'SSRF' }]
      })
    });
    assert.equal(ssrfClubRes.status, 400);

    const createClubRes = await fetch(`${baseUrl}/api/v1/admin/clubs`, {
      method: 'POST',
      headers: admin.headers,
      body: JSON.stringify({
        name: 'Sindicato dos Engenheiros BA',
        segment: 'Entidade de Classe',
        membersEstimate: 12000,
        managerEmail: 'gestor@sengeba.uget.app',
        managerPassword: 'SengeManagerPassword2026',
        promoLinks: [
          { url: 'https://sengeba.exemplo.org/convenios', alias: 'Nossos parceiros' }
        ]
      })
    });
    assert.equal(createClubRes.status, 201);
    const { club, managerCreated, extractedCount } = (await createClubRes.json()) as {
      club: { id: string; name: string; promoLinks?: Array<{ alias: string }> };
      managerCreated: boolean;
      extractedCount: number;
    };
    assert.equal(managerCreated, true);
    assert.ok(extractedCount >= 1);
    assert.equal(club.promoLinks?.[0]?.alias, 'Nossos parceiros');

    // Gestor recém-criado já consegue logar, ver os links cadastrados pelo Admin e os convênios absorvidos!
    const newClubMgr = await login('gestor@sengeba.uget.app', 'SengeManagerPassword2026');
    const mgrDashRes = await fetch(`${baseUrl}/api/v1/b2b/dashboard`, {
      headers: { Authorization: `Bearer ${newClubMgr.token}` }
    });
    assert.equal(mgrDashRes.status, 200);
    const mgrDash = (await mgrDashRes.json()) as {
      scope: { tenantId: string };
      benefits: Array<{ sourceLinkAlias?: string }>;
    };
    assert.equal(mgrDash.scope.tenantId, club.id);
    assert.ok(mgrDash.benefits.some((b) => b.sourceLinkAlias === 'Nossos parceiros'));

    const mgrLinksRes = await fetch(`${baseUrl}/api/v1/b2b/club-links`, {
      headers: { Authorization: `Bearer ${newClubMgr.token}` }
    });
    assert.equal(mgrLinksRes.status, 200);
    const mgrLinksData = (await mgrLinksRes.json()) as { links: Array<{ alias: string }> };
    assert.equal(mgrLinksData.links[0]?.alias, 'Nossos parceiros');
    console.log('✓ 2. Cadastro de novo Clube + Gestor + Extração via Link integrados ao Portal B2B (anti-SSRF ativo)');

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

    // 5. Edição, pausa/reativação e exclusão de Clube (RBAC + auditoria sem PII)
    const deniedClubEdit = await fetch(`${baseUrl}/api/v1/admin/clubs/${club.id}`, {
      method: 'PUT',
      headers: user.headers,
      body: JSON.stringify({ name: 'Tentativa Invasão' })
    });
    assert.equal(deniedClubEdit.status, 403);

    const editClubRes = await fetch(`${baseUrl}/api/v1/admin/clubs/${club.id}`, {
      method: 'PUT',
      headers: admin.headers,
      body: JSON.stringify({
        name: 'Sindicato dos Engenheiros da Bahia',
        segment: 'Entidade Profissional',
        membersEstimate: 14500
      })
    });
    assert.equal(editClubRes.status, 200);
    const editedClubBody = (await editClubRes.json()) as { club: { name: string; segment: string; membersEstimate: number } };
    assert.equal(editedClubBody.club.name, 'Sindicato dos Engenheiros da Bahia');
    assert.equal(editedClubBody.club.membersEstimate, 14500);

    const pauseClubRes = await fetch(`${baseUrl}/api/v1/admin/clubs/${club.id}/status`, {
      method: 'PATCH',
      headers: admin.headers,
      body: JSON.stringify({ isActive: false })
    });
    assert.equal(pauseClubRes.status, 200);
    const pausedClub = (await pauseClubRes.json()) as { club: { isActive: boolean } };
    assert.equal(pausedClub.club.isActive, false);

    const reactivateClubRes = await fetch(`${baseUrl}/api/v1/admin/clubs/${club.id}/status`, {
      method: 'PATCH',
      headers: admin.headers,
      body: JSON.stringify({ isActive: true })
    });
    assert.equal(reactivateClubRes.status, 200);
    const reactivatedClub = (await reactivateClubRes.json()) as { club: { isActive: boolean } };
    assert.equal(reactivatedClub.club.isActive, true);

    const deleteClubRes = await fetch(`${baseUrl}/api/v1/admin/clubs/${club.id}`, {
      method: 'DELETE',
      headers: admin.headers
    });
    assert.equal(deleteClubRes.status, 200);
    const clubsAfterDelete = (await (await fetch(`${baseUrl}/api/v1/clubs`)).json()) as {
      clubs: Array<{ id: string }>;
    };
    assert.equal(clubsAfterDelete.clubs.some((c) => c.id === club.id), false);
    console.log('✓ 5. Edição, pausa/reativação e exclusão de Clube com proteção SUPER_ADMIN');

    // 6. Edição, pausa/reativação e exclusão de Parceiro (incluindo unidade)
    const editPtrRes = await fetch(`${baseUrl}/api/v1/admin/partners/${partner.id}`, {
      method: 'PUT',
      headers: admin.headers,
      body: JSON.stringify({
        name: 'Padaria Sol da Barra Gourmet',
        category: 'Varejo',
        address: 'Av. Oceânica, 910',
        neighborhood: 'Pituba',
        lat: -13.0038,
        lon: -38.4585,
        phone: '+55 71 3333-9999'
      })
    });
    assert.equal(editPtrRes.status, 200);
    const editedPtr = (await editPtrRes.json()) as {
      partner: { name: string; category: string };
      unit: { address: string; neighborhood: string };
    };
    assert.equal(editedPtr.partner.name, 'Padaria Sol da Barra Gourmet');
    assert.equal(editedPtr.partner.category, 'Varejo');
    assert.equal(editedPtr.unit.neighborhood, 'Pituba');

    const pausePtrRes = await fetch(`${baseUrl}/api/v1/admin/partners/${partner.id}/status`, {
      method: 'PATCH',
      headers: admin.headers,
      body: JSON.stringify({ isActive: false })
    });
    assert.equal(pausePtrRes.status, 200);
    assert.equal(((await pausePtrRes.json()) as { partner: { isActive: boolean } }).partner.isActive, false);

    const reactivatePtrRes = await fetch(`${baseUrl}/api/v1/admin/partners/${partner.id}/status`, {
      method: 'PATCH',
      headers: admin.headers,
      body: JSON.stringify({ isActive: true })
    });
    assert.equal(reactivatePtrRes.status, 200);
    assert.equal(((await reactivatePtrRes.json()) as { partner: { isActive: boolean } }).partner.isActive, true);

    const deletePtrRes = await fetch(`${baseUrl}/api/v1/admin/partners/${partner.id}`, {
      method: 'DELETE',
      headers: admin.headers
    });
    assert.equal(deletePtrRes.status, 200);
    const partnersAfterDelete = (await (await fetch(`${baseUrl}/api/v1/partners`)).json()) as {
      partners: Array<{ id: string }>;
    };
    assert.equal(partnersAfterDelete.partners.some((p) => p.id === partner.id), false);

    // Verifica auditoria sem senhas/PII
    const auditLogs = securityStore.listAuditLogs(50);
    const actions = new Set(auditLogs.map((l) => l.action));
    assert.ok(actions.has('ADMIN_CLUB_UPDATED'));
    assert.ok(actions.has('ADMIN_CLUB_DELETED'));
    assert.ok(actions.has('ADMIN_PARTNER_UPDATED'));
    assert.ok(actions.has('ADMIN_PARTNER_DELETED'));
    const serializedAudit = JSON.stringify(auditLogs);
    assert.equal(serializedAudit.includes('SengeManagerPassword2026'), false);
    assert.equal(serializedAudit.includes('PadariaManagerPassword2026'), false);
    console.log('✓ 6. Edição, pausa/reativação e exclusão de Parceiro + auditoria sem dados sensíveis');

    // 7. Serving do Portal Administrativo (/admin e /admin.js) com ugetds, modais e CSP estrito
    const admHtmlRes = await fetch(`${baseUrl}/admin`);
    assert.equal(admHtmlRes.status, 200);
    const admHtml = await admHtmlRes.text();
    assert.ok(admHtml.includes('ugetds.css'));
    assert.ok(admHtml.includes('admin.js'));
    assert.ok(admHtml.includes('Clubes e Associações cadastradas'));
    assert.ok(admHtml.includes('Parceiros cadastrados'));
    assert.ok(admHtml.includes('clubModalBackdrop'));
    assert.ok(admHtml.includes('partnerModalBackdrop'));
    assert.ok(admHtml.includes('admConfirmBackdrop'));
    assert.equal(/\son(click|submit|change|input)=/i.test(admHtml), false);
    assert.ok(admHtmlRes.headers.get('content-security-policy')?.includes("script-src 'self'"));

    const admJsRes = await fetch(`${baseUrl}/admin.js`);
    assert.equal(admJsRes.status, 200);
    console.log('✓ 7. Portal Administrativo (/admin, /admin.js) servido com ugetds, modais e CSP estrito');

    console.log('\n🎉 TODOS OS 7 TESTES DO MÓDULO 6 PASSARAM COM SUCESSO!\n');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('❌ Falha nos testes do Módulo 6:', err);
  process.exit(1);
});
