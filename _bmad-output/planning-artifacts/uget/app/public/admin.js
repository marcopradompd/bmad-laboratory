/**
 * uGet — Controlador da Central de Cadastro de Clubes e Parceiros
 * Padrão ugetds: modais de cadastro/edição, menu de ações 3 pontinhos (position: fixed),
 * dialogs de confirmação sobrepostos e toasts semânticos (online API + demo offline).
 */
(function () {
  'use strict';

  const SHARED_CLUBS_KEY = 'uget_shared_clubs_v1';
  const SHARED_PARTNERS_KEY = 'uget_shared_partners_v1';
  const SHARED_BENEFITS_KEY = 'uget_shared_benefits_v1';

  const SEED_CLUBS = [
    { id: 'club-oab-ba', name: 'OAB-BA · CAAB', segment: 'Entidade de Classe', membersEstimate: 45000, isActive: true },
    { id: 'club-abm', name: 'ABM · Associação Médica', segment: 'Entidade de Classe', membersEstimate: 20000, isActive: true },
    { id: 'club-croba', name: 'CROBA · Odontologia', segment: 'Entidade de Classe', membersEstimate: 17000, isActive: true },
    { id: 'club-esquadrao', name: 'Sócio Esquadrão', segment: 'Clube Esportivo', membersEstimate: 15000, isActive: true },
    { id: 'club-atarde', name: 'Clube A Tarde+', segment: 'Rede de Comunicação', membersEstimate: 42000, isActive: true },
    { id: 'club-alpha', name: 'AlphaClub Benefícios', segment: 'Bem-Estar & Fitness', membersEstimate: 10000, isActive: true }
  ];

  const SEED_PARTNERS = [
    { id: 'ptr-drogaria-vida', name: 'Drogaria Vida Barra', category: 'Saúde', phone: '+557133331010', isActive: true, units: [{ neighborhood: 'Barra', address: 'Av. Oceânica, 420', lat: -13.0098, lon: -38.5315 }] },
    { id: 'ptr-cafe-origem', name: 'Café & Bistrô Origem', category: 'Gastronomia', phone: '+557133332020', isActive: true, units: [{ neighborhood: 'Barra', address: 'Av. Sete de Setembro, 3680', lat: -13.0052, lon: -38.5322 }] },
    { id: 'ptr-academia-pulse', name: 'Rede Academia Pulse', category: 'Bem-Estar', phone: '+557133333030', isActive: true, units: [{ neighborhood: 'Pituba', address: 'Av. Octávio Mangabeira, 1180', lat: -13.0038, lon: -38.4585 }] },
    { id: 'ptr-livraria-atlantico', name: 'Livraria Atlântico', category: 'Educação', phone: '+557133334040', isActive: true, units: [{ neighborhood: 'Chame-Chame', address: 'Av. Centenário, 2992', lat: -13.0067, lon: -38.5236 }] },
    { id: 'ptr-lab-diagnostica', name: 'Laboratório Diagnóstica', category: 'Saúde', phone: '+557133335050', isActive: true, units: [{ neighborhood: 'Graça', address: 'Rua da Graça, 145', lat: -12.9985, lon: -38.5230 }] },
    { id: 'ptr-auto-prime', name: 'AutoCenter Prime Pituba', category: 'Serviços', phone: '+557133336060', isActive: true, units: [{ neighborhood: 'Pituba', address: 'Av. Paulo VI, 890', lat: -12.9992, lon: -38.4642 }] },
    { id: 'ptr-emporio-mar', name: 'Empório do Mar Gourmet', category: 'Varejo', phone: '+557133337070', isActive: true, units: [{ neighborhood: 'Rio Vermelho', address: 'Rua Fonte do Boi, 210', lat: -13.0124, lon: -38.4918 }] }
  ];

  const state = {
    accessToken: null,
    csrfToken: null,
    offlineMode: false,
    authenticated: false,
    user: null,
    clubs: [],
    partners: [],
    editingClubId: null,
    editingPartnerId: null,
    openMenuBtn: null,
    confirmCallback: null
  };

  const els = {
    authView: document.getElementById('admAuthView'),
    dashView: document.getElementById('admDashView'),
    loginForm: document.getElementById('admLoginForm'),
    emailInput: document.getElementById('admEmail'),
    passwordInput: document.getElementById('admPassword'),
    modePill: document.getElementById('admModePill'),
    refreshBtn: document.getElementById('admRefreshBtn'),
    kpiTotalClubs: document.getElementById('kpiTotalClubs'),
    kpiActiveClubs: document.getElementById('kpiActiveClubs'),
    kpiTotalPartners: document.getElementById('kpiTotalPartners'),
    kpiActivePartners: document.getElementById('kpiActivePartners'),
    clubsTableCount: document.getElementById('clubsTableCount'),
    partnersTableCount: document.getElementById('partnersTableCount'),
    openNewClubBtn: document.getElementById('openNewClubBtn'),
    openNewPartnerBtn: document.getElementById('openNewPartnerBtn'),
    clubsBody: document.getElementById('admClubsBody'),
    partnersBody: document.getElementById('admPartnersBody'),
    rowMenu: document.getElementById('admRowMenu'),

    // Modal Clube
    clubModalBackdrop: document.getElementById('clubModalBackdrop'),
    clubModalTitle: document.getElementById('clubModalTitle'),
    clubModalCloseBtn: document.getElementById('clubModalCloseBtn'),
    clubModalCancelBtn: document.getElementById('clubModalCancelBtn'),
    createClubForm: document.getElementById('createClubForm'),
    clubNameInput: document.getElementById('clubNameInput'),
    clubSegmentInput: document.getElementById('clubSegmentInput'),
    clubMembersInput: document.getElementById('clubMembersInput'),
    clubMgrEmail: document.getElementById('clubMgrEmail'),
    clubMgrPass: document.getElementById('clubMgrPass'),
    clubMgrHint: document.getElementById('clubMgrHint'),
    clubPromoLinksMount: document.getElementById('clubPromoLinksMount'),

    // Modal Parceiro
    partnerModalBackdrop: document.getElementById('partnerModalBackdrop'),
    partnerModalTitle: document.getElementById('partnerModalTitle'),
    partnerModalCloseBtn: document.getElementById('partnerModalCloseBtn'),
    partnerModalCancelBtn: document.getElementById('partnerModalCancelBtn'),
    createPartnerForm: document.getElementById('createPartnerForm'),
    ptrNameInput: document.getElementById('ptrNameInput'),
    ptrCategorySelect: document.getElementById('ptrCategorySelect'),
    ptrAddressInput: document.getElementById('ptrAddressInput'),
    ptrNeighborhoodSelect: document.getElementById('ptrNeighborhoodSelect'),
    ptrPhoneInput: document.getElementById('ptrPhoneInput'),
    ptrMgrEmail: document.getElementById('ptrMgrEmail'),
    ptrMgrPass: document.getElementById('ptrMgrPass'),
    ptrMgrHint: document.getElementById('ptrMgrHint'),

    // Dialog de confirmação
    confirmBackdrop: document.getElementById('admConfirmBackdrop'),
    confirmMessage: document.getElementById('admConfirmMessage'),
    confirmNoBtn: document.getElementById('admConfirmNoBtn'),
    confirmYesBtn: document.getElementById('admConfirmYesBtn')
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(title, message, variant) {
    if (!window.UgetDS) return;
    if (typeof window.UgetDS.toast === 'function') {
      window.UgetDS.toast({ variant: variant || 'geo', title, message });
    } else if (typeof window.UgetDS.geoNotify === 'function') {
      window.UgetDS.geoNotify({ variant: variant || 'geo', title, message, badge: 'Central uGet' });
    }
  }

  function readShared(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return fallback.map((x) => JSON.parse(JSON.stringify(x)));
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

  /* ==========================================================================
     MENU FLUTUANTE DE 3 PONTINHOS (COMPONENTE OFICIAL UGETDS)
     ========================================================================== */
  function closeRowMenu() {
    if (window.UgetDS && typeof window.UgetDS.closeActionMenu === 'function') {
      window.UgetDS.closeActionMenu();
    }
  }

  function openRowMenu(triggerBtn, items) {
    if (window.UgetDS && typeof window.UgetDS.openActionMenu === 'function') {
      window.UgetDS.openActionMenu(triggerBtn, items);
    }
  }

  /* ==========================================================================
     DIALOG DE CONFIRMAÇÃO SOBREPOSTO
     ========================================================================== */
  function openConfirmDialog(message, onConfirm) {
    state.confirmCallback = onConfirm;
    els.confirmMessage.textContent = message;
    els.confirmBackdrop.classList.add('is-open');
  }

  function closeConfirmDialog() {
    state.confirmCallback = null;
    els.confirmBackdrop.classList.remove('is-open');
  }

  let clubLinkImporter = null;

  function extractOfflineBenefitsForClubLinks(club, links) {
    const safeLinks = Array.isArray(links) ? links : [];
    const activeIds = new Set(safeLinks.map((l) => l.id));
    const activeUrls = new Set(safeLinks.map((l) => String(l.url || '').toLowerCase()));

    // Remove convênios importados cujos links foram excluídos
    const existingBenefits = readShared(SHARED_BENEFITS_KEY, []).filter((b) => {
      if (b.clubId !== club.id) return true;
      if (!b.sourceLinkId && !b.sourceLinkUrl) return true;
      return (
        (b.sourceLinkId && activeIds.has(b.sourceLinkId)) ||
        (b.sourceLinkUrl && activeUrls.has(String(b.sourceLinkUrl).toLowerCase()))
      );
    });

    let added = 0;

    safeLinks.forEach((lnk) => {
      const drafts =
        window.UgetDS && typeof window.UgetDS.extractDemoPartnersForLink === 'function'
          ? window.UgetDS.extractDemoPartnersForLink(lnk.url, lnk.alias, club.name)
          : [];

      const matchingExisting = existingBenefits.filter(
        (b) =>
          b.clubId === club.id &&
          (b.sourceLinkId === lnk.id || (b.sourceLinkUrl && b.sourceLinkUrl.toLowerCase() === lnk.url.toLowerCase()))
      );

      const isStalePlaceholder =
        matchingExisting.length > 0 &&
        drafts.length > matchingExisting.length &&
        matchingExisting.every((b) => /^Rede Conveniada |· /.test(String(b.partnerName || '')));

      if (matchingExisting.length > 0 && !isStalePlaceholder) return;

      if (isStalePlaceholder) {
        const staleIds = new Set(matchingExisting.map((b) => b.id));
        for (let i = existingBenefits.length - 1; i >= 0; i--) {
          if (staleIds.has(existingBenefits[i].id)) existingBenefits.splice(i, 1);
        }
      }

      const created = drafts.map((d, idx) => ({
        id: `ben-lnk-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        clubId: club.id,
        clubName: club.name,
        partnerId: `ptr-lnk-${d.partnerName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
        partnerName: d.partnerName,
        title: d.title,
        discountLabel: d.discountLabel,
        rules: d.rules,
        isActive: true,
        beneficiaries: [],
        sourceLinkId: lnk.id,
        sourceLinkAlias: lnk.alias,
        sourceLinkUrl: lnk.url
      }));

      existingBenefits.unshift(...created);
      added += created.length;
    });

    writeShared(SHARED_BENEFITS_KEY, existingBenefits);
    return added;
  }

  /* ==========================================================================
     MODAIS DE CLUBE E PARCEIRO (CRIAR & EDITAR)
     ========================================================================== */
  function openClubModal(club) {
    closeRowMenu();
    els.createClubForm.reset();
    if (clubLinkImporter) clubLinkImporter.reset();
    if (club) {
      state.editingClubId = club.id;
      els.clubModalTitle.textContent = 'Editar Clube ou Associação';
      els.clubNameInput.value = club.name || '';
      els.clubSegmentInput.value = club.segment || '';
      els.clubMembersInput.value = String(club.membersEstimate || 1000);
      els.clubMgrEmail.value = '';
      els.clubMgrPass.value = '';
      els.clubMgrHint.textContent = 'Deixe em branco para manter o acesso do gestor atual sem alterações.';
      if (clubLinkImporter) clubLinkImporter.setLinks(club.promoLinks || []);
    } else {
      state.editingClubId = null;
      els.clubModalTitle.textContent = 'Novo Clube ou Associação';
      els.clubMembersInput.value = '5000';
      els.clubMgrHint.textContent = '';
    }
    els.clubModalBackdrop.classList.add('is-open');
    if (window.UgetDS) window.UgetDS.renderIcons();
    els.clubNameInput.focus();
  }

  function closeClubModal() {
    state.editingClubId = null;
    els.createClubForm.reset();
    els.clubMembersInput.value = '5000';
    els.clubMgrHint.textContent = '';
    if (clubLinkImporter) clubLinkImporter.reset();
    els.clubModalBackdrop.classList.remove('is-open');
  }

  function selectNeighborhoodOption(neighborhood) {
    if (!neighborhood) return;
    const opts = Array.from(els.ptrNeighborhoodSelect.options);
    const match = opts.find((o) => o.value.split('|')[0].toLowerCase() === neighborhood.toLowerCase());
    if (match) els.ptrNeighborhoodSelect.value = match.value;
  }

  function openPartnerModal(partner) {
    closeRowMenu();
    els.createPartnerForm.reset();
    if (partner) {
      state.editingPartnerId = partner.id;
      els.partnerModalTitle.textContent = 'Editar Parceiro';
      els.ptrNameInput.value = partner.name || '';
      if (partner.category) els.ptrCategorySelect.value = partner.category;
      const primaryUnit = partner.units && partner.units[0] ? partner.units[0] : null;
      els.ptrAddressInput.value = primaryUnit ? primaryUnit.address || '' : '';
      if (primaryUnit && primaryUnit.neighborhood) {
        selectNeighborhoodOption(primaryUnit.neighborhood);
      }
      els.ptrPhoneInput.value = partner.phone || '';
      els.ptrMgrEmail.value = '';
      els.ptrMgrPass.value = '';
      els.ptrMgrHint.textContent = 'Deixe em branco para manter o acesso do gestor atual sem alterações.';
    } else {
      state.editingPartnerId = null;
      els.partnerModalTitle.textContent = 'Novo Estabelecimento Conveniado';
      els.ptrMgrHint.textContent = '';
    }
    els.partnerModalBackdrop.classList.add('is-open');
    if (window.UgetDS) window.UgetDS.renderIcons();
    els.ptrNameInput.focus();
  }

  function closePartnerModal() {
    state.editingPartnerId = null;
    els.createPartnerForm.reset();
    els.ptrMgrHint.textContent = '';
    els.partnerModalBackdrop.classList.remove('is-open');
  }

  /* ==========================================================================
     RENDERIZAÇÃO DO DIRETÓRIO (TABELAS & KPIS)
     ========================================================================== */
  function renderDirectory(dir) {
    state.authenticated = true;
    state.clubs = dir.clubs || [];
    state.partners = dir.partners || [];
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
    if (window.UgetAccountMenu) window.UgetAccountMenu.refresh();

    els.kpiTotalClubs.textContent = String(dir.totals.clubs);
    els.kpiActiveClubs.textContent = String(dir.totals.activeClubs);
    els.kpiTotalPartners.textContent = String(dir.totals.partners);
    els.kpiActivePartners.textContent = String(dir.totals.activePartners);
    if (els.clubsTableCount) {
      els.clubsTableCount.textContent = `${state.clubs.length} ${state.clubs.length === 1 ? 'item' : 'itens'}`;
    }
    if (els.partnersTableCount) {
      els.partnersTableCount.textContent = `${state.partners.length} ${state.partners.length === 1 ? 'item' : 'itens'}`;
    }
    els.modePill.textContent = state.offlineMode
      ? 'Modo demonstração local · sincronizado com App e Portal'
      : 'Sincronização ao vivo com App e Portal';

    // Tabela de Clubes e Associações
    els.clubsBody.innerHTML = '';
    if (!state.clubs.length) {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td colspan="4" style="text-align:center; color:var(--uget-ink-muted); padding:26px;">Nenhum clube ou associação cadastrado ainda.</td>';
      els.clubsBody.appendChild(tr);
    } else {
      state.clubs.forEach((c) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>
            <strong style="display:block;">${escapeHtml(c.name)}</strong>
            <span style="font-size:0.75rem; color:var(--uget-ink-muted);">${Number(c.membersEstimate || 0).toLocaleString('pt-BR')} associados estimados</span>
          </td>
          <td>${escapeHtml(c.segment)}</td>
          <td><span class="uget-badge ${c.isActive ? 'uget-badge-success' : ''}">${c.isActive ? 'Ativo' : 'Pausado'}</span></td>
          <td style="text-align:right;"></td>
        `;
        const kebabBtn = document.createElement('button');
        kebabBtn.type = 'button';
        kebabBtn.className = 'uget-kebab-btn';
        kebabBtn.setAttribute('aria-label', `Ações do clube ${c.name}`);
        kebabBtn.setAttribute('aria-haspopup', 'menu');
        kebabBtn.setAttribute('aria-expanded', 'false');
        kebabBtn.innerHTML = '<span data-uget-icon="more-vertical" data-size="16"></span>';
        kebabBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openRowMenu(kebabBtn, [
            {
              label: 'Editar',
              icon: 'edit',
              onClick: () => openClubModal(c)
            },
            {
              label: c.isActive ? 'Pausar' : 'Reativar',
              icon: c.isActive ? 'alert-triangle' : 'check-circle',
              onClick: () => toggleClub(c.id, !c.isActive)
            },
            {
              label: 'Excluir',
              danger: true,
              dividerBefore: true,
              onClick: () =>
                openConfirmDialog('Deseja seguir com a exclusão deste clube ou associação?', () =>
                  deleteClub(c.id)
                )
            }
          ]);
        });
        tr.lastElementChild.appendChild(kebabBtn);
        els.clubsBody.appendChild(tr);
      });
    }

    // Tabela de Parceiros
    els.partnersBody.innerHTML = '';
    if (!state.partners.length) {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td colspan="4" style="text-align:center; color:var(--uget-ink-muted); padding:26px;">Nenhum parceiro cadastrado ainda.</td>';
      els.partnersBody.appendChild(tr);
    } else {
      state.partners.forEach((p) => {
        const unitInfo = p.units && p.units[0] ? `${p.units[0].neighborhood} · ${p.units[0].address}` : 'Salvador/BA';
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>
            <strong style="display:block;">${escapeHtml(p.name)}</strong>
            <span style="font-size:0.76rem; color:var(--uget-ink-muted);">${escapeHtml(unitInfo)}</span>
          </td>
          <td><span class="uget-badge uget-badge-purple">${escapeHtml(p.category)}</span></td>
          <td><span class="uget-badge ${p.isActive ? 'uget-badge-success' : ''}">${p.isActive ? 'Ativo' : 'Pausado'}</span></td>
          <td style="text-align:right;"></td>
        `;
        const kebabBtn = document.createElement('button');
        kebabBtn.type = 'button';
        kebabBtn.className = 'uget-kebab-btn';
        kebabBtn.setAttribute('aria-label', `Ações do parceiro ${p.name}`);
        kebabBtn.setAttribute('aria-haspopup', 'menu');
        kebabBtn.setAttribute('aria-expanded', 'false');
        kebabBtn.innerHTML = '<span data-uget-icon="more-vertical" data-size="16"></span>';
        kebabBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openRowMenu(kebabBtn, [
            {
              label: 'Editar',
              icon: 'edit',
              onClick: () => openPartnerModal(p)
            },
            {
              label: p.isActive ? 'Pausar' : 'Reativar',
              icon: p.isActive ? 'alert-triangle' : 'check-circle',
              onClick: () => togglePartner(p.id, !p.isActive)
            },
            {
              label: 'Excluir',
              danger: true,
              dividerBefore: true,
              onClick: () =>
                openConfirmDialog('Deseja seguir com a exclusão deste parceiro?', () =>
                  deletePartner(p.id)
                )
            }
          ]);
        });
        tr.lastElementChild.appendChild(kebabBtn);
        els.partnersBody.appendChild(tr);
      });
    }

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
      toast('Acesso restrito', 'Entre com uma conta administrativa para gerenciar cadastros.', 'error');
      return;
    }
    renderDirectory(await res.json());
  }

  /* ==========================================================================
     OPERAÇÕES CRUD — CLUBES E PARCEIROS (ONLINE API + DEMO OFFLINE)
     ========================================================================== */
  async function toggleClub(id, isActive) {
    if (state.offlineMode) {
      const clubs = readShared(SHARED_CLUBS_KEY, SEED_CLUBS);
      const item = clubs.find((c) => c.id === id);
      if (item) item.isActive = isActive;
      writeShared(SHARED_CLUBS_KEY, clubs);
      loadDirectory();
      toast(
        isActive ? 'Clube ou associação reativado' : 'Clube ou associação pausado',
        isActive ? 'Disponível novamente no App e no Portal.' : 'Ocultado temporariamente das novas ofertas.',
        isActive ? 'success' : 'warning'
      );
      return;
    }
    await ensureCsrf();
    const res = await fetch(`/api/v1/admin/clubs/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: authHeaders(true),
      body: JSON.stringify({ isActive })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast('Não foi possível atualizar o status', err.error || 'Tente novamente.', 'error');
      return;
    }
    await loadDirectory();
    toast(
      isActive ? 'Clube ou associação reativado' : 'Clube ou associação pausado',
      isActive ? 'Disponível novamente no App e no Portal.' : 'Ocultado temporariamente das novas ofertas.',
      isActive ? 'success' : 'warning'
    );
  }

  async function deleteClub(id) {
    if (state.offlineMode) {
      const clubs = readShared(SHARED_CLUBS_KEY, SEED_CLUBS).filter((c) => c.id !== id);
      writeShared(SHARED_CLUBS_KEY, clubs);
      loadDirectory();
      toast('Clube ou associação excluído', 'Registro removido com sucesso.', 'success');
      return;
    }
    await ensureCsrf();
    const res = await fetch(`/api/v1/admin/clubs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(true)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast('Não foi possível excluir', err.error || 'Tente novamente.', 'error');
      return;
    }
    await loadDirectory();
    toast('Clube ou associação excluído', 'Registro removido com sucesso.', 'success');
  }

  async function togglePartner(id, isActive) {
    if (state.offlineMode) {
      const partners = readShared(SHARED_PARTNERS_KEY, SEED_PARTNERS);
      const item = partners.find((p) => p.id === id);
      if (item) item.isActive = isActive;
      writeShared(SHARED_PARTNERS_KEY, partners);
      loadDirectory();
      toast(
        isActive ? 'Parceiro reativado' : 'Parceiro pausado',
        isActive ? 'Disponível novamente no App e no Portal.' : 'Ocultado temporariamente das novas ofertas.',
        isActive ? 'success' : 'warning'
      );
      return;
    }
    await ensureCsrf();
    const res = await fetch(`/api/v1/admin/partners/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: authHeaders(true),
      body: JSON.stringify({ isActive })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast('Não foi possível atualizar o status', err.error || 'Tente novamente.', 'error');
      return;
    }
    await loadDirectory();
    toast(
      isActive ? 'Parceiro reativado' : 'Parceiro pausado',
      isActive ? 'Disponível novamente no App e no Portal.' : 'Ocultado temporariamente das novas ofertas.',
      isActive ? 'success' : 'warning'
    );
  }

  async function deletePartner(id) {
    if (state.offlineMode) {
      const partners = readShared(SHARED_PARTNERS_KEY, SEED_PARTNERS).filter((p) => p.id !== id);
      writeShared(SHARED_PARTNERS_KEY, partners);
      loadDirectory();
      toast('Parceiro excluído', 'Registro removido com sucesso.', 'success');
      return;
    }
    await ensureCsrf();
    const res = await fetch(`/api/v1/admin/partners/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(true)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast('Não foi possível excluir', err.error || 'Tente novamente.', 'error');
      return;
    }
    await loadDirectory();
    toast('Parceiro excluído', 'Registro removido com sucesso.', 'success');
  }

  function performAdminLogout() {
    closeRowMenu();
    closeClubModal();
    closePartnerModal();
    closeConfirmDialog();
    state.accessToken = null;
    state.offlineMode = false;
    state.authenticated = false;
    state.user = null;
    els.dashView.classList.add('adm-hidden');
    els.authView.classList.remove('adm-hidden');
    if (window.UgetAccountMenu) window.UgetAccountMenu.refresh();
  }

  /* ==========================================================================
     INICIALIZAÇÃO E EVENTOS (ZERO INLINE HANDLERS — CSP ESTRITO)
     ========================================================================== */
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

    // Tecla Esc fecha dialogs/modais na ordem de prioridade (menu 3 pontinhos é gerenciado pelo ugetds)
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (els.confirmBackdrop.classList.contains('is-open')) {
        closeConfirmDialog();
      } else if (els.clubModalBackdrop.classList.contains('is-open')) {
        closeClubModal();
      } else if (els.partnerModalBackdrop.classList.contains('is-open')) {
        closePartnerModal();
      }
    });

    // Login administrativo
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
          toast('Falha no login', 'Verifique seu e-mail e senha administrativos.', 'error');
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

    els.refreshBtn.addEventListener('click', loadDirectory);

    // Abertura e fechamento dos modais
    els.openNewClubBtn.addEventListener('click', () => openClubModal(null));
    els.clubModalCloseBtn.addEventListener('click', closeClubModal);
    els.clubModalCancelBtn.addEventListener('click', closeClubModal);
    els.clubModalBackdrop.addEventListener('click', (e) => {
      if (e.target === els.clubModalBackdrop) closeClubModal();
    });

    els.openNewPartnerBtn.addEventListener('click', () => openPartnerModal(null));
    els.partnerModalCloseBtn.addEventListener('click', closePartnerModal);
    els.partnerModalCancelBtn.addEventListener('click', closePartnerModal);
    els.partnerModalBackdrop.addEventListener('click', (e) => {
      if (e.target === els.partnerModalBackdrop) closePartnerModal();
    });

    // Dialog de confirmação
    els.confirmNoBtn.addEventListener('click', closeConfirmDialog);
    els.confirmBackdrop.addEventListener('click', (e) => {
      if (e.target === els.confirmBackdrop) closeConfirmDialog();
    });
    els.confirmYesBtn.addEventListener('click', async () => {
      const cb = state.confirmCallback;
      closeConfirmDialog();
      if (typeof cb === 'function') await cb();
    });

    // Inicializa Accordion "Adicionar via link" no modal de Clube
    if (window.UgetDS && typeof window.UgetDS.createLinkImporter === 'function' && els.clubPromoLinksMount) {
      clubLinkImporter = window.UgetDS.createLinkImporter(els.clubPromoLinksMount, {
        mode: 'accordion',
        idPrefix: 'admClubLinks'
      });
    }

    // Submit: Criar ou Editar Clube ou Associação
    els.createClubForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = els.clubNameInput.value.trim();
      const segment = els.clubSegmentInput.value.trim();
      const membersEstimate = Number(els.clubMembersInput.value || 1000);
      const managerEmail = els.clubMgrEmail.value.trim() || undefined;
      const managerPassword = els.clubMgrPass.value || undefined;
      const promoLinks = clubLinkImporter ? clubLinkImporter.getLinks() : [];

      if (name.length < 3 || segment.length < 3) {
        toast('Preencha os campos obrigatórios', 'Informe um nome e segmento válidos para o clube.', 'warning');
        return;
      }

      const isEdit = Boolean(state.editingClubId);
      let extractedCount = 0;

      if (state.offlineMode) {
        const clubs = readShared(SHARED_CLUBS_KEY, SEED_CLUBS);
        let savedClub = null;
        if (isEdit) {
          savedClub = clubs.find((c) => c.id === state.editingClubId);
          if (savedClub) {
            savedClub.name = name;
            savedClub.segment = segment;
            savedClub.membersEstimate = membersEstimate;
            savedClub.promoLinks = promoLinks;
          }
        } else {
          savedClub = {
            id: `club-local-${Date.now()}`,
            name,
            segment,
            membersEstimate,
            isActive: true,
            promoLinks
          };
          clubs.unshift(savedClub);
        }
        writeShared(SHARED_CLUBS_KEY, clubs);
        if (savedClub) {
          extractedCount = extractOfflineBenefitsForClubLinks(savedClub, promoLinks);
        }
      } else {
        await ensureCsrf();
        const url = isEdit
          ? `/api/v1/admin/clubs/${encodeURIComponent(state.editingClubId)}`
          : '/api/v1/admin/clubs';
        const res = await fetch(url, {
          method: isEdit ? 'PUT' : 'POST',
          headers: authHeaders(true),
          body: JSON.stringify({
            name,
            segment,
            membersEstimate,
            managerEmail,
            managerPassword,
            promoLinks
          })
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          toast('Não foi possível salvar', err.error || 'Verifique os dados informados.', 'error');
          return;
        }
        const savedData = await res.json().catch(() => ({}));
        extractedCount = Number(savedData.extractedCount || 0);
      }

      closeClubModal();
      await loadDirectory();
      toast(
        'Clube ou associado salvo com sucesso',
        extractedCount > 0
          ? `${extractedCount} convênio(s) absorvido(s) automaticamente dos links informados.`
          : 'Lista e indicadores atualizados.',
        'success'
      );
    });

    // Submit: Criar ou Editar Parceiro
    els.createPartnerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = els.ptrNameInput.value.trim();
      const category = els.ptrCategorySelect.value;
      const address = els.ptrAddressInput.value.trim();
      const [neighborhood, latStr, lonStr] = els.ptrNeighborhoodSelect.value.split('|');
      const phone = els.ptrPhoneInput.value.trim();
      const managerEmail = els.ptrMgrEmail.value.trim() || undefined;
      const managerPassword = els.ptrMgrPass.value || undefined;

      if (name.length < 3 || address.length < 4) {
        toast('Preencha os campos obrigatórios', 'Informe um nome e endereço válidos para o parceiro.', 'warning');
        return;
      }

      const isEdit = Boolean(state.editingPartnerId);

      if (state.offlineMode) {
        const partners = readShared(SHARED_PARTNERS_KEY, SEED_PARTNERS);
        if (isEdit) {
          const existing = partners.find((p) => p.id === state.editingPartnerId);
          if (existing) {
            existing.name = name;
            existing.category = category;
            existing.phone = phone;
            existing.units = [{ neighborhood, address, lat: Number(latStr), lon: Number(lonStr) }];
          }
        } else {
          partners.unshift({
            id: `ptr-local-${Date.now()}`,
            name,
            category,
            phone,
            isActive: true,
            units: [{ neighborhood, address, lat: Number(latStr), lon: Number(lonStr) }]
          });
        }
        writeShared(SHARED_PARTNERS_KEY, partners);
      } else {
        await ensureCsrf();
        const url = isEdit
          ? `/api/v1/admin/partners/${encodeURIComponent(state.editingPartnerId)}`
          : '/api/v1/admin/partners';
        const res = await fetch(url, {
          method: isEdit ? 'PUT' : 'POST',
          headers: authHeaders(true),
          body: JSON.stringify({
            name,
            category,
            address,
            neighborhood,
            lat: Number(latStr),
            lon: Number(lonStr),
            phone: phone || undefined,
            managerEmail,
            managerPassword
          })
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          toast('Não foi possível salvar', err.error || 'Verifique os dados informados.', 'error');
          return;
        }
      }

      closePartnerModal();
      await loadDirectory();
      toast('Parceiro salvo com sucesso', 'Lista e indicadores atualizados.', 'success');
    });
  });
})();
