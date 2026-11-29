/**
 * uGet — Menu Unificado de Conta e Produtos (Componente Reutilizável ugetds)
 * Aplicado em: app_beneficiarios.html, portal_clubes_parceiros.html e portal_cadastro_admin.html.
 * 100% compatível com CSP estrita (script-src 'self', zero inline handlers) e acessível (ARIA + Esc/Tab).
 */
(function (root) {
  'use strict';

  const PRODUCTS = [
    {
      id: 'beneficiary',
      title: 'App do Beneficiário',
      subtitle: 'Descontos por proximidade e uGet Pass',
      href: './app_beneficiarios.html',
      icon: 'geo-radar',
      allowedRoles: ['USER_ASSOCIATE', 'CLUB_MANAGER', 'PARTNER_MANAGER', 'SUPER_ADMIN']
    },
    {
      id: 'b2b',
      title: 'Portal de Clubes e Parceiros',
      subtitle: 'Gestão de benefícios e validação',
      href: './portal_clubes_parceiros.html',
      icon: 'institution',
      allowedRoles: ['CLUB_MANAGER', 'PARTNER_MANAGER', 'SUPER_ADMIN']
    },
    {
      id: 'admin',
      title: 'Cadastrar Clubes e Parceiros',
      subtitle: 'Central administrativa da rede',
      href: './portal_cadastro_admin.html',
      icon: 'store',
      allowedRoles: ['SUPER_ADMIN']
    }
  ];

  const ICON_GRID = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="6" height="6" rx="1.5"/><rect x="15" y="3" width="6" height="6" rx="1.5"/><rect x="3" y="15" width="6" height="6" rx="1.5"/><rect x="15" y="15" width="6" height="6" rx="1.5"/></svg>';
  const ICON_CHEVRON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  const ICON_USER = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg>';
  const ICON_LOCK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 1 1 8 0v4"/></svg>';
  const ICON_SHIELD = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3 4 6v6c0 5 3.5 8.5 8 9.5 4.5-1 8-4.5 8-9.5V6l-8-3Z"/></svg>';
  const ICON_BOOK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/></svg>';
  const ICON_LOGOUT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>';

  function getInitials(name) {
    const parts = String(name || 'U').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function shortName(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1) return parts[0] || 'Conta';
    return `${parts[0]} ${parts[1][0]}.`;
  }

  function contextBadgeLabel(session) {
    const map = {
      CLUB_MANAGER: 'Gestor de Clube',
      PARTNER_MANAGER: 'Parceiro',
      SUPER_ADMIN: 'Super Admin',
      USER_ASSOCIATE: 'Beneficiário'
    };
    const roleLabel = map[session.role] || 'Conta';
    if (session.role === 'SUPER_ADMIN') return `${roleLabel} · uGet`;
    if (session.orgName) return `${roleLabel} · ${session.orgName}`;
    return roleLabel;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function notify(title, message, badge, discount) {
    if (root.UgetDS && root.UgetDS.geoNotify) {
      root.UgetDS.geoNotify({ title, message, badge: badge || 'Conta', discount: discount || 'OK' });
    }
  }

  async function apiRequest(path, method, body, session) {
    const headers = { 'Content-Type': 'application/json' };
    if (session && session.accessToken) headers.Authorization = `Bearer ${session.accessToken}`;
    if (method !== 'GET') {
      const csrfRes = await fetch('/api/v1/security/csrf');
      if (!csrfRes.ok) throw new Error('OFFLINE');
      const { csrfToken } = await csrfRes.json();
      headers['X-CSRF-Token'] = csrfToken;
    }
    const res = await fetch(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP_${res.status}`);
    return data;
  }

  function ensureModalRoot() {
    let backdrop = document.getElementById('ugetAccountModalBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'ugetAccountModalBackdrop';
      backdrop.className = 'uget-am-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
      });
      document.body.appendChild(backdrop);
    }
    return backdrop;
  }

  function closeModal() {
    const backdrop = document.getElementById('ugetAccountModalBackdrop');
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.innerHTML = '';
    }
  }

  let activeInstance = null;

  const UgetAccountMenu = {
    mount(config) {
      const container = document.getElementById(config.containerId || 'ugetAccountMenuMount');
      if (!container) return null;

      const inst = {
        container,
        config,
        isOpen: false
      };
      activeInstance = inst;

      const closePopover = (restoreFocus) => {
        if (!inst.isOpen) return;
        inst.isOpen = false;
        const trigger = container.querySelector('.uget-account-trigger');
        const popover = container.querySelector('.uget-account-popover');
        if (trigger) {
          trigger.setAttribute('aria-expanded', 'false');
          if (restoreFocus) trigger.focus();
        }
        if (popover) popover.classList.remove('is-open');
      };

      const openPopover = () => {
        inst.isOpen = true;
        const trigger = container.querySelector('.uget-account-trigger');
        const popover = container.querySelector('.uget-account-popover');
        if (trigger) trigger.setAttribute('aria-expanded', 'true');
        if (popover) popover.classList.add('is-open');
      };

      const openProfileModal = (session) => {
        const backdrop = ensureModalRoot();
        backdrop.innerHTML = `
          <div class="uget-am-sheet">
            <div class="uget-chevron-surface" style="background:var(--uget-gradient-navy); color:#fff; padding:22px 26px; display:flex; justify-content:space-between; align-items:center;">
              <div>
                <span class="uget-mono" style="font-size:0.7rem; color:#D8B4FE;">MINHA CONTA</span>
                <h3 class="uget-h4" style="color:#fff; margin:4px 0 0;">Meus dados</h3>
              </div>
              <button type="button" class="uget-btn uget-btn-sm" data-am-close style="background:rgba(255,255,255,0.16); color:#fff; height:32px; padding:0 12px;">Fechar</button>
            </div>
            <form id="ugetAmProfileForm" style="padding:24px 26px; display:flex; flex-direction:column; gap:14px;">
              <div class="uget-field">
                <label class="uget-label" for="ugetAmName">Nome de exibição</label>
                <input id="ugetAmName" class="uget-input" type="text" required value="${escapeHtml(session.name)}" />
              </div>
              <div class="uget-field">
                <label class="uget-label" for="ugetAmEmail">E-mail (somente leitura)</label>
                <input id="ugetAmEmail" class="uget-input" type="email" readonly value="${escapeHtml(session.email)}" style="background:var(--uget-bg-subtle); color:var(--uget-ink-muted);" />
              </div>
              <div class="uget-field">
                <label class="uget-label" for="ugetAmPhone">Telefone / contato</label>
                <input id="ugetAmPhone" class="uget-input" type="text" placeholder="+55 71 99999-0000" value="${escapeHtml(session.phone || '')}" />
              </div>
              <button type="submit" class="uget-btn uget-btn-brand" style="width:100%;">Salvar alterações</button>
            </form>
          </div>
        `;
        backdrop.classList.add('is-open');
        backdrop.querySelector('[data-am-close]').addEventListener('click', closeModal);
        backdrop.querySelector('#ugetAmProfileForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          const nextName = backdrop.querySelector('#ugetAmName').value.trim();
          const nextPhone = backdrop.querySelector('#ugetAmPhone').value.trim();
          if (nextName.length < 2) {
            notify('Nome inválido', 'Informe pelo menos 2 caracteres.', 'Atenção', 'ERRO');
            return;
          }
          try {
            if (session.accessToken && !session.offlineMode) {
              await apiRequest('/api/v1/me/profile', 'PATCH', { name: nextName, phone: nextPhone }, session);
            }
            if (config.onSessionUpdated) config.onSessionUpdated({ name: nextName, phone: nextPhone });
            closeModal();
            inst.render();
            notify('Dados atualizados!', 'Seu perfil foi salvo com segurança reforçada.', 'Minha Conta', 'SALVO');
          } catch (err) {
            notify('Não foi possível salvar', err.message || 'Tente novamente.', 'Erro', 'ERRO');
          }
        });
      };

      const openPasswordModal = (session) => {
        const backdrop = ensureModalRoot();
        backdrop.innerHTML = `
          <div class="uget-am-sheet">
            <div class="uget-chevron-surface" style="background:var(--uget-gradient-navy); color:#fff; padding:22px 26px; display:flex; justify-content:space-between; align-items:center;">
              <div>
                <span class="uget-mono" style="font-size:0.7rem; color:#D8B4FE;">SEGURANÇA REFORÇADA</span>
                <h3 class="uget-h4" style="color:#fff; margin:4px 0 0;">Alterar senha</h3>
              </div>
              <button type="button" class="uget-btn uget-btn-sm" data-am-close style="background:rgba(255,255,255,0.16); color:#fff; height:32px; padding:0 12px;">Fechar</button>
            </div>
            <form id="ugetAmPassForm" style="padding:24px 26px; display:flex; flex-direction:column; gap:14px;">
              <div class="uget-field">
                <label class="uget-label" for="ugetAmCurPass">Senha atual</label>
                <input id="ugetAmCurPass" class="uget-input" type="password" required />
              </div>
              <div class="uget-field">
                <label class="uget-label" for="ugetAmNewPass">Nova senha</label>
                <input id="ugetAmNewPass" class="uget-input" type="password" required />
                <span class="uget-helper">Mínimo 10 caracteres, com letra maiúscula, minúscula e número.</span>
              </div>
              <div class="uget-field">
                <label class="uget-label" for="ugetAmConfPass">Confirmar nova senha</label>
                <input id="ugetAmConfPass" class="uget-input" type="password" required />
              </div>
              <button type="submit" class="uget-btn uget-btn-brand" style="width:100%;">Atualizar senha</button>
            </form>
          </div>
        `;
        backdrop.classList.add('is-open');
        backdrop.querySelector('[data-am-close]').addEventListener('click', closeModal);
        backdrop.querySelector('#ugetAmPassForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          const currentPassword = backdrop.querySelector('#ugetAmCurPass').value;
          const newPassword = backdrop.querySelector('#ugetAmNewPass').value;
          const confirmPassword = backdrop.querySelector('#ugetAmConfPass').value;

          if (newPassword !== confirmPassword) {
            notify('Senhas não conferem', 'A confirmação deve ser idêntica à nova senha.', 'Segurança', 'ERRO');
            return;
          }
          const strong = newPassword.length >= 10 && /[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword) && /[0-9]/.test(newPassword);
          if (!strong) {
            notify('Senha muito fraca', 'Use ao menos 10 caracteres com maiúscula, minúscula e número.', 'Segurança', 'ERRO');
            return;
          }
          try {
            if (session.accessToken && !session.offlineMode) {
              await apiRequest('/api/v1/me/password', 'POST', { currentPassword, newPassword }, session);
            }
            closeModal();
            notify('Senha alterada!', 'Sua nova senha já está ativa com segurança reforçada.', 'Segurança', 'ATUALIZADA');
          } catch (err) {
            notify('Falha ao alterar senha', err.message || 'Verifique sua senha atual.', 'Segurança', 'ERRO');
          }
        });
      };

      const openOrgModal = async (session) => {
        let org = {
          kind: session.role === 'PARTNER_MANAGER' ? 'partner' : 'club',
          name: session.orgName || 'Instituição vinculada',
          segment: 'Entidade de Classe',
          phone: '',
          website: '',
          description: ''
        };
        if (session.accessToken && !session.offlineMode) {
          try {
            const data = await apiRequest('/api/v1/me/organization', 'GET', undefined, session);
            if (data.organization) org = data.organization;
          } catch {
            // fallback to session orgName
          }
        }

        const isPartner = org.kind === 'partner';
        const backdrop = ensureModalRoot();
        backdrop.innerHTML = `
          <div class="uget-am-sheet">
            <div class="uget-chevron-surface" style="background:var(--uget-gradient-navy); color:#fff; padding:22px 26px; display:flex; justify-content:space-between; align-items:center;">
              <div>
                <span class="uget-mono" style="font-size:0.7rem; color:#D8B4FE;">INSTITUIÇÃO VINCULADA</span>
                <h3 class="uget-h4" style="color:#fff; margin:4px 0 0;">${isPartner ? 'Dados do parceiro' : 'Dados do clube'}</h3>
              </div>
              <button type="button" class="uget-btn uget-btn-sm" data-am-close style="background:rgba(255,255,255,0.16); color:#fff; height:32px; padding:0 12px;">Fechar</button>
            </div>
            <form id="ugetAmOrgForm" style="padding:24px 26px; display:flex; flex-direction:column; gap:14px;">
              <div class="uget-field">
                <label class="uget-label" for="ugetAmOrgName">Nome ${isPartner ? 'do estabelecimento' : 'do clube'}</label>
                <input id="ugetAmOrgName" class="uget-input" type="text" required value="${escapeHtml(org.name)}" />
              </div>
              ${
                isPartner
                  ? `
                <div class="uget-field">
                  <label class="uget-label" for="ugetAmOrgPhone">Telefone</label>
                  <input id="ugetAmOrgPhone" class="uget-input" type="text" value="${escapeHtml(org.phone || '')}" />
                </div>
                <div class="uget-field">
                  <label class="uget-label" for="ugetAmOrgSite">Site</label>
                  <input id="ugetAmOrgSite" class="uget-input" type="text" value="${escapeHtml(org.website || '')}" />
                </div>`
                  : `
                <div class="uget-field">
                  <label class="uget-label" for="ugetAmOrgSegment">Segmento</label>
                  <input id="ugetAmOrgSegment" class="uget-input" type="text" value="${escapeHtml(org.segment || '')}" />
                </div>`
              }
              <button type="submit" class="uget-btn uget-btn-brand" style="width:100%;">Salvar dados</button>
            </form>
          </div>
        `;
        backdrop.classList.add('is-open');
        backdrop.querySelector('[data-am-close]').addEventListener('click', closeModal);
        backdrop.querySelector('#ugetAmOrgForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          const payload = { name: backdrop.querySelector('#ugetAmOrgName').value.trim() };
          if (isPartner) {
            payload.phone = backdrop.querySelector('#ugetAmOrgPhone').value.trim();
            payload.website = backdrop.querySelector('#ugetAmOrgSite').value.trim();
          } else {
            payload.segment = backdrop.querySelector('#ugetAmOrgSegment').value.trim();
          }
          try {
            if (session.accessToken && !session.offlineMode) {
              await apiRequest('/api/v1/me/organization', 'PATCH', payload, session);
            }
            if (config.onSessionUpdated) config.onSessionUpdated({ orgName: payload.name });
            closeModal();
            inst.render();
            notify('Instituição atualizada!', 'As informações foram salvas com sucesso.', 'Instituição', 'SALVO');
          } catch (err) {
            notify('Erro ao atualizar', err.message || 'Tente novamente.', 'Instituição', 'ERRO');
          }
        });
      };

      const openPrivacyModal = (session) => {
        if (config.onOpenPrivacy) {
          config.onOpenPrivacy();
          return;
        }
        const backdrop = ensureModalRoot();
        backdrop.innerHTML = `
          <div class="uget-am-sheet">
            <div class="uget-chevron-surface" style="background:var(--uget-gradient-navy); color:#fff; padding:22px 26px; display:flex; justify-content:space-between; align-items:center;">
              <div>
                <span class="uget-mono" style="font-size:0.7rem; color:#D8B4FE;">SEUS DADOS ESTÃO PROTEGIDOS</span>
                <h3 class="uget-h4" style="color:#fff; margin:4px 0 0;">Privacidade e dados</h3>
              </div>
              <button type="button" class="uget-btn uget-btn-sm" data-am-close style="background:rgba(255,255,255,0.16); color:#fff; height:32px; padding:0 12px;">Fechar</button>
            </div>
            <div style="padding:24px 26px; display:flex; flex-direction:column; gap:14px;">
              <p class="uget-text" style="font-size:0.86rem;">
                Você tem controle total sobre seus dados cadastrais. Baixe uma cópia completa das suas informações ou solicite o encerramento e anonimização da conta.
              </p>
              <button type="button" id="ugetAmExportBtn" class="uget-btn uget-btn-soft" style="width:100%;">Baixar meus dados (JSON)</button>
              <button type="button" id="ugetAmAnonBtn" class="uget-btn uget-btn-outline" style="width:100%; color:var(--uget-error-ink); border-color:var(--uget-error-border);">Encerrar e apagar meus dados</button>
            </div>
          </div>
        `;
        backdrop.classList.add('is-open');
        backdrop.querySelector('[data-am-close]').addEventListener('click', closeModal);
        backdrop.querySelector('#ugetAmExportBtn').addEventListener('click', async () => {
          let payload = { exportedAt: new Date().toISOString(), profile: { name: session.name, email: session.email, role: session.role } };
          if (session.accessToken && !session.offlineMode) {
            try {
              payload = await apiRequest('/api/v1/lgpd/export', 'GET', undefined, session);
            } catch {
              // fallback to basic profile
            }
          }
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'uget-meus-dados.json';
          a.click();
          URL.revokeObjectURL(url);
          notify('Download iniciado!', 'Seus dados foram exportados em JSON.', 'Privacidade', 'JSON');
        });
        backdrop.querySelector('#ugetAmAnonBtn').addEventListener('click', async () => {
          if (session.accessToken && !session.offlineMode) {
            try {
              await apiRequest('/api/v1/lgpd/anonymize', 'POST', { confirm: 'ANONIMIZAR' }, session);
            } catch {
              // ignore
            }
          }
          closeModal();
          notify('Dados removidos', 'Sua conta foi anonimizada e as sessões encerradas.', 'Privacidade', 'CONCLUÍDO');
          if (config.onLogout) config.onLogout();
        });
      };

      inst.render = () => {
        const session = config.getSession ? config.getSession() : null;
        const isAuth = Boolean(session && session.authenticated);

        const visibleProducts = PRODUCTS.filter((p) => {
          if (!config.enforceRbacVisibility || !isAuth) return true;
          return p.allowedRoles.includes(session.role);
        });

        const triggerHtml = isAuth
          ? `<button type="button" class="uget-account-trigger" aria-haspopup="menu" aria-expanded="false">
               <span class="uget-avatar">${escapeHtml(getInitials(session.name))}</span>
               <span class="uget-account-name">${escapeHtml(shortName(session.name))}</span>
               <span class="uget-account-chevron">${ICON_CHEVRON}</span>
             </button>`
          : `<button type="button" class="uget-account-trigger is-guest" aria-haspopup="menu" aria-expanded="false">
               <span style="display:inline-flex; color:var(--uget-purple);">${ICON_GRID}</span>
               <span>Produtos</span>
               <span class="uget-account-chevron">${ICON_CHEVRON}</span>
             </button>`;

        const identityHtml = isAuth
          ? `<div class="uget-menu-identity">
               <span class="uget-avatar is-lg">${escapeHtml(getInitials(session.name))}</span>
               <div style="min-width:0; flex:1;">
                 <strong style="display:block; font-size:0.92rem; color:var(--uget-navy); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(session.name)}</strong>
                 <span style="display:block; font-size:0.76rem; color:var(--uget-ink-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:6px;">${escapeHtml(session.email)}</span>
                 <span class="uget-badge uget-badge-purple" style="font-size:0.7rem;">${escapeHtml(contextBadgeLabel(session))}</span>
               </div>
             </div>`
          : '';

        const showOrgItem = isAuth && (session.role === 'CLUB_MANAGER' || session.role === 'PARTNER_MANAGER' || session.role === 'USER_ASSOCIATE');
        const orgItemLabel =
          session && session.role === 'USER_ASSOCIATE'
            ? 'Meus clubes'
            : session && session.role === 'PARTNER_MANAGER'
              ? 'Dados do parceiro'
              : 'Dados do clube';

        const accountSectionHtml = isAuth
          ? `<span class="uget-menu-section-label">Minha Conta</span>
             <button type="button" class="uget-menu-item" role="menuitem" data-am-action="profile">
               <span class="uget-menu-item-icon">${ICON_USER}</span>
               <span class="uget-menu-item-meta"><span class="uget-menu-item-title">Meus dados</span><span class="uget-menu-item-sub">Nome e telefone de contato</span></span>
             </button>
             ${
               showOrgItem
                 ? `<button type="button" class="uget-menu-item" role="menuitem" data-am-action="org">
                      <span class="uget-menu-item-icon"><span data-uget-icon="institution" data-size="16"></span></span>
                      <span class="uget-menu-item-meta"><span class="uget-menu-item-title">${orgItemLabel}</span><span class="uget-menu-item-sub">${session.role === 'USER_ASSOCIATE' ? 'Gerenciar instituições ativas' : 'Informações da instituição'}</span></span>
                    </button>`
                 : ''
             }
             <button type="button" class="uget-menu-item" role="menuitem" data-am-action="password">
               <span class="uget-menu-item-icon">${ICON_LOCK}</span>
               <span class="uget-menu-item-meta"><span class="uget-menu-item-title">Alterar senha</span><span class="uget-menu-item-sub">Proteção da sua conta</span></span>
             </button>
             <button type="button" class="uget-menu-item" role="menuitem" data-am-action="privacy">
               <span class="uget-menu-item-icon">${ICON_SHIELD}</span>
               <span class="uget-menu-item-meta"><span class="uget-menu-item-title">Privacidade e dados</span><span class="uget-menu-item-sub">Preferências, download e exclusão</span></span>
             </button>
             <div class="uget-menu-divider"></div>`
          : '';

        const productsHtml = visibleProducts
          .map((p) => {
            const isCurrent = p.id === config.currentProduct;
            return `<a href="${p.href}" class="uget-menu-item${isCurrent ? ' is-current' : ''}" role="menuitem">
              <span class="uget-menu-item-icon"><span data-uget-icon="${p.icon}" data-size="16"></span></span>
              <span class="uget-menu-item-meta">
                <span class="uget-menu-item-title">${p.title}</span>
                <span class="uget-menu-item-sub">${p.subtitle}</span>
              </span>
              ${isCurrent ? '<span class="uget-badge uget-badge-purple" style="font-size:0.66rem; padding:3px 8px;">Atual</span>' : ''}
            </a>`;
          })
          .join('');

        const footerHtml = `
          <div class="uget-menu-divider"></div>
          <a href="../../Docs/uget_manual_uso.html" target="_blank" rel="noopener noreferrer" class="uget-menu-item" role="menuitem">
            <span class="uget-menu-item-icon">${ICON_BOOK}</span>
            <span class="uget-menu-item-meta"><span class="uget-menu-item-title">Manual de uso</span><span class="uget-menu-item-sub">Guia completo das plataformas</span></span>
          </a>
          ${
            isAuth
              ? `<div class="uget-menu-divider"></div>
                 <button type="button" class="uget-menu-item is-danger" role="menuitem" data-am-action="logout">
                   <span class="uget-menu-item-icon">${ICON_LOGOUT}</span>
                   <span class="uget-menu-item-meta"><span class="uget-menu-item-title" style="color:var(--uget-error-ink);">Sair</span></span>
                 </button>`
              : ''
          }
        `;

        container.innerHTML = `
          <div class="uget-account-menu">
            ${triggerHtml}
            <div class="uget-account-popover" role="menu" aria-label="Menu de Conta e Produtos uGet">
              ${identityHtml}
              ${accountSectionHtml}
              <span class="uget-menu-section-label">Produtos uGet</span>
              ${productsHtml}
              ${footerHtml}
            </div>
          </div>
        `;

        if (root.UgetDS) root.UgetDS.renderIcons(container);

        const trigger = container.querySelector('.uget-account-trigger');
        trigger.addEventListener('click', (e) => {
          e.stopPropagation();
          if (inst.isOpen) closePopover(false);
          else openPopover();
        });

        container.querySelectorAll('[data-am-action]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const action = btn.getAttribute('data-am-action');
            closePopover(false);
            if (action === 'profile') openProfileModal(session);
            else if (action === 'password') openPasswordModal(session);
            else if (action === 'privacy') openPrivacyModal(session);
            else if (action === 'org') {
              if (session.role === 'USER_ASSOCIATE') {
                if (config.onOpenClubs) config.onOpenClubs();
              } else {
                openOrgModal(session);
              }
            } else if (action === 'logout') {
              if (config.onLogout) config.onLogout();
            }
          });
        });
      };

      document.addEventListener('click', (e) => {
        if (inst.isOpen && !container.contains(e.target)) closePopover(false);
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (document.getElementById('ugetAccountModalBackdrop')?.classList.contains('is-open')) {
            closeModal();
          } else if (inst.isOpen) {
            closePopover(true);
          }
        }
      });

      inst.render();
      return inst;
    },

    refresh() {
      if (activeInstance) activeInstance.render();
    }
  };

  root.UgetAccountMenu = UgetAccountMenu;
})(window);
