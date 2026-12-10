/**
 * uGet — Controlador do Portal de Clubes e Parceiros (Módulo 5 + Wizard Multi-Step & Menu 3 Pontinhos)
 * Funciona com a API real (http://localhost:4000/b2b) e também em modo demo offline (file:///).
 * 100% compatível com CSP estrita (script-src 'self', zero inline handlers).
 */
(function () {
  'use strict';

  const SHARED_CLUBS_KEY = 'uget_shared_clubs_v1';
  const SHARED_PARTNERS_KEY = 'uget_shared_partners_v1';
  const SHARED_BENEFITS_KEY = 'uget_shared_benefits_v1';

  const DEMO_CLUBS = [
    { id: 'club-oab-ba', name: 'OAB-BA · CAAB' },
    { id: 'club-abm', name: 'ABM · Associação Médica' },
    { id: 'club-croba', name: 'CROBA · Odontologia' },
    { id: 'club-esquadrao', name: 'Sócio Esquadrão' },
    { id: 'club-atarde', name: 'Clube A Tarde+' },
    { id: 'club-alpha', name: 'AlphaClub Benefícios' }
  ];

  const DEMO_PARTNERS = [
    { id: 'ptr-drogaria-vida', name: 'Drogaria Vida Barra' },
    { id: 'ptr-cafe-origem', name: 'Café & Bistrô Origem' },
    { id: 'ptr-academia-pulse', name: 'Rede Academia Pulse' },
    { id: 'ptr-livraria-atlantico', name: 'Livraria Atlântico' },
    { id: 'ptr-lab-diagnostica', name: 'Laboratório Diagnóstica' },
    { id: 'ptr-auto-prime', name: 'AutoCenter Prime Pituba' },
    { id: 'ptr-emporio-mar', name: 'Empório do Mar Gourmet' }
  ];

  function readShared(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return fallback.map((item) => JSON.parse(JSON.stringify(item)));
  }

  function writeShared(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage errors
    }
  }

  const DEMO_BENEFITS = [
    {
      id: 'ben-drogaria-oab',
      clubId: 'club-oab-ba',
      clubName: 'OAB-BA · CAAB',
      partnerId: 'ptr-drogaria-vida',
      partnerName: 'Drogaria Vida Barra',
      title: 'Desconto em Medicamentos & Dermocosméticos',
      discountLabel: '25% OFF',
      rules: 'Apresente o uGet Pass antes de fechar a compra.',
      isActive: true,
      beneficiaries: []
    },
    {
      id: 'ben-cafe-oab',
      clubId: 'club-oab-ba',
      clubName: 'OAB-BA · CAAB',
      partnerId: 'ptr-cafe-origem',
      partnerName: 'Café & Bistrô Origem',
      title: 'Almoço Executivo & Cafés Especiais',
      discountLabel: '20% OFF',
      rules: 'Válido no almoço executivo para titular + 1 acompanhante.',
      isActive: true,
      beneficiaries: []
    },
    {
      id: 'ben-livraria-oab',
      clubId: 'club-oab-ba',
      clubName: 'OAB-BA · CAAB',
      partnerId: 'ptr-livraria-atlantico',
      partnerName: 'Livraria Atlântico',
      title: 'Obras Jurídicas, Técnicas & Literatura',
      discountLabel: '18% OFF',
      rules: '18% OFF em livros jurídicos e técnicos.',
      isActive: true,
      beneficiaries: []
    }
  ];

  const KEBAB_SVG =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';

  const state = {
    accessToken: null,
    csrfToken: null,
    dashboard: null,
    offlineMode: false,
    offlineRole: 'CLUB_MANAGER',
    offlineTenantId: 'club-oab-ba',
    offlineValidated: 14,
    offlineBenefits: readShared(SHARED_BENEFITS_KEY, DEMO_BENEFITS),
    user: null,
    // Estado do Wizard Multi-Step
    wizard: {
      isOpen: false,
      editingBenefitId: null,
      step: 1,
      beneficiaries: [],
      editingBeneficiaryIdx: null
    },
    // Menu 3 pontinhos ativo
    openRowMenuTrigger: null,
    // Dialog de confirmação ativo
    confirmAction: null
  };

  const els = {
    authView: document.getElementById('b2bAuthView'),
    dashView: document.getElementById('b2bDashView'),
    scopeBadge: document.getElementById('b2bScopeBadge'),
    scopeSubtitle: document.getElementById('b2bScopeSubtitle'),
    loginForm: document.getElementById('b2bLoginForm'),
    entitySelect: document.getElementById('b2bEntitySelect'),
    credentialsBlock: document.getElementById('b2bCredentialsBlock'),
    emailInput: document.getElementById('b2bEmail'),
    passwordInput: document.getElementById('b2bPassword'),
    refreshBtn: document.getElementById('b2bRefreshBtn'),
    kpiActiveBenefits: document.getElementById('kpiActiveBenefits'),
    kpiValidated: document.getElementById('kpiValidated'),
    kpiRating: document.getElementById('kpiRating'),
    kpiSavings: document.getElementById('kpiSavings'),
    validateForm: document.getElementById('b2bValidateForm'),
    signedCodeInput: document.getElementById('signedCodeInput'),
    validateResultBox: document.getElementById('validateResultBox'),
    benefitsTableCount: document.getElementById('benefitsTableCount'),
    benefitsBody: document.getElementById('b2bBenefitsBody'),
    openNewBenefitBtn: document.getElementById('openNewBenefitBtn'),
    openClubLinksBtn: document.getElementById('openClubLinksBtn'),
    clubLinksModal: document.getElementById('clubLinksModal'),
    clubLinksCloseBtn: document.getElementById('clubLinksCloseBtn'),
    clubLinksCancelBtn: document.getElementById('clubLinksCancelBtn'),
    clubLinksSaveBtn: document.getElementById('clubLinksSaveBtn'),
    b2bClubLinksMount: document.getElementById('b2bClubLinksMount'),
    rowActionMenu: document.getElementById('b2bRowActionMenu'),
    // Wizard
    wizardModal: document.getElementById('benefitWizardModal'),
    wizardModalTitle: document.getElementById('wizardModalTitle'),
    wizardCloseBtn: document.getElementById('wizardCloseBtn'),
    wizardStep1Pill: document.getElementById('wizardStep1Pill'),
    wizardStep2Pill: document.getElementById('wizardStep2Pill'),
    wizardStep1Panel: document.getElementById('wizardStep1Panel'),
    wizardStep2Panel: document.getElementById('wizardStep2Panel'),
    wizardFooterStep1: document.getElementById('wizardFooterStep1'),
    wizardFooterStep2: document.getElementById('wizardFooterStep2'),
    wizardCancel1Btn: document.getElementById('wizardCancel1Btn'),
    wizardNextBtn: document.getElementById('wizardNextBtn'),
    wizardCancel2Btn: document.getElementById('wizardCancel2Btn'),
    wizardSubmitBtn: document.getElementById('wizardSubmitBtn'),
    wizClubSelect: document.getElementById('wizClubSelect'),
    wizPartnerSelect: document.getElementById('wizPartnerSelect'),
    wizTitleInput: document.getElementById('wizTitleInput'),
    wizDiscountInput: document.getElementById('wizDiscountInput'),
    wizRulesInput: document.getElementById('wizRulesInput'),
    wizSourceLinkInput: document.getElementById('wizSourceLinkInput'),
    // Accordion Beneficiário
    beneficiaryAccordion: document.getElementById('beneficiaryAccordion'),
    beneficiaryAccordionTrigger: document.getElementById('beneficiaryAccordionTrigger'),
    bnfNameInput: document.getElementById('bnfNameInput'),
    bnfBirthInput: document.getElementById('bnfBirthInput'),
    bnfCpfInput: document.getElementById('bnfCpfInput'),
    bnfAddressInput: document.getElementById('bnfAddressInput'),
    bnfPhoneInput: document.getElementById('bnfPhoneInput'),
    bnfEmailInput: document.getElementById('bnfEmailInput'),
    bnfPasswordInput: document.getElementById('bnfPasswordInput'),
    bnfPasswordLabel: document.getElementById('bnfPasswordLabel'),
    bnfRegisteredAtWrap: document.getElementById('bnfRegisteredAtWrap'),
    bnfRegisteredAtInput: document.getElementById('bnfRegisteredAtInput'),
    bnfCreateActions: document.getElementById('bnfCreateActions'),
    bnfEditActions: document.getElementById('bnfEditActions'),
    bnfAddBtn: document.getElementById('bnfAddBtn'),
    bnfCancelEditBtn: document.getElementById('bnfCancelEditBtn'),
    bnfSaveEditBtn: document.getElementById('bnfSaveEditBtn'),
    bnfListCount: document.getElementById('bnfListCount'),
    bnfEmptyState: document.getElementById('bnfEmptyState'),
    bnfTableWrap: document.getElementById('bnfTableWrap'),
    bnfTableBody: document.getElementById('bnfTableBody'),
    // Dialog Confirmação
    confirmModal: document.getElementById('b2bConfirmModal'),
    confirmMessage: document.getElementById('b2bConfirmMessage'),
    confirmNoBtn: document.getElementById('b2bConfirmNoBtn'),
    confirmYesBtn: document.getElementById('b2bConfirmYesBtn')
  };

  function toast(title, message, badge, discount, variant) {
    if (window.UgetDS && window.UgetDS.geoNotify) {
      window.UgetDS.geoNotify({
        title,
        message: message || '',
        badge: badge || 'Portal',
        discount: discount || 'OK',
        variant: variant || 'geo'
      });
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function maskCpf(raw) {
    const d = String(raw || '').replace(/\D/g, '').slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
    if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  }

  function maskPhone(raw) {
    const d = String(raw || '').replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d ? `(${d}` : '';
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }

  function formatDateBr(isoOrDate) {
    if (!isoOrDate) return new Date().toLocaleDateString('pt-BR');
    const d = new Date(isoOrDate);
    if (Number.isNaN(d.getTime())) return String(isoOrDate);
    return d.toLocaleDateString('pt-BR');
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
  }

  function isValidCpfBasic(cpf) {
    const d = String(cpf || '').replace(/\D/g, '');
    return d.length === 11 && !/^(\d)\1{10}$/.test(d);
  }

  async function ensureCsrf() {
    if (state.csrfToken) return state.csrfToken;
    const res = await fetch('/api/v1/security/csrf');
    if (!res.ok) throw new Error('API_OFFLINE');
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

  /* ==================== DIALOG DE CONFIRMAÇÃO ==================== */
  function openConfirmDialog(message, onConfirm) {
    state.confirmAction = onConfirm;
    els.confirmMessage.textContent = message;
    els.confirmModal.classList.add('is-open');
  }

  function closeConfirmDialog() {
    state.confirmAction = null;
    els.confirmModal.classList.remove('is-open');
  }

  /* ==================== MENU 3 PONTINHOS FLUTUANTE (OFICIAL UGETDS) ==================== */
  function closeRowActionMenu() {
    if (window.UgetDS && typeof window.UgetDS.closeActionMenu === 'function') {
      window.UgetDS.closeActionMenu();
    }
  }

  function openRowActionMenu(triggerBtn, benefit) {
    if (!window.UgetDS || typeof window.UgetDS.openActionMenu !== 'function') return;
    window.UgetDS.openActionMenu(triggerBtn, [
      {
        label: 'Editar',
        onClick: () => handleEditBenefit(benefit)
      },
      {
        label: benefit.isActive ? 'Pausar' : 'Reativar',
        onClick: () => handleToggleBenefitStatus(benefit, !benefit.isActive)
      },
      {
        label: 'Excluir',
        danger: true,
        dividerBefore: true,
        onClick: () =>
          openConfirmDialog('Deseja seguir com a exclusão deste convênio?', () =>
            handleDeleteBenefit(benefit)
          )
      }
    ]);
  }

  /* ==================== WIZARD MULTI-STEP ==================== */
  function setAccordionOpen(open) {
    els.beneficiaryAccordion.classList.toggle('is-open', open);
    els.beneficiaryAccordionTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function resetBeneficiaryForm() {
    state.wizard.editingBeneficiaryIdx = null;
    els.bnfNameInput.value = '';
    els.bnfBirthInput.value = '';
    els.bnfCpfInput.value = '';
    els.bnfAddressInput.value = '';
    els.bnfPhoneInput.value = '';
    els.bnfEmailInput.value = '';
    els.bnfPasswordInput.value = '';
    els.bnfPasswordLabel.textContent = 'Senha';
    els.bnfPasswordInput.placeholder = 'Mínimo 6 caracteres';
    els.bnfRegisteredAtWrap.classList.add('b2b-hidden');
    els.bnfRegisteredAtInput.value = '';
    els.bnfCreateActions.classList.remove('b2b-hidden');
    els.bnfEditActions.classList.add('b2b-hidden');
  }

  function setWizardStep(step) {
    state.wizard.step = step;
    const isStep1 = step === 1;
    els.wizardStep1Panel.classList.toggle('b2b-hidden', !isStep1);
    els.wizardStep2Panel.classList.toggle('b2b-hidden', isStep1);
    els.wizardFooterStep1.classList.toggle('b2b-hidden', !isStep1);
    els.wizardFooterStep2.classList.toggle('b2b-hidden', isStep1);

    els.wizardStep1Pill.classList.toggle('is-active', isStep1);
    els.wizardStep1Pill.classList.toggle('is-done', !isStep1);
    els.wizardStep1Pill.setAttribute('aria-selected', isStep1 ? 'true' : 'false');

    els.wizardStep2Pill.classList.toggle('is-active', !isStep1);
    els.wizardStep2Pill.setAttribute('aria-selected', !isStep1 ? 'true' : 'false');
  }

  function populateWizardSelects() {
    if (!state.dashboard) return;
    const data = state.dashboard;
    els.wizClubSelect.innerHTML = data.clubs
      .filter((c) => data.scope.role !== 'CLUB_MANAGER' || c.id === data.scope.tenantId)
      .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
      .join('');

    els.wizPartnerSelect.innerHTML = data.partners
      .filter((p) => data.scope.role !== 'PARTNER_MANAGER' || p.id === data.scope.tenantId)
      .map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`)
      .join('');
  }

  function renderBeneficiariesTable() {
    const list = state.wizard.beneficiaries;
    els.bnfListCount.textContent = `${list.length} cadastrado(s)`;
    els.bnfEmptyState.classList.toggle('b2b-hidden', list.length > 0);
    els.bnfTableWrap.classList.toggle('b2b-hidden', list.length === 0);
    els.bnfTableBody.innerHTML = '';

    list.forEach((bnf, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${escapeHtml(bnf.name)}</strong></td>
        <td>${escapeHtml(bnf.phone)}</td>
        <td>${escapeHtml(bnf.email)}</td>
        <td class="uget-mono" style="font-size:0.78rem;">${escapeHtml(formatDateBr(bnf.registeredAt))}</td>
        <td>
          <div style="display:flex; gap:6px;">
            <button type="button" class="uget-btn uget-btn-outline uget-btn-sm" data-bnf-edit="${idx}" style="height:30px; padding:0 12px; font-size:0.76rem;">Editar</button>
            <button type="button" class="uget-btn uget-btn-outline uget-btn-sm" data-bnf-del="${idx}" style="height:30px; padding:0 12px; font-size:0.76rem; color:var(--uget-error-ink); border-color:var(--uget-error-border);">Excluir</button>
          </div>
        </td>
      `;
      els.bnfTableBody.appendChild(tr);
    });
  }

  function openBenefitWizard(editData) {
    populateWizardSelects();
    resetBeneficiaryForm();
    setAccordionOpen(false);
    setWizardStep(1);

    if (editData) {
      state.wizard.editingBenefitId = editData.benefit.id;
      els.wizardModalTitle.textContent = 'Editar convênio';
      els.wizardSubmitBtn.textContent = 'Salvar alterações';
      els.wizClubSelect.value = editData.benefit.clubId;
      els.wizPartnerSelect.value = editData.benefit.partnerId;
      els.wizTitleInput.value = editData.benefit.title || '';
      els.wizDiscountInput.value = editData.benefit.discountLabel || '';
      els.wizRulesInput.value = editData.benefit.rules || '';
      if (els.wizSourceLinkInput) els.wizSourceLinkInput.value = editData.benefit.sourceLinkUrl || '';
      state.wizard.beneficiaries = (editData.beneficiaries || []).map((b) => ({ ...b }));
    } else {
      state.wizard.editingBenefitId = null;
      els.wizardModalTitle.textContent = 'Novo convênio';
      els.wizardSubmitBtn.textContent = 'Salvar convênio';
      els.wizTitleInput.value = '';
      els.wizDiscountInput.value = '';
      els.wizRulesInput.value = '';
      if (els.wizSourceLinkInput) els.wizSourceLinkInput.value = '';
      state.wizard.beneficiaries = [];
    }

    renderBeneficiariesTable();
    state.wizard.isOpen = true;
    els.wizardModal.classList.add('is-open');
  }

  function closeBenefitWizard() {
    state.wizard.isOpen = false;
    state.wizard.editingBenefitId = null;
    state.wizard.beneficiaries = [];
    resetBeneficiaryForm();
    setAccordionOpen(false);
    els.wizardModal.classList.remove('is-open');
  }

  function validateStep1() {
    const title = els.wizTitleInput.value.trim();
    const discount = els.wizDiscountInput.value.trim();
    const rules = els.wizRulesInput.value.trim();
    if (!els.wizClubSelect.value || !els.wizPartnerSelect.value) {
      toast('Selecione clube e parceiro', 'Escolha o clube e o parceiro antes de prosseguir.', 'Atenção', 'AVISO', 'warning');
      return false;
    }
    if (title.length < 4 || discount.length < 2 || rules.length < 6) {
      toast('Campos obrigatórios', 'Preencha título da oferta (mín. 4), desconto e regras de uso (mín. 6).', 'Atenção', 'AVISO', 'warning');
      return false;
    }
    return true;
  }

  function readAndValidateBeneficiary(isEdit) {
    const name = els.bnfNameInput.value.trim();
    const birthDate = els.bnfBirthInput.value.trim();
    const cpf = maskCpf(els.bnfCpfInput.value);
    const address = els.bnfAddressInput.value.trim();
    const phone = maskPhone(els.bnfPhoneInput.value);
    const email = els.bnfEmailInput.value.trim().toLowerCase();
    const password = els.bnfPasswordInput.value;

    if (name.length < 2) return { error: 'Informe o nome completo do beneficiário.' };
    if (!birthDate) return { error: 'Informe a data de nascimento.' };
    if (!isValidCpfBasic(cpf)) return { error: 'Informe um CPF válido com 11 dígitos.' };
    if (address.length < 4) return { error: 'Informe o endereço completo.' };
    if (phone.replace(/\D/g, '').length < 10) return { error: 'Informe um telefone válido com DDD.' };
    if (!isValidEmail(email)) return { error: 'Informe um e-mail válido.' };
    if (!isEdit && password.length < 6) return { error: 'Informe uma senha com pelo menos 6 caracteres.' };
    if (isEdit && password.length > 0 && password.length < 6) {
      return { error: 'Se informar nova senha, ela deve ter pelo menos 6 caracteres.' };
    }

    return {
      value: {
        name,
        birthDate,
        cpf,
        address,
        phone,
        email,
        ...(password ? { password } : {})
      }
    };
  }

  /* ==================== CRUD CONVÊNIOS (ONLINE + OFFLINE) ==================== */
  async function handleEditBenefit(benefit) {
    if (state.offlineMode) {
      const found = state.offlineBenefits.find((b) => b.id === benefit.id);
      if (!found) return;
      openBenefitWizard({ benefit: found, beneficiaries: found.beneficiaries || [] });
      return;
    }
    const res = await fetch(`/api/v1/b2b/benefits/${encodeURIComponent(benefit.id)}`, {
      headers: authHeaders(false)
    });
    if (!res.ok) {
      toast('Erro ao carregar convênio', 'Não foi possível abrir os dados para edição.', 'Erro', 'ERRO');
      return;
    }
    const data = await res.json();
    openBenefitWizard(data);
  }

  async function handleToggleBenefitStatus(benefit, nextActive) {
    if (state.offlineMode) {
      const item = state.offlineBenefits.find((x) => x.id === benefit.id);
      if (item) item.isActive = nextActive;
      writeShared(SHARED_BENEFITS_KEY, state.offlineBenefits);
      await loadDashboard();
      toast(
        nextActive ? 'Convênio reativado' : 'Convênio pausado',
        `${benefit.partnerName} atualizado com sucesso.`,
        'Convênios',
        nextActive ? 'ATIVO' : 'PAUSADO',
        nextActive ? 'success' : 'warning'
      );
      return;
    }
    await ensureCsrf();
    const res = await fetch(`/api/v1/b2b/benefits/${encodeURIComponent(benefit.id)}/status`, {
      method: 'PATCH',
      headers: authHeaders(true),
      body: JSON.stringify({ isActive: nextActive })
    });
    if (res.ok) {
      await loadDashboard();
      toast(
        nextActive ? 'Convênio reativado' : 'Convênio pausado',
        `${benefit.partnerName} atualizado com sucesso.`,
        'Convênios',
        nextActive ? 'ATIVO' : 'PAUSADO',
        nextActive ? 'success' : 'warning'
      );
    }
  }

  async function handleDeleteBenefit(benefit) {
    if (state.offlineMode) {
      state.offlineBenefits = state.offlineBenefits.filter((x) => x.id !== benefit.id);
      writeShared(SHARED_BENEFITS_KEY, state.offlineBenefits);
      await loadDashboard();
      toast('Convênio excluído', 'O convênio foi removido da sua listagem.', 'Convênios', 'EXCLUÍDO', 'success');
      return;
    }
    await ensureCsrf();
    const res = await fetch(`/api/v1/b2b/benefits/${encodeURIComponent(benefit.id)}`, {
      method: 'DELETE',
      headers: authHeaders(true)
    });
    if (res.ok) {
      await loadDashboard();
      toast('Convênio excluído', 'O convênio foi removido da sua listagem.', 'Convênios', 'EXCLUÍDO', 'success');
    } else {
      const err = await res.json().catch(() => ({}));
      toast('Erro ao excluir', err.error || 'Não foi possível excluir este convênio.', 'Erro', 'ERRO', 'error');
    }
  }

  async function handleSubmitWizard() {
    if (!validateStep1()) {
      setWizardStep(1);
      return;
    }

    const payload = {
      clubId: els.wizClubSelect.value,
      partnerId: els.wizPartnerSelect.value,
      title: els.wizTitleInput.value.trim(),
      discountLabel: els.wizDiscountInput.value.trim(),
      rules: els.wizRulesInput.value.trim(),
      sourceLinkUrl: els.wizSourceLinkInput ? els.wizSourceLinkInput.value.trim() || undefined : undefined,
      beneficiaries: state.wizard.beneficiaries
    };
    const isEdit = Boolean(state.wizard.editingBenefitId);

    if (state.offlineMode) {
      const clubObj = (state.dashboard?.clubs || DEMO_CLUBS).find((c) => c.id === payload.clubId) || DEMO_CLUBS[0];
      const partnerObj = (state.dashboard?.partners || DEMO_PARTNERS).find((p) => p.id === payload.partnerId) || DEMO_PARTNERS[0];
      if (isEdit) {
        const target = state.offlineBenefits.find((b) => b.id === state.wizard.editingBenefitId);
        if (target) {
          Object.assign(target, {
            clubId: clubObj.id,
            clubName: clubObj.name,
            partnerId: partnerObj.id,
            partnerName: partnerObj.name,
            title: payload.title,
            discountLabel: payload.discountLabel,
            rules: payload.rules,
            beneficiaries: payload.beneficiaries.map((b) => ({ ...b }))
          });
        }
      } else {
        state.offlineBenefits.unshift({
          id: `ben-demo-${Date.now()}`,
          clubId: clubObj.id,
          clubName: clubObj.name,
          partnerId: partnerObj.id,
          partnerName: partnerObj.name,
          title: payload.title,
          discountLabel: payload.discountLabel,
          rules: payload.rules,
          isActive: true,
          beneficiaries: payload.beneficiaries.map((b) => ({ ...b }))
        });
      }
      writeShared(SHARED_BENEFITS_KEY, state.offlineBenefits);
      closeBenefitWizard();
      await loadDashboard();
      toast(
        isEdit ? 'Alterações salvas com sucesso' : 'Convênio adicionado com sucesso',
        `${partnerObj.name} · ${payload.discountLabel}`,
        'Convênios',
        'SALVO',
        'success'
      );
      return;
    }

    await ensureCsrf();
    const url = isEdit
      ? `/api/v1/b2b/benefits/${encodeURIComponent(state.wizard.editingBenefitId)}`
      : '/api/v1/b2b/benefits';
    const res = await fetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast('Não foi possível salvar', err.error || 'Revise os dados informados.', 'Atenção', 'ERRO', 'error');
      return;
    }

    closeBenefitWizard();
    await loadDashboard();
    toast(
      isEdit ? 'Alterações salvas com sucesso' : 'Convênio adicionado com sucesso',
      `${payload.title} · ${payload.discountLabel}`,
      'Convênios',
      'SALVO',
      'success'
    );
  }

  /* ==================== DASHBOARD & RENDER ==================== */
  function buildOfflineDashboard() {
    const sharedClubs = readShared(SHARED_CLUBS_KEY, DEMO_CLUBS);
    const sharedPartners = readShared(SHARED_PARTNERS_KEY, DEMO_PARTNERS);
    if (state.offlineRole === 'CLUB_MANAGER') {
      const activeClub = sharedClubs.find((c) => c.id === state.offlineTenantId);
      if (activeClub && Array.isArray(activeClub.promoLinks) && activeClub.promoLinks.length > 0) {
        extractOfflineBenefitsForLinks(activeClub, activeClub.promoLinks);
      }
    }
    state.offlineBenefits = readShared(SHARED_BENEFITS_KEY, DEMO_BENEFITS);

    const scoped = state.offlineBenefits.filter((b) =>
      state.offlineRole === 'CLUB_MANAGER'
        ? b.clubId === state.offlineTenantId
        : b.partnerId === state.offlineTenantId
    );
    return {
      scope: {
        role: state.offlineRole,
        tenantId: state.offlineTenantId,
        aggregatedOnly: true
      },
      kpis: {
        totalBenefits: scoped.length,
        activeBenefits: scoped.filter((b) => b.isActive).length,
        totalRedemptionsIssued: state.offlineValidated + 4,
        totalRedemptionsValidated: state.offlineValidated,
        surveyResponses: 12,
        averageRating: 4.9,
        honoredRatePct: 100,
        totalEstimatedSavingsBrl: state.offlineValidated * 42.5
      },
      benefits: scoped,
      clubs: sharedClubs,
      partners: sharedPartners
    };
  }

  function renderDashboardData(data) {
    state.dashboard = data;

    els.authView.classList.add('b2b-hidden');
    els.dashView.classList.remove('b2b-hidden');
    els.scopeBadge.classList.remove('b2b-hidden');

    const roleLabels = {
      CLUB_MANAGER: 'Gestor de Clube',
      PARTNER_MANAGER: 'Gestor de Parceiro',
      SUPER_ADMIN: 'Administrador'
    };
    const friendlyRole = roleLabels[data.scope.role] || 'Gestor';
    const matchedClub = data.clubs.find((c) => c.id === data.scope.tenantId);
    const matchedPartner = data.partners.find((p) => p.id === data.scope.tenantId);
    const orgName = matchedClub?.name || matchedPartner?.name || data.scope.tenantId;
    if (!state.user) {
      state.user = {
        name: `${friendlyRole} ${orgName.split(' ')[0]}`,
        email: els.emailInput ? els.emailInput.value.trim() : 'gestor@uget.app',
        phone: ''
      };
    }
    state.user.role = data.scope.role;
    state.user.orgName = orgName;

    els.scopeBadge.textContent = `${friendlyRole}${state.offlineMode ? ' · Demo' : ''}`;
    els.scopeSubtitle.textContent = `Área exclusiva da sua conta (${friendlyRole}). Os dados pessoais dos beneficiários estão sempre protegidos.${state.offlineMode ? ' · Modo demonstração local.' : ''}`;
    if (window.UgetAccountMenu) window.UgetAccountMenu.refresh();

    els.kpiActiveBenefits.textContent = `${data.kpis.activeBenefits}/${data.kpis.totalBenefits}`;
    els.kpiValidated.textContent = String(data.kpis.totalRedemptionsValidated);
    els.kpiRating.textContent =
      data.kpis.surveyResponses > 0
        ? `★ ${data.kpis.averageRating} (${data.kpis.honoredRatePct}%)`
        : '100%';
    els.kpiSavings.textContent = `R$ ${Number(data.kpis.totalEstimatedSavingsBrl).toFixed(2).replace('.', ',')}`;

    if (els.openClubLinksBtn) {
      const canManageLinks = data.scope.role === 'CLUB_MANAGER' || data.scope.role === 'SUPER_ADMIN';
      els.openClubLinksBtn.classList.toggle('b2b-hidden', !canManageLinks);
    }

    renderBenefitsTable(data.benefits);
    if (window.UgetDS) {
      window.UgetDS.renderIcons();
      window.UgetDS.initFlashlight();
    }
  }

  async function loadDashboard() {
    if (state.offlineMode) {
      renderDashboardData(buildOfflineDashboard());
      return;
    }

    const res = await fetch('/api/v1/b2b/dashboard', { headers: authHeaders(false) });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast('Acesso não autorizado', err.error || 'Sua conta não possui permissão de acesso para esta área.', 'Acesso por perfil', 'RESTRITO');
      return;
    }
    renderDashboardData(await res.json());
  }

  function renderBenefitsTable(benefits) {
    els.benefitsTableCount.textContent = `${benefits.length} ${benefits.length === 1 ? 'item' : 'itens'}`;
    els.benefitsBody.innerHTML = '';

    if (benefits.length === 0) {
      const tr = document.createElement('tr');
      tr.innerHTML =
        '<td colspan="5" style="text-align:center; padding:28px; color:var(--uget-ink-muted);">Nenhum convênio cadastrado ainda. Clique em "Criar novo convênio" para começar.</td>';
      els.benefitsBody.appendChild(tr);
      return;
    }

    benefits.forEach((b) => {
      const tr = document.createElement('tr');
      const originHtml = b.sourceLinkAlias
        ? `<div style="margin-top:4px;">${
            b.sourceLinkUrl
              ? `<a href="${escapeHtml(b.sourceLinkUrl)}" target="_blank" rel="noopener noreferrer" class="uget-link-origin-badge" style="text-decoration:none;" title="${escapeHtml(b.sourceLinkUrl)}"><span data-uget-icon="link" data-size="11"></span><span>${escapeHtml(b.sourceLinkAlias)}</span></a>`
              : `<span class="uget-link-origin-badge"><span data-uget-icon="link" data-size="11"></span><span>${escapeHtml(b.sourceLinkAlias)}</span></span>`
          }</div>`
        : '';
      tr.innerHTML = `
        <td>
          <strong style="display:block;">${escapeHtml(b.partnerName)}</strong>
          <span style="font-size:0.78rem; color:var(--uget-ink-muted);">${escapeHtml(b.title)}</span>
          ${originHtml}
        </td>
        <td><span class="uget-badge uget-badge-purple">${escapeHtml(b.clubName)}</span></td>
        <td><span class="uget-badge uget-badge-berry uget-mono">${escapeHtml(b.discountLabel)}</span></td>
        <td><span class="uget-badge ${b.isActive ? 'uget-badge-success' : ''}">${b.isActive ? 'Ativo' : 'Pausado'}</span></td>
        <td style="text-align:right;"></td>
      `;
      const kebabBtn = document.createElement('button');
      kebabBtn.type = 'button';
      kebabBtn.className = 'b2b-kebab-btn';
      kebabBtn.setAttribute('aria-label', 'Ações do convênio');
      kebabBtn.setAttribute('aria-haspopup', 'menu');
      kebabBtn.setAttribute('aria-expanded', 'false');
      kebabBtn.innerHTML = KEBAB_SVG;
      kebabBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openRowActionMenu(kebabBtn, b);
      });
      tr.lastElementChild.appendChild(kebabBtn);
      els.benefitsBody.appendChild(tr);
    });
  }

  /* ==================== MODAL "ADICIONAR VIA LINK" (LINKS DO CLUBE) ==================== */
  let b2bLinkImporter = null;

  function extractOfflineBenefitsForLinks(club, links) {
    const safeLinks = Array.isArray(links) ? links : [];
    const activeIds = new Set(safeLinks.map((l) => l.id));
    const activeUrls = new Set(safeLinks.map((l) => String(l.url || '').toLowerCase()));

    // Remove convênios importados cujos links foram excluídos
    const allBenefits = readShared(SHARED_BENEFITS_KEY, DEMO_BENEFITS).filter((b) => {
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

      const matchingExisting = allBenefits.filter(
        (b) =>
          b.clubId === club.id &&
          (b.sourceLinkId === lnk.id || (b.sourceLinkUrl && b.sourceLinkUrl.toLowerCase() === lnk.url.toLowerCase()))
      );

      // Se já existirem itens antigos de fallback (ex.: apenas 2 genéricos quando o catálogo tem 20), substitui automaticamente
      const isStalePlaceholder =
        matchingExisting.length > 0 &&
        drafts.length > matchingExisting.length &&
        matchingExisting.every((b) => /^Rede Conveniada |· /.test(String(b.partnerName || '')));

      if (matchingExisting.length > 0 && !isStalePlaceholder) return;

      if (isStalePlaceholder) {
        const staleIds = new Set(matchingExisting.map((b) => b.id));
        for (let i = allBenefits.length - 1; i >= 0; i--) {
          if (staleIds.has(allBenefits[i].id)) allBenefits.splice(i, 1);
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

      allBenefits.unshift(...created);
      added += created.length;
    });

    state.offlineBenefits = allBenefits;
    writeShared(SHARED_BENEFITS_KEY, allBenefits);
    return added;
  }

  async function openClubLinksModal() {
    closeRowActionMenu();
    if (!els.clubLinksModal || !b2bLinkImporter) return;

    if (state.offlineMode) {
      const clubs = readShared(SHARED_CLUBS_KEY, DEMO_CLUBS);
      const currentClub = clubs.find((c) => c.id === state.offlineTenantId);
      b2bLinkImporter.setLinks((currentClub && currentClub.promoLinks) || []);
    } else {
      const res = await fetch('/api/v1/b2b/club-links', { headers: authHeaders(false) });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast('Acesso restrito', err.error || 'Não foi possível carregar os links do clube.', 'Links', 'AVISO', 'warning');
        return;
      }
      const data = await res.json();
      b2bLinkImporter.setLinks(data.links || []);
    }

    els.clubLinksModal.classList.add('is-open');
    if (window.UgetDS) window.UgetDS.renderIcons(els.clubLinksModal);
  }

  function closeClubLinksModal() {
    if (els.clubLinksModal) els.clubLinksModal.classList.remove('is-open');
  }

  async function saveClubLinksModal() {
    if (!b2bLinkImporter) return;
    const links = b2bLinkImporter.getLinks();
    let extractedCount = 0;

    if (state.offlineMode) {
      const clubs = readShared(SHARED_CLUBS_KEY, DEMO_CLUBS);
      let currentClub = clubs.find((c) => c.id === state.offlineTenantId);
      if (!currentClub) {
        currentClub = { id: state.offlineTenantId, name: state.user?.orgName || 'Seu Clube', promoLinks: [] };
        clubs.push(currentClub);
      }
      currentClub.promoLinks = links;
      writeShared(SHARED_CLUBS_KEY, clubs);
      extractedCount = extractOfflineBenefitsForLinks(currentClub, links);
    } else {
      await ensureCsrf();
      const res = await fetch('/api/v1/b2b/club-links', {
        method: 'PUT',
        headers: authHeaders(true),
        body: JSON.stringify({ links })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast('Não foi possível sincronizar', err.error || 'Revise os links informados.', 'Links', 'ERRO', 'error');
        return;
      }
      const data = await res.json();
      extractedCount = Number(data.extractedCount || 0);
    }

    closeClubLinksModal();
    await loadDashboard();
    toast(
      'Links sincronizados com sucesso',
      extractedCount > 0
        ? `${extractedCount} novo(s) convênio(s) absorvido(s) automaticamente para o seu clube.`
        : 'Lista de links do clube atualizada.',
      'Links',
      'SINCRONIZADO',
      'success'
    );
  }

  function performLogout() {
    closeRowActionMenu();
    closeBenefitWizard();
    closeClubLinksModal();
    closeConfirmDialog();
    state.accessToken = null;
    state.dashboard = null;
    state.offlineMode = false;
    state.user = null;
    els.dashView.classList.add('b2b-hidden');
    els.scopeBadge.classList.add('b2b-hidden');
    els.authView.classList.remove('b2b-hidden');
    if (els.entitySelect) els.entitySelect.value = '';
    if (els.credentialsBlock) els.credentialsBlock.classList.add('b2b-hidden');
    if (window.UgetAccountMenu) window.UgetAccountMenu.refresh();
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (window.UgetAccountMenu) {
      window.UgetAccountMenu.mount({
        containerId: 'ugetAccountMenuMount',
        currentProduct: 'b2b',
        getSession: () =>
          state.dashboard && state.user
            ? {
                authenticated: true,
                name: state.user.name,
                email: state.user.email,
                phone: state.user.phone || '',
                role: state.user.role,
                orgName: state.user.orgName,
                accessToken: state.accessToken,
                offlineMode: state.offlineMode
              }
            : { authenticated: false },
        onSessionUpdated: (patch) => {
          if (state.user) Object.assign(state.user, patch);
          if (patch.orgName) loadDashboard();
        },
        onLogout: performLogout
      });
    }

    // Sincroniza o select "Clubes e parceiros" com novos cadastros
    (async function syncEntityDropdown() {
      if (!els.entitySelect) return;
      let clubs = null;
      let partners = null;
      try {
        const [cRes, pRes] = await Promise.all([fetch('/api/v1/clubs'), fetch('/api/v1/partners')]);
        if (cRes.ok && pRes.ok) {
          clubs = (await cRes.json()).clubs || [];
          partners = (await pRes.json()).partners || [];
        }
      } catch {
        try {
          const sc = JSON.parse(localStorage.getItem('uget_shared_clubs_v1') || 'null');
          const sp = JSON.parse(localStorage.getItem('uget_shared_partners_v1') || 'null');
          clubs = Array.isArray(sc) ? sc.filter((x) => x.isActive !== false) : DEMO_CLUBS;
          partners = Array.isArray(sp) ? sp.filter((x) => x.isActive !== false) : DEMO_PARTNERS;
        } catch {
          // keep default options
        }
      }
      if (clubs && partners) {
        els.entitySelect.innerHTML = `
          <option value="">Selecione um clube ou parceiro...</option>
          <optgroup label="Clubes e Associações">
            ${clubs.map((c) => `<option value="club:${c.id}">${escapeHtml(c.name)}</option>`).join('')}
          </optgroup>
          <optgroup label="Estabelecimentos Parceiros">
            ${partners.map((p) => `<option value="partner:${p.id}">${escapeHtml(p.name)}</option>`).join('')}
          </optgroup>
        `;
      }
    })();

    const ENTITY_PRESETS = {
      'club:club-oab-ba': { email: 'gestor@oab-ba.uget.app', pass: 'UgetOabDemoPassword2026' },
      'partner:ptr-drogaria-vida': { email: 'parceiro@drogaria.uget.app', pass: 'UgetPartnerDemoPassword2026' }
    };

    if (els.entitySelect && els.credentialsBlock) {
      els.entitySelect.addEventListener('change', () => {
        const val = els.entitySelect.value;
        if (!val) {
          els.credentialsBlock.classList.add('b2b-hidden');
          els.emailInput.value = '';
          els.passwordInput.value = '';
          return;
        }
        els.credentialsBlock.classList.remove('b2b-hidden');
        const preset = ENTITY_PRESETS[val];
        if (preset) {
          els.emailInput.value = preset.email;
          els.passwordInput.value = preset.pass;
        } else {
          const [, id] = val.split(':');
          els.emailInput.value = `gestor@${id.replace(/^(club|ptr)-/, '')}.uget.app`;
          els.passwordInput.value = 'UgetDemoPassword2026';
        }
        if (window.UgetDS) window.UgetDS.renderIcons(els.credentialsBlock);
      });
    }

    els.loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const selectedEntity = els.entitySelect ? els.entitySelect.value : '';
      if (!selectedEntity) return;
      const email = els.emailInput.value.trim().toLowerCase();
      try {
        await ensureCsrf();
        const res = await fetch('/api/v1/auth/login', {
          method: 'POST',
          headers: authHeaders(true),
          body: JSON.stringify({ email, password: els.passwordInput.value })
        });
        if (!res.ok) {
          toast('Falha no login', 'Verifique e-mail e senha corporativos.', 'Acesso', 'ERRO');
          return;
        }
        const data = await res.json();
        state.offlineMode = false;
        state.accessToken = data.accessToken;
        state.user = data.user || null;
        await loadDashboard();
      } catch {
        state.offlineMode = true;
        const [kind, tenantId] = selectedEntity.split(':');
        state.offlineRole = kind === 'partner' ? 'PARTNER_MANAGER' : 'CLUB_MANAGER';
        state.offlineTenantId = tenantId || 'club-oab-ba';
        await loadDashboard();
        toast('Portal aberto (Modo Demonstração)', 'Exibindo o painel interativo da instituição selecionada.', kind === 'partner' ? 'Parceiro' : 'Clube', 'DEMO');
      }
    });

    els.refreshBtn.addEventListener('click', loadDashboard);

    /* Validador de Caixa */
    els.validateForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = els.signedCodeInput.value.trim();
      if (state.offlineMode) {
        const isOk = code.startsWith('UGET.') || code.startsWith('UG-');
        if (isOk) {
          state.offlineValidated += 1;
          els.validateResultBox.innerHTML = `
            <div class="uget-alert uget-alert-success">
              <div>
                <strong style="display:block;">uGet Pass Validado com Sucesso! (Demo)</strong>
                <span style="font-size:0.82rem;">Convênio verificado · Desconto autorizado no caixa</span>
              </div>
            </div>
          `;
          els.signedCodeInput.value = '';
          loadDashboard();
        } else {
          els.validateResultBox.innerHTML = `
            <div class="uget-alert uget-alert-error">
              <div>
                <strong style="display:block;">Formato Inválido</strong>
                <span style="font-size:0.82rem;">Use um código iniciado por UGET. ou UG- para testar a validação.</span>
              </div>
            </div>
          `;
        }
        return;
      }

      await ensureCsrf();
      const res = await fetch('/api/v1/b2b/checkout/validate', {
        method: 'POST',
        headers: authHeaders(true),
        body: JSON.stringify({ signedCode: code })
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        els.validateResultBox.innerHTML = `
          <div class="uget-alert uget-alert-success">
            <div>
              <strong style="display:block;">uGet Pass Validado com Sucesso!</strong>
              <span style="font-size:0.82rem;">${escapeHtml(data.partnerName || 'Convênio verificado')} · ${escapeHtml(data.discountLabel || 'Desconto autorizado')}</span>
            </div>
          </div>
        `;
        els.signedCodeInput.value = '';
        loadDashboard();
      } else {
        els.validateResultBox.innerHTML = `
          <div class="uget-alert uget-alert-error">
            <div>
              <strong style="display:block;">Código Inválido ou Fora do Escopo</strong>
              <span style="font-size:0.82rem;">${escapeHtml(data.error || data.reason || 'Não foi possível validar o código.')}</span>
            </div>
          </div>
        `;
      }
    });

    /* Eventos do Wizard Multi-Step */
    els.openNewBenefitBtn.addEventListener('click', () => openBenefitWizard(null));
    els.wizardCloseBtn.addEventListener('click', closeBenefitWizard);
    els.wizardCancel1Btn.addEventListener('click', closeBenefitWizard);
    els.wizardCancel2Btn.addEventListener('click', closeBenefitWizard);
    els.wizardNextBtn.addEventListener('click', () => {
      if (validateStep1()) setWizardStep(2);
    });
    els.wizardStep1Pill.addEventListener('click', () => {
      if (state.wizard.step !== 1) setWizardStep(1);
    });
    els.wizardStep2Pill.addEventListener('click', () => {
      if (state.wizard.step === 1 && validateStep1()) setWizardStep(2);
    });
    els.wizardSubmitBtn.addEventListener('click', handleSubmitWizard);

    /* Accordion & Máscaras de Beneficiário */
    els.beneficiaryAccordionTrigger.addEventListener('click', () => {
      const open = !els.beneficiaryAccordion.classList.contains('is-open');
      setAccordionOpen(open);
    });
    els.bnfCpfInput.addEventListener('input', () => {
      els.bnfCpfInput.value = maskCpf(els.bnfCpfInput.value);
    });
    els.bnfPhoneInput.addEventListener('input', () => {
      els.bnfPhoneInput.value = maskPhone(els.bnfPhoneInput.value);
    });

    els.bnfAddBtn.addEventListener('click', () => {
      const check = readAndValidateBeneficiary(false);
      if (check.error) {
        toast('Dados incompletos', check.error, 'Beneficiário', 'AVISO', 'warning');
        return;
      }
      state.wizard.beneficiaries.push({
        ...check.value,
        registeredAt: new Date().toISOString()
      });
      resetBeneficiaryForm();
      setAccordionOpen(false);
      renderBeneficiariesTable();
    });

    els.bnfCancelEditBtn.addEventListener('click', () => {
      resetBeneficiaryForm();
      setAccordionOpen(false);
    });

    els.bnfSaveEditBtn.addEventListener('click', () => {
      const idx = state.wizard.editingBeneficiaryIdx;
      if (idx === null || !state.wizard.beneficiaries[idx]) return;
      const check = readAndValidateBeneficiary(true);
      if (check.error) {
        toast('Dados incompletos', check.error, 'Beneficiário', 'AVISO', 'warning');
        return;
      }
      const prev = state.wizard.beneficiaries[idx];
      state.wizard.beneficiaries[idx] = {
        ...prev,
        ...check.value,
        registeredAt: prev.registeredAt
      };
      resetBeneficiaryForm();
      setAccordionOpen(false);
      renderBeneficiariesTable();
    });

    // Delegação de eventos na tabela de beneficiários (Editar / Excluir)
    els.bnfTableBody.addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-bnf-edit]');
      if (editBtn) {
        const idx = Number(editBtn.getAttribute('data-bnf-edit'));
        const item = state.wizard.beneficiaries[idx];
        if (!item) return;
        state.wizard.editingBeneficiaryIdx = idx;
        els.bnfNameInput.value = item.name || '';
        els.bnfBirthInput.value = item.birthDate || '';
        els.bnfCpfInput.value = maskCpf(item.cpf || '');
        els.bnfAddressInput.value = item.address || '';
        els.bnfPhoneInput.value = maskPhone(item.phone || '');
        els.bnfEmailInput.value = item.email || '';
        els.bnfPasswordInput.value = '';
        els.bnfPasswordLabel.textContent = 'Nova senha (opcional)';
        els.bnfPasswordInput.placeholder = 'Deixe em branco para manter a atual';
        els.bnfRegisteredAtWrap.classList.remove('b2b-hidden');
        els.bnfRegisteredAtInput.value = formatDateBr(item.registeredAt);
        els.bnfCreateActions.classList.add('b2b-hidden');
        els.bnfEditActions.classList.remove('b2b-hidden');
        setAccordionOpen(true);
        return;
      }

      const delBtn = e.target.closest('[data-bnf-del]');
      if (delBtn) {
        const idx = Number(delBtn.getAttribute('data-bnf-del'));
        openConfirmDialog('Deseja seguir com a exclusão deste beneficiário?', () => {
          state.wizard.beneficiaries.splice(idx, 1);
          if (state.wizard.editingBeneficiaryIdx === idx) {
            resetBeneficiaryForm();
            setAccordionOpen(false);
          } else if (state.wizard.editingBeneficiaryIdx !== null && state.wizard.editingBeneficiaryIdx > idx) {
            state.wizard.editingBeneficiaryIdx -= 1;
          }
          renderBeneficiariesTable();
        });
      }
    });

    /* Eventos do Modal "Adicionar via link" (Links do Clube) */
    if (window.UgetDS && typeof window.UgetDS.createLinkImporter === 'function' && els.b2bClubLinksMount) {
      b2bLinkImporter = window.UgetDS.createLinkImporter(els.b2bClubLinksMount, {
        mode: 'inline',
        idPrefix: 'b2bClubLinks'
      });
    }
    if (els.openClubLinksBtn) els.openClubLinksBtn.addEventListener('click', openClubLinksModal);
    if (els.clubLinksCloseBtn) els.clubLinksCloseBtn.addEventListener('click', closeClubLinksModal);
    if (els.clubLinksCancelBtn) els.clubLinksCancelBtn.addEventListener('click', closeClubLinksModal);
    if (els.clubLinksSaveBtn) els.clubLinksSaveBtn.addEventListener('click', saveClubLinksModal);
    if (els.clubLinksModal) {
      els.clubLinksModal.addEventListener('click', (e) => {
        if (e.target === els.clubLinksModal) closeClubLinksModal();
      });
    }

    /* Eventos do Dialog de Confirmação */
    els.confirmNoBtn.addEventListener('click', closeConfirmDialog);
    els.confirmYesBtn.addEventListener('click', async () => {
      const fn = state.confirmAction;
      closeConfirmDialog();
      if (fn) await fn();
    });

    /* Fechamentos globais (click outside, scroll, Esc) */
    document.addEventListener('click', (e) => {
      if (state.openRowMenuTrigger && !els.rowActionMenu.contains(e.target) && !state.openRowMenuTrigger.contains(e.target)) {
        closeRowActionMenu();
      }
    });
    window.addEventListener('scroll', closeRowActionMenu, true);
    window.addEventListener('resize', closeRowActionMenu);
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (els.confirmModal.classList.contains('is-open')) {
        closeConfirmDialog();
      } else if (els.clubLinksModal && els.clubLinksModal.classList.contains('is-open')) {
        closeClubLinksModal();
      } else if (state.openRowMenuTrigger) {
        closeRowActionMenu();
      } else if (state.wizard.isOpen) {
        closeBenefitWizard();
      }
    });
  });
})();
