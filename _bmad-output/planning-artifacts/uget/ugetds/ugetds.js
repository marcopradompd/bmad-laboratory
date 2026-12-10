/**
 * ============================================================================
 * ugetds — uGet Design System v1.0 (Runtime, Iconografia Autoral & Motion)
 * ============================================================================
 */
(function (root) {
  'use strict';

  /* 30 Ícones Vetoriais Autorais do uGet (Traço geométrico 2px rounded) */
  const UGET_ICONS = {
    'pin-uget': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.2-6.5-10.5a6.5 6.5 0 1 1 13 0c0 5.3-6.5 10.5-6.5 10.5Z"/><path d="M12 10.5h3.2"/></svg>',
    'geo-radar': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M12 12l5.5-5.5"/></svg>',
    'bell-smart': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/><circle cx="18.5" cy="5.5" r="2.2" fill="#9B246D" stroke="none"/></svg>',
    'discount-tag': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z"/><circle cx="7.5" cy="7.5" r="1.2" fill="currentColor"/></svg>',
    'member-card': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/><path d="M6 15h4"/></svg>',
    'institution': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18L12 3 3 10Z"/><path d="M5 10v9M10 10v9M14 10v9M19 10v9M2 19h20"/></svg>',
    'store': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8h14v-8"/><path d="M10 20v-5h4v5"/></svg>',
    'qr-redeem': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM19 19h2M14 20h2M20 14v2"/></svg>',
    'wallet-save': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2"/><path d="M21 12h-5a2 2 0 0 0 0 4h5v-4Z"/></svg>',
    'compass': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16 8 14 14 8 16 10 10 16 8"/></svg>',
    'heart': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z"/></svg>',
    'verified': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 2.4h3.4v3.4L20.2 10l-2.4 2.4v3.4h-3.4L12 18.2l-2.4-2.4H6.2v-3.4L3.8 10l2.4-2.4V4.2h3.4L12 2Z"/><path d="M9 10l2 2 4-4"/></svg>',
    'search': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    'filter': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
    'arrow-right': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
    'chevron-brand': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" stroke-linejoin="miter"><path d="M9 5l7 7-7 7"/></svg>',
    'check': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    'check-circle': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>',
    'alert-triangle': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 2.6 17.3A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.7L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
    'x-circle': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/></svg>',
    'more-vertical': '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
    'chevron-down': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    'edit': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    'trash': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
    'user': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg>',
    'lock': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 1 1 8 0v4"/></svg>',
    'shield': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8.5 8 9.5 4.5-1 8-4.5 8-9.5V6l-8-3Z"/></svg>',
    'logout': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>',
    'grid-apps': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="6" height="6" rx="1.5"/><rect x="15" y="3" width="6" height="6" rx="1.5"/><rect x="3" y="15" width="6" height="6" rx="1.5"/><rect x="15" y="15" width="6" height="6" rx="1.5"/></svg>',
    'plus': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    'info': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
    'link': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>'
  };

  const UgetDS = {
    version: '1.0.0',
    icons: UGET_ICONS,

    init() {
      this.renderIcons();
      this.initScrollObserver();
      this.initFlashlight();
      this.initTiltCards();
      this.initDecks();
      this.initTabs();
      this.initAccordions();
      this.initCopyTokens();
    },

    /* Injeta SVGs autorais em qualquer elemento [data-uget-icon="nome"] */
    renderIcons(rootEl = document) {
      rootEl.querySelectorAll('[data-uget-icon]').forEach((el) => {
        const name = el.getAttribute('data-uget-icon');
        const size = el.getAttribute('data-size') || '20';
        const svg = UGET_ICONS[name];
        if (!svg) return;
        el.innerHTML = svg;
        const svgEl = el.querySelector('svg');
        if (svgEl) {
          svgEl.setAttribute('width', size);
          svgEl.setAttribute('height', size);
          svgEl.style.display = 'block';
        }
      });
    },

    /* IntersectionObserver para Blur-Up & Clip-Path Text */
    initScrollObserver() {
      const els = document.querySelectorAll('.uget-animate-on-scroll, .uget-text-mask');
      if (!els.length) return;
      if (!('IntersectionObserver' in window)) {
        els.forEach((el) => el.classList.add('is-visible'));
        return;
      }
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add('is-visible');
              io.unobserve(e.target);
            }
          });
        },
        { threshold: 0.14 }
      );
      els.forEach((el) => io.observe(el));
    },

    replayMotion(selector) {
      const container = document.querySelector(selector);
      if (!container) return;
      const items = container.querySelectorAll('.uget-animate-on-scroll, .uget-text-mask');
      items.forEach((el) => {
        el.classList.remove('is-visible');
        if (el.classList.contains('uget-animate-on-scroll')) {
          el.style.animation = 'none';
          void el.offsetWidth;
          el.style.animation = '';
        }
      });
      requestAnimationFrame(() => {
        setTimeout(() => items.forEach((el) => el.classList.add('is-visible')), 60);
      });
    },

    /* Gemini Flashlight Spotlight */
    initFlashlight() {
      document.querySelectorAll('.uget-flashlight').forEach((card) => {
        if (card.__ugetFlash) return;
        card.__ugetFlash = true;
        card.addEventListener('pointermove', (ev) => {
          const r = card.getBoundingClientRect();
          card.style.setProperty('--mouse-x', `${ev.clientX - r.left}px`);
          card.style.setProperty('--mouse-y', `${ev.clientY - r.top}px`);
        });
      });
    },

    /* Revolut-Style 3D Card Tilt */
    initTiltCards() {
      document.querySelectorAll('[data-uget-tilt]').forEach((card) => {
        if (card.__ugetTilt) return;
        card.__ugetTilt = true;
        card.addEventListener('pointermove', (ev) => {
          const r = card.getBoundingClientRect();
          const px = (ev.clientX - r.left) / r.width - 0.5;
          const py = (ev.clientY - r.top) / r.height - 0.5;
          const rx = (-py * 11).toFixed(2);
          const ry = (px * 13).toFixed(2);
          card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) scale(1.015)`;
        });
        card.addEventListener('pointerleave', () => {
          card.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
        });
      });
    },

    /* Gemini 3-Card Deck Switcher */
    initDecks() {
      document.querySelectorAll('[data-uget-deck]').forEach((deck) => {
        const cards = Array.from(deck.querySelectorAll('.uget-deck-card'));
        if (!cards.length) return;
        let idx = 0;
        const counter = deck.querySelector('[data-uget-deck-counter]');
        const sync = () => {
          cards.forEach((c, i) => {
            const pos = (i - idx + cards.length) % cards.length;
            c.setAttribute('data-pos', String(pos));
          });
          if (counter) counter.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
        };
        deck.querySelectorAll('[data-uget-deck-prev]').forEach((b) =>
          b.addEventListener('click', () => { idx = (idx - 1 + cards.length) % cards.length; sync(); })
        );
        deck.querySelectorAll('[data-uget-deck-next]').forEach((b) =>
          b.addEventListener('click', () => { idx = (idx + 1) % cards.length; sync(); })
        );
        sync();
      });
    },

    /* Revolut-Style Pill Tabs + Gemini Panel Reveal */
    initTabs(rootEl = document) {
      rootEl.querySelectorAll('[data-uget-tabs]').forEach((group) => {
        if (group.__ugetTabs) return;
        group.__ugetTabs = true;
        const tabs = Array.from(group.querySelectorAll(':scope > .uget-tab-list [data-tab-target], [data-tab-target]')).filter(
          (t) => t.closest('[data-uget-tabs]') === group
        );
        const panels = Array.from(group.querySelectorAll('[data-tab-panel]')).filter(
          (p) => p.closest('[data-uget-tabs]') === group
        );
        if (!tabs.length || !panels.length) return;

        const activate = (targetId) => {
          tabs.forEach((t) => {
            const active = t.getAttribute('data-tab-target') === targetId;
            t.classList.toggle('is-active', active);
            t.setAttribute('aria-selected', active ? 'true' : 'false');
            t.setAttribute('tabindex', active ? '0' : '-1');
          });
          panels.forEach((p) => {
            const active = p.getAttribute('data-tab-panel') === targetId;
            p.classList.toggle('is-active', active);
            p.hidden = !active;
          });
          this.renderIcons(group);
          this.initFlashlight();
          this.initTiltCards();
        };

        tabs.forEach((tab, index) => {
          tab.addEventListener('click', () => activate(tab.getAttribute('data-tab-target')));
          tab.addEventListener('keydown', (ev) => {
            if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
              ev.preventDefault();
              const nextIdx = (index + (ev.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
              tabs[nextIdx].focus();
              activate(tabs[nextIdx].getAttribute('data-tab-target'));
            }
          });
        });
      });
    },

    /* Accordion Oficial ugetds ([data-uget-accordion]) */
    initAccordions(rootEl = document) {
      rootEl.querySelectorAll('[data-uget-accordion]').forEach((acc) => {
        if (acc.__ugetAccordion) return;
        acc.__ugetAccordion = true;
        const trigger = acc.querySelector('.uget-accordion-trigger');
        if (!trigger) return;
        trigger.addEventListener('click', () => {
          const open = !acc.classList.contains('is-open');
          acc.classList.toggle('is-open', open);
          trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
      });
    },

    /* Toast Semântico (success | warning | error | geo) */
    toast({ variant = 'success', title, message = '', badge = '' }) {
      const defaults = {
        success: { badge: 'Sucesso', discount: 'OK' },
        warning: { badge: 'Atenção', discount: 'AVISO' },
        error: { badge: 'Erro', discount: 'FALHA' },
        geo: { badge: 'Por perto', discount: 'UGET' }
      };
      const d = defaults[variant] || defaults.geo;
      return this.geoNotify({
        title,
        message,
        badge: badge || d.badge,
        discount: d.discount,
        variant
      });
    },

    /* Smart Geo & Semantic Toast Stack (success | warning | error | geo) */
    geoNotify({ title, message = '', badge = '120m de você', discount = '20% OFF', variant = 'geo' }) {
      let stack = document.getElementById('ugetToastStack');
      if (!stack) {
        stack = document.createElement('div');
        stack.id = 'ugetToastStack';
        stack.className = 'uget-toast-stack';
        document.body.appendChild(stack);
      }

      const variantConfig = {
        success: { cls: 'is-success', icon: UGET_ICONS['check-circle'], pillBg: 'rgba(255,255,255,0.2)', badgeColor: '#A7F3D0' },
        warning: { cls: 'is-warning', icon: UGET_ICONS['alert-triangle'], pillBg: 'rgba(255,255,255,0.2)', badgeColor: '#FDE68A' },
        error: { cls: 'is-error', icon: UGET_ICONS['x-circle'], pillBg: 'rgba(255,255,255,0.2)', badgeColor: '#FECACA' },
        geo: { cls: '', icon: UGET_ICONS['pin-uget'], pillBg: '#9B246D', badgeColor: '#D8B4FE' }
      };
      const cfg = variantConfig[variant] || variantConfig.geo;

      const toast = document.createElement('div');
      toast.className = `uget-geo-toast${cfg.cls ? ' ' + cfg.cls : ''}`;
      toast.setAttribute('role', variant === 'error' ? 'alert' : 'status');
      toast.innerHTML = `
        <div class="uget-toast-icon-box">
          ${cfg.icon}
        </div>
        <div style="flex:1; min-width:0;">
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:3px; flex-wrap:wrap;">
            <span style="font-size:0.72rem; font-family:var(--uget-font-mono); color:${cfg.badgeColor}; font-weight:600;">${badge}</span>
            ${discount ? `<span style="font-size:0.68rem; padding:2px 8px; border-radius:999px; background:${cfg.pillBg}; color:#fff; font-weight:700;">${discount}</span>` : ''}
          </div>
          <div style="font-family:var(--uget-font-display); font-weight:700; font-size:0.9rem; margin-bottom:2px;">${title}</div>
          ${message ? `<div style="font-size:0.78rem; color:rgba(255,255,255,0.88); line-height:1.45;">${message}</div>` : ''}
        </div>
      `;
      const svg = toast.querySelector('svg');
      if (svg) { svg.setAttribute('width', '20'); svg.setAttribute('height', '20'); }
      stack.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        toast.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
        setTimeout(() => toast.remove(), 270);
      }, 4200);
    },

    /* Menu Dropdown Flutuante de Ações (3 pontinhos — padrão oficial ugetds) */
    _actionMenuEl: null,
    _actionMenuTrigger: null,
    _actionMenuBound: false,

    closeActionMenu() {
      if (this._actionMenuTrigger) {
        this._actionMenuTrigger.setAttribute('aria-expanded', 'false');
        this._actionMenuTrigger = null;
      }
      if (this._actionMenuEl) {
        this._actionMenuEl.classList.remove('is-open');
        this._actionMenuEl.setAttribute('aria-hidden', 'true');
        this._actionMenuEl.innerHTML = '';
      }
    },

    openActionMenu(triggerBtn, items = []) {
      if (!triggerBtn) return;
      const wasSame =
        this._actionMenuTrigger === triggerBtn &&
        this._actionMenuEl &&
        this._actionMenuEl.classList.contains('is-open');
      this.closeActionMenu();
      if (wasSame) return;

      if (!this._actionMenuEl) {
        const menu = document.createElement('div');
        menu.id = 'ugetActionMenu';
        menu.className = 'uget-action-menu';
        menu.setAttribute('role', 'menu');
        menu.setAttribute('aria-hidden', 'true');
        document.body.appendChild(menu);
        this._actionMenuEl = menu;
      }

      if (!this._actionMenuBound) {
        this._actionMenuBound = true;
        document.addEventListener('click', (e) => {
          if (
            this._actionMenuEl &&
            this._actionMenuEl.classList.contains('is-open') &&
            !this._actionMenuEl.contains(e.target) &&
            (!this._actionMenuTrigger || !this._actionMenuTrigger.contains(e.target))
          ) {
            this.closeActionMenu();
          }
        });
        window.addEventListener('scroll', () => this.closeActionMenu(), true);
        window.addEventListener('resize', () => this.closeActionMenu());
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && this._actionMenuEl && this._actionMenuEl.classList.contains('is-open')) {
            this.closeActionMenu();
          }
        });
      }

      this._actionMenuTrigger = triggerBtn;
      triggerBtn.setAttribute('aria-expanded', 'true');
      this._actionMenuEl.innerHTML = '';

      items.forEach((item) => {
        if (item.dividerBefore) {
          const divider = document.createElement('div');
          divider.className = 'uget-menu-divider';
          this._actionMenuEl.appendChild(divider);
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('role', 'menuitem');
        btn.className = `uget-menu-item${item.danger ? ' is-danger' : ''}`;

        const titleSpan = document.createElement('span');
        titleSpan.className = 'uget-menu-item-title';
        titleSpan.textContent = item.label || '';
        btn.appendChild(titleSpan);

        btn.addEventListener('click', () => {
          this.closeActionMenu();
          if (typeof item.onClick === 'function') item.onClick();
        });
        this._actionMenuEl.appendChild(btn);
      });

      this._actionMenuEl.classList.add('is-open');
      this._actionMenuEl.setAttribute('aria-hidden', 'false');

      const rect = triggerBtn.getBoundingClientRect();
      const menuW = this._actionMenuEl.offsetWidth || 180;
      const menuH = this._actionMenuEl.offsetHeight || 140;
      let left = rect.right - menuW;
      if (left < 12) left = 12;
      let top = rect.bottom + 6;
      if (top + menuH > window.innerHeight - 12) {
        top = Math.max(12, rect.top - menuH - 6);
      }
      this._actionMenuEl.style.left = `${Math.round(left)}px`;
      this._actionMenuEl.style.top = `${Math.round(top)}px`;
    },

    /* Componente Reutilizável: Adicionar via link (Accordion ou Inline com Chips) */
    createLinkImporter(containerEl, options = {}) {
      if (!containerEl) return null;
      const mode = options.mode === 'inline' ? 'inline' : 'accordion';
      const idPrefix = options.idPrefix || `ugetLinkImp_${Math.random().toString(36).slice(2, 7)}`;
      const onChange = typeof options.onChange === 'function' ? options.onChange : null;

      const HEADER_TOOLTIP =
        'Adicione convênios e promoções automaticamente inserindo apenas o link da página de promoções de onde você deseja extraí-los. OBS: você só pode adicionar os convênios referentes ao seu clube ou associação.';
      const ALIAS_TOOLTIP = 'Dê um apelido para o seu link. Ex.: Nossos parceiros';

      let links = [];

      const escapeAttr = (s) =>
        String(s == null ? '' : s)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');

      const buildInfoTip = (text, label) => `
        <span class="uget-info-tip">
          <span role="button" tabindex="0" class="uget-info-tip-btn" aria-label="${escapeAttr(label)}" data-uget-tip-stop>
            <span data-uget-icon="info" data-size="13"></span>
          </span>
          <span class="uget-info-tip-bubble" role="tooltip">${escapeAttr(text)}</span>
        </span>
      `;

      const innerBodyHtml = `
        <div class="uget-link-importer-grid">
          <div class="uget-field">
            <label for="${idPrefix}_url" class="uget-label">Link da página (URL)</label>
            <input id="${idPrefix}_url" class="uget-input" type="url" placeholder="https://clube.com.br/convenios" />
          </div>
          <div class="uget-field">
            <label for="${idPrefix}_alias" class="uget-label" style="display:inline-flex; align-items:center; gap:6px;">
              <span>Apelido do link</span>
              ${buildInfoTip(ALIAS_TOOLTIP, 'Ajuda sobre apelido do link')}
            </label>
            <input id="${idPrefix}_alias" class="uget-input" type="text" placeholder="Ex.: Nossos parceiros" maxlength="60" />
          </div>
          <button id="${idPrefix}_addBtn" type="button" class="uget-btn uget-btn-navy uget-btn-sm" style="height:44px; padding:0 18px;">
            <span data-uget-icon="plus" data-size="15"></span>
            <span>Adicionar</span>
          </button>
        </div>
        <div id="${idPrefix}_chips" class="uget-chip-list" aria-live="polite"></div>
        <p id="${idPrefix}_empty" style="margin:10px 0 0; font-size:0.76rem; color:var(--uget-ink-muted);">Nenhum link adicionado ainda.</p>
      `;

      if (mode === 'accordion') {
        containerEl.innerHTML = `
          <div id="${idPrefix}_acc" class="uget-accordion is-tip-safe">
            <button id="${idPrefix}_trigger" type="button" class="uget-accordion-trigger" aria-expanded="false">
              <span style="display:inline-flex; align-items:center; gap:8px;">
                <span data-uget-icon="link" data-size="16"></span>
                <span>Adicionar via link</span>
                ${buildInfoTip(HEADER_TOOLTIP, 'Informações sobre adicionar via link')}
              </span>
              <span class="uget-accordion-chevron" data-uget-icon="chevron-down" data-size="16"></span>
            </button>
            <div class="uget-accordion-panel">
              ${innerBodyHtml}
            </div>
          </div>
        `;
      } else {
        containerEl.innerHTML = `
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:14px;">
            <span data-uget-icon="link" data-size="16" style="color:var(--uget-purple);"></span>
            <strong style="font-size:0.9rem; color:var(--uget-navy);">Adicionar via link</strong>
            ${buildInfoTip(HEADER_TOOLTIP, 'Informações sobre adicionar via link')}
          </div>
          ${innerBodyHtml}
        `;
      }

      this.renderIcons(containerEl);

      // Evita que clicar no ícone de info dispare o toggle do accordion
      containerEl.querySelectorAll('[data-uget-tip-stop]').forEach((tipBtn) => {
        tipBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
        });
      });

      const accEl = containerEl.querySelector(`#${idPrefix}_acc`);
      const triggerEl = containerEl.querySelector(`#${idPrefix}_trigger`);
      const urlInput = containerEl.querySelector(`#${idPrefix}_url`);
      const aliasInput = containerEl.querySelector(`#${idPrefix}_alias`);
      const addBtn = containerEl.querySelector(`#${idPrefix}_addBtn`);
      const chipsWrap = containerEl.querySelector(`#${idPrefix}_chips`);
      const emptyEl = containerEl.querySelector(`#${idPrefix}_empty`);

      function setOpen(open) {
        if (!accEl || !triggerEl) return;
        accEl.classList.toggle('is-open', Boolean(open));
        triggerEl.setAttribute('aria-expanded', open ? 'true' : 'false');
      }

      if (triggerEl && accEl) {
        triggerEl.addEventListener('click', () => {
          setOpen(!accEl.classList.contains('is-open'));
        });
      }

      function normalizeUrl(raw) {
        const trimmed = String(raw || '').trim();
        if (!/^https?:\/\//i.test(trimmed)) return null;
        try {
          const parsed = new URL(trimmed);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
          return parsed.href;
        } catch {
          return null;
        }
      }

      function renderChips() {
        chipsWrap.innerHTML = '';
        emptyEl.style.display = links.length ? 'none' : 'block';
        links.forEach((item, idx) => {
          const chip = document.createElement('span');
          chip.className = 'uget-link-chip';
          chip.setAttribute('title', item.url);

          const iconSpan = document.createElement('span');
          iconSpan.setAttribute('data-uget-icon', 'link');
          iconSpan.setAttribute('data-size', '13');
          chip.appendChild(iconSpan);

          const labelSpan = document.createElement('span');
          labelSpan.className = 'uget-link-chip-label';
          labelSpan.textContent = item.alias || item.url;
          chip.appendChild(labelSpan);

          const rmBtn = document.createElement('button');
          rmBtn.type = 'button';
          rmBtn.className = 'uget-link-chip-remove';
          rmBtn.setAttribute('aria-label', `Remover link ${item.alias || item.url}`);
          rmBtn.textContent = '×';
          rmBtn.addEventListener('click', () => {
            links.splice(idx, 1);
            renderChips();
            if (onChange) onChange(getLinks());
          });
          chip.appendChild(rmBtn);
          chipsWrap.appendChild(chip);
        });
        UgetDS.renderIcons(chipsWrap);
      }

      function handleAdd() {
        const normalized = normalizeUrl(urlInput.value);
        if (!normalized) {
          UgetDS.toast({
            variant: 'warning',
            title: 'Link inválido',
            message: 'Informe uma URL válida começando com http:// ou https://.'
          });
          urlInput.focus();
          return;
        }
        const alias = aliasInput.value.trim();
        if (alias.length < 2) {
          UgetDS.toast({
            variant: 'warning',
            title: 'Informe o apelido do link',
            message: 'Dê um apelido curto para identificar este link (ex.: Nossos parceiros).'
          });
          aliasInput.focus();
          return;
        }
        const dup = links.some((l) => l.url.toLowerCase() === normalized.toLowerCase());
        if (dup) {
          UgetDS.toast({
            variant: 'warning',
            title: 'Link já adicionado',
            message: 'Este endereço já está na sua lista.'
          });
          return;
        }

        links.push({
          id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: normalized,
          alias
        });
        urlInput.value = '';
        aliasInput.value = '';
        renderChips();
        if (onChange) onChange(getLinks());
      }

      addBtn.addEventListener('click', handleAdd);
      [urlInput, aliasInput].forEach((inp) => {
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleAdd();
          }
        });
      });

      function getLinks() {
        // Se o usuário digitou um link e clicou direto em Salvar sem clicar em "Adicionar", absorve automaticamente
        const pendingRawUrl = urlInput.value.trim();
        if (pendingRawUrl) {
          const normalized = normalizeUrl(pendingRawUrl);
          if (normalized) {
            const dup = links.some((l) => l.url.toLowerCase() === normalized.toLowerCase());
            if (!dup) {
              let fallbackAlias = 'Parceiros';
              try {
                fallbackAlias = new URL(normalized).hostname.replace(/^www\./, '');
              } catch {
                // ignore
              }
              const alias = aliasInput.value.trim() || fallbackAlias;
              links.push({
                id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                url: normalized,
                alias
              });
              urlInput.value = '';
              aliasInput.value = '';
              renderChips();
            }
          }
        }
        return links.map((l) => ({ ...l }));
      }

      function setLinks(nextLinks) {
        links = Array.isArray(nextLinks)
          ? nextLinks
              .filter((l) => l && l.url)
              .map((l) => ({
                id: l.id || `lnk-${Math.random().toString(36).slice(2, 8)}`,
                url: String(l.url),
                alias: String(l.alias || l.url)
              }))
          : [];
        renderChips();
      }

      function reset() {
        links = [];
        urlInput.value = '';
        aliasInput.value = '';
        setOpen(false);
        renderChips();
      }

      renderChips();
      return { getLinks, setLinks, reset, setOpen };
    },

    /* Extrator compartilhado para modo demonstração offline (inclui portais conhecidos como parceirosdeaco.com.br) */
    extractDemoPartnersForLink(rawUrl, alias, clubName) {
      let hostname = 'parceiro.com.br';
      try {
        hostname = new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '');
      } catch {
        // ignore
      }
      const safeAlias = String(alias || hostname).trim();
      const safeClub = String(clubName || 'Clube').trim();

      if (hostname === 'parceirosdeaco.com.br' || hostname.endsWith('.parceirosdeaco.com.br')) {
        const parceirosDeAco = [
          { partnerName: 'Cine Imperial', title: 'Ingressos e Sessões Especiais de Cinema', discountLabel: 'DESCONTO', rules: 'Parceiro oficial da página Parceiros de Aço. Apresente seu uGet Pass no atendimento.' },
          { partnerName: 'Hotel e Creche Aumigos', title: 'Hospedagem e Creche Pet com Benefício', discountLabel: '15% OFF', rules: 'Condição especial para associados ativos na rede Parceiros de Aço.' },
          { partnerName: 'Embaixador Móveis', title: 'Móveis e Decoração para sua Casa', discountLabel: '15% OFF', rules: 'Desconto exclusivo para sócios mediante apresentação do uGet Pass.' },
          { partnerName: "Kaiaulu va'a", title: 'Canoa Havaiana e Experiências Náuticas', discountLabel: '15% OFF', rules: 'Condição exclusiva para sócios em aulas e passeios.' },
          { partnerName: 'Colégio Evolua', title: 'Desconto em Mensalidades Escolares', discountLabel: '15% OFF', rules: 'Válido para associados e dependentes diretos.' },
          { partnerName: 'Colégio Perfil', title: 'Condição Especial em Educação Básica', discountLabel: '15% OFF', rules: 'Benefício educacional exclusivo para associados ativos.' },
          { partnerName: 'Villa Criar', title: 'Atividades Educativas e Espaço Infantil', discountLabel: '15% OFF', rules: 'Desconto para famílias associadas mediante uGet Pass.' },
          { partnerName: 'Wizard', title: 'Cursos de Idiomas com Desconto Especial', discountLabel: '20% OFF', rules: 'Desconto exclusivo em matrículas e mensalidades de idiomas.' },
          { partnerName: 'Bahia Evolua', title: 'Capacitação e Desenvolvimento Profissional', discountLabel: '15% OFF', rules: 'Condição diferenciada em cursos e treinamentos.' },
          { partnerName: 'Netshoes', title: 'Artigos Esportivos, Tênis e Moda Fitness', discountLabel: '15% OFF', rules: 'Válido em produtos selecionados na loja parceira Parceiros de Aço.' },
          { partnerName: 'Centauro', title: 'Desconto em Calçados, Roupas e Acessórios Esportivos', discountLabel: '12% OFF', rules: 'Condição exclusiva para sócios no catálogo selecionado.' },
          { partnerName: 'Movida Aluguel de Carros', title: 'Locação de Veículos com Tarifa Especial', discountLabel: '10% OFF', rules: 'Desconto sobre diárias de locação em todo o Brasil.' },
          { partnerName: 'Localiza', title: 'Aluguel de Carros com Desconto Exclusivo', discountLabel: '10% OFF', rules: 'Válido para reservas antecipadas mediante identificação do clube.' },
          { partnerName: 'Cinemark', title: 'Ingressos e Combos de Cinema', discountLabel: '30% OFF', rules: 'Desconto em ingressos selecionados e combos na rede Cinemark.' },
          { partnerName: 'Drogasil', title: 'Medicamentos Genéricos, Tarjados e Perfumaria', discountLabel: '25% OFF', rules: 'Até 25% OFF em genéricos nas lojas físicas e app.' },
          { partnerName: 'Droga Raia', title: 'Desconto em Farmácia e Dermocosméticos', discountLabel: '25% OFF', rules: 'Válido para associados ativos apresentando CPF/uGet Pass no caixa.' },
          { partnerName: 'Magalu', title: 'Eletrodomésticos, Eletrônicos e Casa', discountLabel: '10% OFF', rules: 'Desconto especial em itens vendidos e entregues pelo parceiro.' },
          { partnerName: 'O Boticário', title: 'Perfumaria, Maquiagem e Cuidados Pessoais', discountLabel: '15% OFF', rules: 'Desconto exclusivo em linhas selecionadas no hotsite conveniado.' },
          { partnerName: 'Petz', title: 'Rações, Acessórios e Banho & Tosa', discountLabel: '10% OFF', rules: 'Desconto válido em compras online e lojas participantes.' },
          { partnerName: 'Decolar', title: 'Passagens, Hotéis e Pacotes de Viagem', discountLabel: '8% OFF', rules: 'Desconto em hospedagens e pacotes selecionados.' }
        ];
        return parceirosDeAco.map((item) => ({
          ...item,
          rules: `${item.rules} (Origem: ${safeAlias} · ${safeClub})`
        }));
      }

      const brandLabel = hostname.split('.')[0] || 'Parceiro';
      const capBrand = brandLabel.charAt(0).toUpperCase() + brandLabel.slice(1);
      return [
        {
          partnerName: `${capBrand} · ${safeAlias}`,
          title: `Convênio ${safeAlias} — Condição Especial ${safeClub}`,
          discountLabel: '15% OFF',
          rules: `Benefício extraído via link "${safeAlias}" (${hostname}). Apresente seu uGet Pass no atendimento.`
        },
        {
          partnerName: `Rede Conveniada ${safeAlias}`,
          title: `Vantagem Exclusiva ${safeAlias}`,
          discountLabel: '20% OFF',
          rules: `Desconto exclusivo para associados ${safeClub} extraído de "${safeAlias}".`
        }
      ];
    },

    initCopyTokens() {
      document.querySelectorAll('[data-uget-copy]').forEach((el) => {
        el.style.cursor = 'pointer';
        el.addEventListener('click', () => {
          const val = el.getAttribute('data-uget-copy');
          if (!val) return;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(val).catch(() => {});
          }
          UgetDS.geoNotify({
            title: 'Token copiado!',
            message: `${val} pronto para colar no seu CSS ou Figma.`,
            badge: 'ugetds v1.0',
            discount: 'COPIADO'
          });
        });
      });
    }
  };

  root.UgetDS = UgetDS;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => UgetDS.init());
  } else {
    UgetDS.init();
  }
})(window);
