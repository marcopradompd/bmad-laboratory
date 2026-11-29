/**
 * uGet — Controlador da Central de Cadastro de Clubes e Parceiros
 * Integrado à API real (/api/v1/admin/*) e também sincronizado via localStorage
 * no modo demonstração offline (file:///) com o App do Beneficiário e Portal de Clubes/Parceiros.
 */
(function () {
  'use strict';

  const SHARED_CLUBS_KEY = 'uget_shared_clubs_v1';
  const SHARED_PARTNERS_KEY = 'uget_shared_partners_v1';

  const SEED_CLUBS = [
    { id: 'club-oab-ba', name: 'OAB-BA · CAAB', segment: 'Entidade de Classe', membersEstimate: 45000, isActive: true },
    { id: 'club-abm', name: 'ABM · Associação Médica', segment: 'Entidade de Classe', membersEstimate: 20000, isActive: true },
    { id: 'club-croba', name: 'CROBA · Odontologia', segment: 'Entidade de Classe', membersEstimate: 17000, isActive: true },
    { id: 'club-esquadrao', name: 'Sócio Esquadrão', segment: 'Clube Esportivo', membersEstimate: 15000, isActive: true },
    { id: 'club-atarde', name: 'Clube A Tarde+', segment: 'Rede de Comunicação', membersEstimate: 42000, isActive: true },
    { id: 'club-alpha', name: 'AlphaClub Benefícios', segment: 'Bem-Estar & Fitness', membersEstimate: 10000, isActive: true }
  ];

  const SEED_PARTNERS = [
    { id: 'ptr-drogaria-vida', name: 'Drogaria Vida Barra', category: 'Saúde', isActive: true, units: [{ neighborhood: 'Barra', address: 'Av. Oceânica, 420' }] },
    { id: 'ptr-cafe-origem', name: 'Café & Bistrô Origem', category: 'Gastronomia', isActive: true, units: [{ neighborhood: 'Barra', address: 'Av. Sete de Setembro, 3680' }] },
    { id: 'ptr-academia-pulse', name: 'Rede Academia Pulse', category: 'Bem-Estar', isActive: true, units: [{ neighborhood: 'Pituba', address: 'Av. Octávio Mangabeira, 1180' }] },
    { id: 'ptr-livraria-atlantico', name: 'Livraria Atlântico', category: 'Educação', isActive: true, units: [{ neighborhood: 'Chame-Chame', address: 'Av. Centenário, 2992' }] },
    { id: 'ptr-lab-diagnostica', name: 'Laboratório Diagnóstica', category: 'Saúde', isActive: true, units: [{ neighborhood: 'Graça', address: 'Rua da Graça, 145' }] },
    { id: 'ptr-auto-prime', name: 'AutoCenter Prime Pituba', category: 'Serviços', isActive: true, units: [{ neighborhood: 'Pituba', address: 'Av. Paulo VI, 890' }] },
    { id: 'ptr-emporio-mar', name: 'Empório do Mar Gourmet', category: 'Varejo', isActive: true, units: [{ neighborhood: 'Rio Vermelho', address: 'Rua Fonte do Boi, 210' }] }
  ];

  const state = {
    accessToken: null,
    csrfToken: null,
    offlineMode: false,
    authenticated: false,
    user: null
  };

  const els = {
    authView: document.getElementById('admAuthView'),
    dashView: document.getElementById('admDashView'),
    logoutBtn: document.getElementById('admLogoutBtn'),
    loginForm: document.getElementById('admLoginForm'),
    emailInput: document.getElementById('admEmail'),
    passwordInput: document.getElementById('admPassword'),
    modePill: document.getElementById('admModePill'),
    refreshBtn: document.getElementById('admRefreshBtn'),
    kpiTotalClubs: document.getElementById('kpiTotalClubs'),
    kpiActiveClubs: document.getElementById('kpiActiveClubs'),
    kpiTotalPartners: document.getElementById('kpiTotalPartners'),
    kpiActivePartners: document.getElementById('kpiActivePartners'),
    createClubForm: document.getElementById('createClubForm'),
    clubNameInput: document.getElementById('clubNameInput'),
    clubSegmentInput: document.getElementById('clubSegmentInput'),
    clubMembersInput: document.getElementById('clubMembersInput'),
    clubMgrEmail: document.getElementById('clubMgrEmail'),
    clubMgrPass: document.getElementById('clubMgrPass'),
    clubsBody: document.getElementById('admClubsBody'),
    createPartnerForm: document.getElementById('createPartnerForm'),
    ptrNameInput: document.getElementById('ptrNameInput'),
    ptrCategorySelect: document.getElementById('ptrCategorySelect'),
    ptrAddressInput: document.getElementById('ptrAddressInput'),
    ptrNeighborhoodSelect: document.getElementById('ptrNeighborhoodSelect'),
    ptrPhoneInput: document.getElementById('ptrPhoneInput'),
    ptrMgrEmail: document.getElementById('ptrMgrEmail'),
    ptrMgrPass: document.getElementById('ptrMgrPass'),
    partnersBody: document.getElementById('admPartnersBody')
  };

  function readShared(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return fallback.map((x) => ({ ...x }));
  }

  function writeShared(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore
    }
  }

  async function ensureCsrf() {
    if (state.csrfToken) return state.csrfToken;
    const res = await fetch('/api/v1/security/csrf');
    if (!res.ok) throw new Error('OFFLINE');
    const data = await res.json();
    state.csrfToken = data.csrfToken;
    return state.csrfToken;
  }

  function authHeaders(withCsrf) {
    const h = { 'Content-Type': 'application/json' };
    if (state.accessToken) h.Authorization = `Bearer ${state.accessToken}`;
    if (withCsrf && state.csrfToken) h['X-CSRF-Token'] = state.csrfToken;
    return h;
  }

  function renderDirectory(dir) {
    state.authenticated = true;
    if (!state.user) {
      state.user = {
        name: 'Administrador uGet',
        email: els.emailInput ? els.emailInput.value.trim() : 'admin@uget.app',
        phone: '',
        role: 'SUPER_ADMIN'
      };
    }
    els.authView.classList.add('adm-hidden');
    els.dashView.classList.remove('adm-hidden');
    if (els.logoutBtn) els.logoutBtn.classList.remove('adm-hidden');
    if (window.UgetAccountMenu) window.UgetAccountMenu.refresh();

    els.kpiTotalClubs.textContent = String(dir.totals.clubs);
    els.kpiActiveClubs.textContent = String(dir.totals.activeClubs);
    els.kpiTotalPartners.textContent = String(dir.totals.partners);
    els.kpiActivePartners.textContent = String(dir.totals.activePartners);
    els.modePill.textContent = state.offlineMode
      ? 'Modo demonstração local · sincronizado com App e Portal'
      : 'Sincronização ao vivo com App e Portal';

    // Tabela de Clubes
    els.clubsBody.innerHTML = '';
    dir.clubs.forEach((c) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${c.name}</strong></td>
        <td>${c.segment}</td>
        <td><span class="uget-badge ${c.isActive ? 'uget-badge-success' : ''}">${c.isActive ? 'Ativo' : 'Pausado'}</span></td>
        <td></td>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'uget-btn uget-btn-outline uget-btn-sm';
      btn.textContent = c.isActive ? 'Pausar' : 'Ativar';
      btn.addEventListener('click', () => toggleClub(c.id, !c.isActive));
      tr.lastElementChild.appendChild(btn);
      els.clubsBody.appendChild(tr);
    });

    // Tabela de Parceiros
    els.partnersBody.innerHTML = '';
    dir.partners.forEach((p) => {
      const unitInfo = p.units && p.units[0] ? `${p.units[0].neighborhood} · ${p.units[0].address}` : 'Salvador/BA';
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <strong style="display:block;">${p.name}</strong>
          <span style="font-size:0.76rem; color:var(--uget-ink-muted);">${unitInfo}</span>
        </td>
        <td><span class="uget-badge uget-badge-purple">${p.category}</span></td>
        <td><span class="uget-badge ${p.isActive ? 'uget-badge-success' : ''}">${p.isActive ? 'Ativo' : 'Pausado'}</span></td>
        <td></td>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'uget-btn uget-btn-outline uget-btn-sm';
      btn.textContent = p.isActive ? 'Pausar' : 'Ativar';
      btn.addEventListener('click', () => togglePartner(p.id, !p.isActive));
      tr.lastElementChild.appendChild(btn);
      els.partnersBody.appendChild(tr);
    });

    if (window.UgetDS) {
      window.UgetDS.renderIcons();
      window.UgetDS.initFlashlight();
    }
  }

  async function loadDirectory() {
    if (state.offlineMode) {
      const clubs = readShared(SHARED_CLUBS_KEY, SEED_CLUBS);
      const partners = readShared(SHARED_PARTNERS_KEY, SEED_PARTNERS);
      renderDirectory({
        totals: {
          clubs: clubs.length,
          activeClubs: clubs.filter((c) => c.isActive).length,
          partners: partners.length,
          activePartners: partners.filter((p) => p.isActive).length
        },
        clubs,
        partners
      });
      return;
    }

    const res = await fetch('/api/v1/admin/directory', { headers: authHeaders(false) });
    if (!res.ok) {
      if (window.UgetDS) {
        window.UgetDS.geoNotify({
          title: 'Acesso restrito',
          message: 'Entre com uma conta administrativa para gerenciar cadastros.',
          badge: 'Acesso',
          discount: 'RESTRITO'
        });
      }
      return;
    }
    renderDirectory(await res.json());
  }

  async function toggleClub(id, isActive) {
    if (state.offlineMode) {
      const clubs = readShared(SHARED_CLUBS_KEY, SEED_CLUBS);
      const item = clubs.find((c) => c.id === id);
      if (item) item.isActive = isActive;
      writeShared(SHARED_CLUBS_KEY, clubs);
      loadDirectory();
      return;
    }
    await ensureCsrf();
    const res = await fetch(`/api/v1/admin/clubs/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: authHeaders(true),
      body: JSON.stringify({ isActive })
    });
    if (res.ok) loadDirectory();
  }

  async function togglePartner(id, isActive) {
    if (state.offlineMode) {
      const partners = readShared(SHARED_PARTNERS_KEY, SEED_PARTNERS);
      const item = partners.find((p) => p.id === id);
      if (item) item.isActive = isActive;
      writeShared(SHARED_PARTNERS_KEY, partners);
      loadDirectory();
      return;
    }
    await ensureCsrf();
    const res = await fetch(`/api/v1/admin/partners/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: authHeaders(true),
      body: JSON.stringify({ isActive })
    });
    if (res.ok) loadDirectory();
  }

  function performAdminLogout() {
    state.accessToken = null;
    state.offlineMode = false;
    state.authenticated = false;
    state.user = null;
    els.dashView.classList.add('adm-hidden');
    if (els.logoutBtn) els.logoutBtn.classList.add('adm-hidden');
    els.authView.classList.remove('adm-hidden');
    if (window.UgetAccountMenu) window.UgetAccountMenu.refresh();
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (window.UgetAccountMenu) {
      window.UgetAccountMenu.mount({
        containerId: 'ugetAccountMenuMount',
        currentProduct: 'admin',
        getSession: () =>
          state.authenticated && state.user
            ? {
                authenticated: true,
                name: state.user.name,
                email: state.user.email,
                phone: state.user.phone || '',
                role: state.user.role || 'SUPER_ADMIN',
                orgName: 'uGet',
                accessToken: state.accessToken,
                offlineMode: state.offlineMode
              }
            : { authenticated: false },
        onSessionUpdated: (patch) => {
          if (state.user) Object.assign(state.user, patch);
        },
        onLogout: performAdminLogout
      });
    }

    els.loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await ensureCsrf();
        const res = await fetch('/api/v1/auth/login', {
          method: 'POST',
          headers: authHeaders(true),
          body: JSON.stringify({
            email: els.emailInput.value.trim(),
            password: els.passwordInput.value
          })
        });
        if (!res.ok) {
          if (window.UgetDS) {
            window.UgetDS.geoNotify({
              title: 'Falha no login',
              message: 'Verifique seu e-mail e senha administrativos.',
              badge: 'Acesso',
              discount: 'ERRO'
            });
          }
          return;
        }
        const data = await res.json();
        state.offlineMode = false;
        state.accessToken = data.accessToken;
        state.user = data.user || null;
        await loadDirectory();
      } catch {
        state.offlineMode = true;
        await loadDirectory();
      }
    });

    if (els.logoutBtn) els.logoutBtn.addEventListener('click', performAdminLogout);

    els.refreshBtn.addEventListener('click', loadDirectory);

    els.createClubForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = els.clubNameInput.value.trim();
      const segment = els.clubSegmentInput.value.trim();
      const membersEstimate = Number(els.clubMembersInput.value || 1000);
      if (state.offlineMode) {
        const clubs = readShared(SHARED_CLUBS_KEY, SEED_CLUBS);
        clubs.unshift({
          id: `club-local-${Date.now()}`,
          name,
          segment,
          membersEstimate,
          isActive: true
        });
        writeShared(SHARED_CLUBS_KEY, clubs);
      } else {
        await ensureCsrf();
        const res = await fetch('/api/v1/admin/clubs', {
          method: 'POST',
          headers: authHeaders(true),
          body: JSON.stringify({
            name,
            segment,
            membersEstimate,
            managerEmail: els.clubMgrEmail.value.trim() || undefined,
            managerPassword: els.clubMgrPass.value || undefined
          })
        });
        if (!res.ok) return;
      }
      els.createClubForm.reset();
      els.clubMembersInput.value = '5000';
      if (window.UgetDS) {
        window.UgetDS.geoNotify({
          title: `Clube "${name}" cadastrado!`,
          message: 'Já está disponível no App do Beneficiário e no Portal de Clubes e Parceiros.',
          badge: 'Cadastro',
          discount: 'ATIVO'
        });
      }
      loadDirectory();
    });

    els.createPartnerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = els.ptrNameInput.value.trim();
      const category = els.ptrCategorySelect.value;
      const address = els.ptrAddressInput.value.trim();
      const [neighborhood, latStr, lonStr] = els.ptrNeighborhoodSelect.value.split('|');
      const phone = els.ptrPhoneInput.value.trim();

      if (state.offlineMode) {
        const partners = readShared(SHARED_PARTNERS_KEY, SEED_PARTNERS);
        partners.unshift({
          id: `ptr-local-${Date.now()}`,
          name,
          category,
          isActive: true,
          units: [{ neighborhood, address, lat: Number(latStr), lon: Number(lonStr) }]
        });
        writeShared(SHARED_PARTNERS_KEY, partners);
      } else {
        await ensureCsrf();
        const res = await fetch('/api/v1/admin/partners', {
          method: 'POST',
          headers: authHeaders(true),
          body: JSON.stringify({
            name,
            category,
            address,
            neighborhood,
            lat: Number(latStr),
            lon: Number(lonStr),
            phone: phone || undefined,
            managerEmail: els.ptrMgrEmail.value.trim() || undefined,
            managerPassword: els.ptrMgrPass.value || undefined
          })
        });
        if (!res.ok) return;
      }
      els.createPartnerForm.reset();
      if (window.UgetDS) {
        window.UgetDS.geoNotify({
          title: `Parceiro "${name}" cadastrado!`,
          message: 'Já disponível no Portal de Clubes e Parceiros para receber ofertas.',
          badge: 'Cadastro',
          discount: 'ATIVO'
        });
      }
      loadDirectory();
    });
  });
})();
