/**
 * ============================================================================
 * xpsystem v1.0 — Xpress Mobility Design System Runtime
 * 28 ícones autorais de mobilidade, toasts semânticos, física 3D, flashlight,
 * tabs, accordions, alternância Obsidian Dark / Swiss Light e copy tokens.
 * ============================================================================
 */
(function (root) {
  'use strict';

  const XP_ICONS = {
    'car': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14M6 17a2 2 0 1 1-4 0M22 17a2 2 0 1 1-4 0"/><path d="M3 14l2-5.5A2 2 0 0 1 6.9 7h10.2A2 2 0 0 1 19 8.5L21 14v3h-2M3 14v3h2M3 14h18"/></svg>',
    'car-sport': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 15l2.5-4.5C5.3 9.2 6.6 8.5 8 8.5h5.8c1.5 0 2.9.8 3.8 2l2.2 2.5H22v2h-2.5"/><path d="M2 15h3M9 15h6"/><circle cx="7" cy="15.5" r="2"/><circle cx="17.5" cy="15.5" r="2"/></svg>',
    'moto': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="16.5" r="3"/><circle cx="18.5" cy="16.5" r="3"/><path d="M5.5 16.5h6l3-6h3.5M10 10.5l2 6M14 7.5h3"/></svg>',
    'route': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>',
    'pin-origin': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
    'pin-dest': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.3-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.7 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2.2" fill="currentColor"/></svg>',
    'gps': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    'clock': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
    'bolt': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 10-12h-7l0-8Z"/></svg>',
    'shield-check': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8.5 8 9.5 4.5-1 8-4.5 8-9.5V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg>',
    'star': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 14.9 8.9 21.4 9.8 16.7 14.4 17.8 20.8 12 17.8 6.2 20.8 7.3 14.4 2.6 9.8 9.1 8.9 12 3"/></svg>',
    'wallet': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2"/><path d="M21 12h-5a2 2 0 0 0 0 4h5v-4Z"/></svg>',
    'card': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/></svg>',
    'phone': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 5.2 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L9.1 11a16 16 0 0 0 3.9 3.9l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z"/></svg>',
    'chat': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L3 21l1.5-5.6A8.5 8.5 0 1 1 21 12Z"/></svg>',
    'share': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.3 13.3 7.4 4.4M15.7 6.3 8.3 10.7"/></svg>',
    'swap': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 16V4m0 0-3 3m3-3 3 3M17 8v12m0 0 3-3m-3 3-3-3"/></svg>',
    'search': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    'plus': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    'check': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    'check-circle': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>',
    'alert-triangle': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 2.6 17.3A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.7L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/></svg>',
    'x-circle': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/></svg>',
    'info': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>',
    'chevron-right': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
    'chevron-down': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    'sun': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    'moon': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>'
  };

  const XpSystem = {
    version: '1.0.0',
    icons: XP_ICONS,

    init() {
      this.renderIcons();
      this.initScrollReveal();
      this.initFlashlight();
      this.initTiltCards();
      this.initTabs();
      this.initAccordions();
      this.initDecks();
      this.initCopyTokens();
    },

    renderIcons(rootEl = document) {
      rootEl.querySelectorAll('[data-xp-icon]').forEach((el) => {
        const name = el.getAttribute('data-xp-icon');
        const size = el.getAttribute('data-size') || '20';
        const svg = XP_ICONS[name];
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

    toggleTheme() {
      const html = document.documentElement;
      const next = html.getAttribute('data-xp-theme') === 'dark' ? 'light' : 'dark';
      if (next === 'dark') {
        html.setAttribute('data-xp-theme', 'dark');
      } else {
        html.removeAttribute('data-xp-theme');
      }
      this.toast({
        variant: 'ride',
        title: next === 'light' ? 'Modo Claro (Padrão) ativado' : 'Modo Escuro (Obsidian) ativado',
        message: next === 'light' ? 'Superfícies brancas e cinzas limpos com Volt Orange.' : 'Contraste noturno opcional para condução.',
        meta: next.toUpperCase()
      });
      return next;
    },

    initScrollReveal() {
      const els = document.querySelectorAll('.xp-reveal, .xp-text-mask');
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
        { threshold: 0.12 }
      );
      els.forEach((el) => io.observe(el));
    },

    replayMotion(selector) {
      const container = document.querySelector(selector);
      if (!container) return;
      const targets = container.querySelectorAll('.xp-reveal, .xp-text-mask');
      targets.forEach((el) => {
        el.classList.remove('is-visible');
        el.style.animation = 'none';
      });
      void container.offsetWidth;
      targets.forEach((el) => {
        el.style.animation = '';
        el.classList.add('is-visible');
      });
    },

    initFlashlight() {
      document.querySelectorAll('.xp-flashlight').forEach((card) => {
        if (card.dataset.xpFlashBound) return;
        card.dataset.xpFlashBound = '1';
        card.addEventListener('mousemove', (e) => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
          card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
        });
      });
    },

    initTiltCards() {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) return;
      document.querySelectorAll('[data-xp-tilt]').forEach((card) => {
        if (card.dataset.xpTiltBound) return;
        card.dataset.xpTiltBound = '1';
        card.addEventListener('mousemove', (e) => {
          const rect = card.getBoundingClientRect();
          const x = (e.clientX - rect.left) / rect.width - 0.5;
          const y = (e.clientY - rect.top) / rect.height - 0.5;
          card.style.transform = `perspective(900px) rotateX(${(-y * 9).toFixed(2)}deg) rotateY(${(x * 11).toFixed(2)}deg) translateY(-2px)`;
        });
        card.addEventListener('mouseleave', () => {
          card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
        });
      });
    },

    initTabs() {
      document.querySelectorAll('[data-xp-tabs]').forEach((rootEl) => {
        const tabs = Array.from(rootEl.querySelectorAll('[role="tab"]'));
        const panels = Array.from(rootEl.querySelectorAll('[role="tabpanel"]'));
        const activate = (tab) => {
          const target = tab.getAttribute('data-tab-target');
          tabs.forEach((t) => {
            const on = t === tab;
            t.classList.toggle('is-active', on);
            t.setAttribute('aria-selected', on ? 'true' : 'false');
          });
          panels.forEach((p) => {
            p.classList.toggle('is-active', p.getAttribute('data-tab-panel') === target);
          });
        };
        tabs.forEach((t) => t.addEventListener('click', () => activate(t)));
      });
    },

    initAccordions() {
      document.querySelectorAll('[data-xp-accordion]').forEach((acc) => {
        const trigger = acc.querySelector('.xp-accordion-trigger');
        if (!trigger || trigger.dataset.xpAccBound) return;
        trigger.dataset.xpAccBound = '1';
        trigger.addEventListener('click', () => {
          const next = !acc.classList.contains('is-open');
          acc.classList.toggle('is-open', next);
          trigger.setAttribute('aria-expanded', next ? 'true' : 'false');
        });
      });
    },

    initDecks() {
      document.querySelectorAll('[data-xp-deck]').forEach((deck) => {
        const cards = Array.from(deck.querySelectorAll('.xp-deck-card'));
        const counter = deck.querySelector('[data-xp-deck-counter]');
        if (!cards.length) return;
        let idx = 0;
        const render = () => {
          cards.forEach((c, i) => c.setAttribute('data-pos', String((i - idx + cards.length) % cards.length)));
          if (counter) counter.textContent = `0${idx + 1} / 0${cards.length}`;
        };
        const nextBtn = deck.querySelector('[data-xp-deck-next]');
        const prevBtn = deck.querySelector('[data-xp-deck-prev]');
        if (nextBtn) nextBtn.addEventListener('click', () => { idx = (idx + 1) % cards.length; render(); });
        if (prevBtn) prevBtn.addEventListener('click', () => { idx = (idx - 1 + cards.length) % cards.length; render(); });
        render();
      });
    },

    toast({ variant = 'ride', title = 'Xpress', message = '', meta = '' } = {}) {
      let stack = document.getElementById('xpToastStack');
      if (!stack) {
        stack = document.createElement('div');
        stack.id = 'xpToastStack';
        stack.className = 'xp-toast-stack';
        document.body.appendChild(stack);
      }

      const cfg = {
        ride:    { cls: 'is-ride', icon: XP_ICONS['car-sport'], metaLabel: meta || 'AO VIVO' },
        success: { cls: 'is-success', icon: XP_ICONS['check-circle'], metaLabel: meta || 'SUCESSO' },
        warning: { cls: 'is-warning', icon: XP_ICONS['alert-triangle'], metaLabel: meta || 'ATENÇÃO' },
        error:   { cls: 'is-error', icon: XP_ICONS['x-circle'], metaLabel: meta || 'ERRO' }
      }[variant] || { cls: 'is-ride', icon: XP_ICONS['bolt'], metaLabel: meta || 'XPRESS' };

      const el = document.createElement('div');
      el.className = `xp-toast ${cfg.cls}`;
      el.setAttribute('role', variant === 'error' ? 'alert' : 'status');
      el.innerHTML = `
        <div class="xp-toast-icon">${cfg.icon}</div>
        <div style="flex:1; min-width:0;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:2px;">
            <span style="font-family:var(--xp-font-display); font-weight:700; font-size:0.9rem;">${title}</span>
            <span style="font-family:var(--xp-font-mono); font-size:0.65rem; padding:2px 7px; border-radius:999px; background:rgba(255,255,255,0.14); color:#fff;">${cfg.metaLabel}</span>
          </div>
          ${message ? `<div style="font-size:0.79rem; color:rgba(255,255,255,0.82); line-height:1.45;">${message}</div>` : ''}
        </div>
      `;
      const svg = el.querySelector('svg');
      if (svg) { svg.setAttribute('width', '18'); svg.setAttribute('height', '18'); }
      stack.appendChild(el);

      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(10px)';
        el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
        setTimeout(() => el.remove(), 260);
      }, 4200);
    },

    initCopyTokens() {
      document.querySelectorAll('[data-xp-copy]').forEach((el) => {
        el.style.cursor = 'pointer';
        el.addEventListener('click', () => {
          const val = el.getAttribute('data-xp-copy');
          if (!val) return;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(val).catch(() => {});
          }
          this.toast({
            variant: 'success',
            title: 'Token copiado!',
            message: `${val} pronto para colar no seu CSS ou Figma.`,
            meta: 'COPIADO'
          });
        });
      });
    }
  };

  root.XpSystem = XpSystem;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => XpSystem.init());
  } else {
    XpSystem.init();
  }
})(window);
