/**
 * uGet — Suíte de Testes Ponta a Ponta do Módulo 8:
 * Captura Automática por Link + Idempotência + Geocodificação Multi-Unidade + Push por Proximidade & Cooldown
 *
 * Execução: node --experimental-strip-types tests/module8.link_geocoding_push.test.ts
 */
import assert from 'node:assert/strict';
import { createUgetServer } from '../src/server.ts';
import { securityStore } from '../src/repositories/securityStore.ts';
import { catalogStore } from '../src/repositories/catalogStore.ts';
import { pushStore } from '../src/repositories/pushStore.ts';
import { rateLimiter } from '../src/security/owaspGuard.ts';
import { registerUser } from '../src/services/authService.ts';
import { setHtmlFetcherForTests, resetHtmlFetcherForTests } from '../src/services/linkImportService.ts';
import {
  setGeocodingProvider,
  resetGeocodingProvider,
  clearGeocodingCacheForTests,
  geocodeAndPersistPartnerUnits
} from '../src/services/placesGeocodingService.ts';
import { processPushOutboxBatch } from '../src/services/pushHaService.ts';
import { listNearbyBenefits } from '../src/services/geoCatalogService.ts';
import { ROLES } from '../src/types/security.ts';

async function runTests() {
  securityStore.clearForTests();
  catalogStore.seed();
  pushStore.clearForTests();
  rateLimiter.reset();
  clearGeocodingCacheForTests();

  // Mock determinístico do HTML de página de parcerias
  setHtmlFetcherForTests(async () => `
    <html><body>
      <article class="partner-card">
        <h3>Cafeteria Farol</h3>
        <p>20% OFF em cafés especiais e almoço executivo para associados.</p>
      </article>
      <article class="partner-card">
        <h3>Ótica Solar</h3>
        <p>15% OFF em armações e lentes de grau mediante uGet Pass.</p>
      </article>
    </body></html>
  `);

  // Mock determinístico do provedor de geocodificação (múltiplas unidades por parceiro)
  let geocodeCalls = 0;
  setGeocodingProvider({
    async searchPlaces({ partnerName, city, state }) {
      geocodeCalls++;
      if (partnerName.toLowerCase().includes('cafeteria farol')) {
        return [
          {
            unitName: 'Cafeteria Farol — Barra',
            address: 'Av. Oceânica, 500',
            neighborhood: 'Barra',
            city,
            state,
            lat: -13.009,
            lon: -38.531,
            provider: 'nominatim'
          },
          {
            unitName: 'Cafeteria Farol — Pituba',
            address: 'Av. Paulo VI, 1200',
            neighborhood: 'Pituba',
            city,
            state,
            lat: -13.002,
            lon: -38.46,
            provider: 'nominatim'
          }
        ];
      }
      return [
        {
          unitName: `${partnerName} — Graça`,
          address: 'Rua da Graça, 220',
          neighborhood: 'Graça',
          city,
          state,
          lat: -12.9985,
          lon: -38.523,
          provider: 'nominatim'
        }
      ];
    }
  });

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
      name: 'Gestor OAB M8',
      email: 'gestor.m8@oab.uget.app',
      password: 'OabM8Password2026',
      role: ROLES.CLUB_MANAGER,
      tenantId: 'club-oab-ba',
      acceptTerms: true
    });
    const assoc = await registerUser({
      name: 'Associada M8',
      email: 'assoc.m8@uget.app',
      password: 'AssocM8Password2026',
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

    const clubMgr = await login('gestor.m8@oab.uget.app', 'OabM8Password2026');
    const user = await login('assoc.m8@uget.app', 'AssocM8Password2026');

    // 1. Extração via link + Geocodificação multi-unidade + Idempotência em re-sync
    const sync1 = await fetch(`${baseUrl}/api/v1/b2b/club-links`, {
      method: 'PUT',
      headers: clubMgr.headers,
      body: JSON.stringify({
        links: [{ url: 'https://oab-ba.exemplo.org/parcerias', alias: 'Parcerias OAB' }]
      })
    });
    assert.equal(sync1.status, 200);
    const sync1Body = (await sync1.json()) as {
      links: Array<{ status?: string; extractedCount?: number; geocodedUnitsCount?: number }>;
      extractedCount: number;
      geocodedUnitsCount: number;
    };
    assert.equal(sync1Body.extractedCount, 2);
    assert.equal(sync1Body.links[0].status, 'SUCCESS');
    assert.equal(sync1Body.geocodedUnitsCount, 3); // 2 unidades Cafeteria Farol + 1 unidade Ótica Solar

    const callsAfterFirstSync = geocodeCalls;
    assert.equal(callsAfterFirstSync, 2);

    // Re-sync forçado: ZERO duplicatas e ZERO novas chamadas externas de geocodificação (cache ativo!)
    const sync2 = await fetch(`${baseUrl}/api/v1/b2b/club-links`, {
      method: 'PUT',
      headers: clubMgr.headers,
      body: JSON.stringify({
        forceResync: true,
        links: [{ url: 'https://oab-ba.exemplo.org/parcerias', alias: 'Parcerias OAB' }]
      })
    });
    assert.equal(sync2.status, 200);
    const sync2Body = (await sync2.json()) as { extractedCount: number; updatedBenefitsCount: number };
    assert.equal(sync2Body.extractedCount, 0);
    assert.equal(sync2Body.updatedBenefitsCount, 2);
    assert.equal(geocodeCalls, callsAfterFirstSync, 'Cache de geocodificação deveria evitar nova chamada externa');

    // Re-sync assíncrono em background (HTTP 202)
    const asyncResync = await fetch(`${baseUrl}/api/v1/b2b/club-links/resync`, {
      method: 'POST',
      headers: clubMgr.headers,
      body: JSON.stringify({})
    });
    assert.equal(asyncResync.status, 202);
    console.log('✓ 1. Extração via link + idempotência (0 duplicatas) + worker assíncrono (HTTP 202)');

    // 2. Verificação de múltiplas unidades persistidas + cache + seleção Haversine da loja mais próxima
    const cafeteriaPartner = catalogStore
      .listPartners(true)
      .find((p) => p.name.toLowerCase().includes('cafeteria farol'));
    assert.ok(cafeteriaPartner, 'Parceiro Cafeteria Farol deveria existir no catalogStore');

    const storedUnits = catalogStore.listUnitsByPartner(cafeteriaPartner.id);
    assert.equal(storedUnits.length, 2, 'Cafeteria Farol deve ter 2 unidades físicas persistidas');

    // Chamada direta ao serviço de geocodificação deve retornar fromCache=true
    const cachedCheck = await geocodeAndPersistPartnerUnits({
      partnerId: cafeteriaPartner.id,
      partnerName: cafeteriaPartner.name
    });
    assert.equal(cachedCheck.fromCache, true);
    assert.equal(geocodeCalls, callsAfterFirstSync);

    // Cliente na Pituba (a ~110m da unidade Pituba) recebe a unidade Pituba como mais próxima!
    const nearbyPituba = listNearbyBenefits({
      lat: -13.003,
      lon: -38.46,
      radiusMeters: 500,
      clubIds: ['club-oab-ba'],
      currentHour: 12
    });
    const cafeteriaHit = nearbyPituba.find((b) => b.partner.id === cafeteriaPartner.id);
    assert.ok(cafeteriaHit, 'Cafeteria Farol (Pituba) deve aparecer no raio de 500m');
    assert.equal(cafeteriaHit.unit.neighborhood, 'Pituba');
    assert.ok(cafeteriaHit.distanceMeters <= 200);
    console.log('✓ 2. Geocodificação multi-unidade + cache persistido + cálculo Haversine da loja mais próxima');

    // 3. Push por Proximidade para parceiro importado via link + Bloqueio por Cooldown (24h) + LGPD
    await fetch(`${baseUrl}/api/v1/lgpd/consents`, {
      method: 'POST',
      headers: user.headers,
      body: JSON.stringify({ purpose: 'gps', granted: true })
    });
    await fetch(`${baseUrl}/api/v1/lgpd/consents`, {
      method: 'POST',
      headers: user.headers,
      body: JSON.stringify({ purpose: 'push', granted: true })
    });
    await fetch(`${baseUrl}/api/v1/push/devices`, {
      method: 'POST',
      headers: user.headers,
      body: JSON.stringify({
        deviceId: 'device-m8-iphone',
        platform: 'apns',
        token: 'apns_token_m8_valid_1234567890'
      })
    });
    catalogStore.setUserClubs(assoc.id, ['club-oab-ba']);

    // Testa filtro de categorias de push ("Receber notificações de"): se só 'Saúde' estiver ativo,
    // Cafeteria Farol (Gastronomia) NÃO dispara push!
    const prefOnlyHealth = await fetch(`${baseUrl}/api/v1/push/preferences`, {
      method: 'PUT',
      headers: user.headers,
      body: JSON.stringify({ notifyCategories: ['Saúde'] })
    });
    assert.equal(prefOnlyHealth.status, 200);
    const pingBlockedByCatRes = await fetch(`${baseUrl}/api/v1/geofencing/ping`, {
      method: 'POST',
      headers: user.headers,
      body: JSON.stringify({ lat: -13.003, lon: -38.46, currentHour: 12 })
    });
    const pingBlockedByCat = (await pingBlockedByCatRes.json()) as {
      evaluation: { enqueuedJobs: Array<{ title: string }> };
    };
    assert.equal(
      pingBlockedByCat.evaluation.enqueuedJobs.some((j) => j.title.includes('Cafeteria Farol')),
      false,
      'Push de Gastronomia deveria ser bloqueado quando apenas Saúde está selecionada'
    );

    // Reativa 'Gastronomia' e confirma o disparo normal do push!
    await fetch(`${baseUrl}/api/v1/push/preferences`, {
      method: 'PUT',
      headers: user.headers,
      body: JSON.stringify({ notifyCategories: ['Saúde', 'Gastronomia'] })
    });

    // Ping a ~110m da loja Pituba da Cafeteria Farol (horário comercial 12h)
    const ping1Res = await fetch(`${baseUrl}/api/v1/geofencing/ping`, {
      method: 'POST',
      headers: user.headers,
      body: JSON.stringify({ lat: -13.003, lon: -38.46, currentHour: 12 })
    });
    assert.equal(ping1Res.status, 200);
    const ping1 = (await ping1Res.json()) as {
      evaluation: {
        enqueuedJobs: Array<{ title: string; body: string }>;
        skippedCooldownIds: string[];
      };
      delivery: { delivered: number };
    };
    assert.ok(
      ping1.evaluation.enqueuedJobs.some((j) => j.title.includes('Cafeteria Farol') && j.title.includes('20% OFF')),
      'Push por proximidade deveria ser enfileirado para o parceiro capturado via link'
    );
    assert.ok(ping1.delivery.delivered >= 1, 'Push HA deveria entregar a notificação ao dispositivo');

    // Segundo ping imediato no mesmo local -> bloqueado pelo cooldown de 24h!
    const ping2Res = await fetch(`${baseUrl}/api/v1/geofencing/ping`, {
      method: 'POST',
      headers: user.headers,
      body: JSON.stringify({ lat: -13.003, lon: -38.46, currentHour: 12 })
    });
    assert.equal(ping2Res.status, 200);
    const ping2 = (await ping2Res.json()) as {
      evaluation: {
        enqueuedJobs: unknown[];
        skippedCooldownIds: string[];
      };
    };
    assert.equal(ping2.evaluation.enqueuedJobs.length, 0);
    assert.ok(ping2.evaluation.skippedCooldownIds.length >= 1, 'Cooldown de 24h deveria bloquear envio duplicado');
    console.log('✓ 3. Push por proximidade entregue para parceiro importado via link + bloqueio por cooldown 24h');

    console.log('\n🎉 TODOS OS 3 TESTES DO MÓDULO 8 PASSARAM COM SUCESSO!\n');
  } finally {
    resetHtmlFetcherForTests();
    resetGeocodingProvider();
    server.close();
  }
}

runTests().catch((err) => {
  console.error('❌ Falha nos testes do Módulo 8:', err);
  process.exit(1);
});
