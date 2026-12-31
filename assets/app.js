/* ============================================================
   Kitt — shared client JS
   Loaded on every page. Page-specific scripts live in
   assets/pages/<page>.js (loaded after this one).
   ============================================================ */
(() => {
  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- Custom cursor ---------- */
  const cursor = $('.cursor');
  const ring   = $('.cursor-ring');
  if (cursor && ring) {
    let mx = innerWidth / 2, my = innerHeight / 2;
    let rx = mx, ry = my;
    addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
      cursor.style.left = mx + 'px';
      cursor.style.top  = my + 'px';
    });
    (function tick() {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.left = rx + 'px';
      ring.style.top  = ry + 'px';
      requestAnimationFrame(tick);
    })();
    $$('[data-cursor]').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        cursor.classList.add('is-hover');
        ring.classList.add('is-hover');
      });
      el.addEventListener('mouseleave', () => {
        cursor.classList.remove('is-hover');
        ring.classList.remove('is-hover');
      });
    });
  }

  /* ---------- Magnetic buttons ---------- */
  $$('.magnetic').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const r  = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width  / 2)) * 0.25;
      const dy = (e.clientY - (r.top  + r.height / 2)) * 0.25;
      btn.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'translate(0,0)';
    });
  });

  /* ---------- Nav scroll state ---------- */
  const nav = $('nav.top');
  if (nav) {
    addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', scrollY > 20);
    }, { passive: true });
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$('.reveal');
  if (reveals.length) {
    /* Cards already on screen at load play in one after another, right after
       the page hero and filters, instead of waiting for a scroll. */
    const intro = $$('.pf-card.reveal, .prog-row.reveal')
      .filter((el) => el.getBoundingClientRect().top < innerHeight);
    intro.forEach((el, i) => {
      el.style.transition = 'opacity .7s ease, transform .7s cubic-bezier(.2, .7, .2, 1)';
      el.style.transitionDelay = (0.85 + i * 0.12) + 's';
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
      setTimeout(() => { el.style.transition = ''; el.style.transitionDelay = ''; }, (0.85 + i * 0.12 + 0.8) * 1000);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach((el) => { if (!intro.includes(el)) io.observe(el); });
  }

  /* ---------- FAQ accordion (no-op if absent) ---------- */
  /* FAQ accordion: every answer starts closed, only one stays open at a
     time, and only the question row toggles (answers stay selectable). */
  const faqItems = $$('.faq-item');
  const setFaqOpen = (item, open) => {
    item.classList.toggle('open', open);
    const q = $('.faq-q', item);
    if (q) q.setAttribute('aria-expanded', String(open));
  };
  faqItems.forEach((item) => {
    const q = $('.faq-q', item);
    if (!q) return;
    q.setAttribute('role', 'button');
    q.setAttribute('tabindex', '0');
    q.setAttribute('aria-expanded', String(item.classList.contains('open')));
    const toggle = () => {
      const willOpen = !item.classList.contains('open');
      faqItems.forEach((other) => { if (other !== item) setFaqOpen(other, false); });
      setFaqOpen(item, willOpen);
    };
    q.addEventListener('click', toggle);
    q.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });
  /* A link such as /faq/#q-pricing opens that answer (on load and when the hash changes). */
  const openFaqFromHash = () => {
    if (!location.hash) return;
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target || !target.classList.contains('faq-item')) return;
    faqItems.forEach((other) => { if (other !== target) setFaqOpen(other, false); });
    setFaqOpen(target, true);
  };
  openFaqFromHash();
  window.addEventListener('hashchange', openFaqFromHash);

  /* ---------- Portfolio / Education filter ---------- */
  /* Each filter row only filters the cards in its own section, so a page
     can hold other card grids (e.g. Education's field cases) untouched. */
  $$('.filter-row').forEach((row) => {
    const scope       = row.closest('section') || document;
    const filterBtns  = $$('.filter-btn', row);
    const filterCards = $$('.pf-card', scope);
    if (!filterBtns.length || !filterCards.length) return;
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const label = btn.dataset.filter || btn.textContent.trim();
        filterBtns.forEach((b) => b.classList.toggle('active', b === btn));
        filterCards.forEach((card) => {
          const cats = (card.dataset.category || '').split('|').map((c) => c.trim());
          const show = label === 'ALL' || cats.includes(label);
          card.style.display = show ? '' : 'none';
          /* Cards that move up into view after filtering may not have played
             their scroll reveal yet; show them right away instead of blank. */
          if (show) card.classList.add('in');
        });
      });
    });
  });

  /* ---------- Mobile nav (hamburger) ---------- */
  const navToggle = $('.nav-toggle');
  if (navToggle) {
    const closeMenu = () => document.body.classList.remove('nav-open');
    navToggle.addEventListener('click', () => {
      document.body.classList.toggle('nav-open');
    });
    $$('.nav-links a').forEach((a) => a.addEventListener('click', closeMenu));
    addEventListener('resize', () => {
      if (innerWidth > 768) closeMenu();
    });
  }

  /* ---------- Team slider drag-to-scroll ----------
     Touch devices scroll the strip natively; this adds
     mouse dragging on the cards. Snap is disabled while
     dragging and the strip smooth-snaps to the nearest
     card on release. */
  const teamSlider = $('.team');
  if (teamSlider) {
    let down = false, dragged = false, startX = 0, startLeft = 0;
    teamSlider.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; dragged = false;
      startX = e.clientX; startLeft = teamSlider.scrollLeft;
      teamSlider.classList.add('dragging');
    });
    addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 5) dragged = true;
      teamSlider.scrollLeft = startLeft - dx;
    });
    const release = () => {
      if (!down) return;
      down = false;
      const card = $('.member', teamSlider);
      if (card && dragged) {
        const gap  = parseFloat(getComputedStyle(teamSlider).columnGap) || 0;
        const step = card.offsetWidth + gap;
        teamSlider.scrollTo({ left: Math.round(teamSlider.scrollLeft / step) * step, behavior: 'smooth' });
      }
      setTimeout(() => teamSlider.classList.remove('dragging'), 400);
    };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
    teamSlider.addEventListener('dragstart', (e) => e.preventDefault());
    teamSlider.addEventListener('click', (e) => {
      if (dragged) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  /* ---------- Dark-section cursor inversion ----------
     Light-theme pages only. Mark dark sections in markup
     with the [data-on-dark] attribute; when one crosses
     the viewport center, body.on-dark is toggled and CSS
     inverts the cursor. Dark-theme pages skip this — body
     is already dark, the cursor is already inverted by CSS.
  */
  if (!document.body.classList.contains('theme-dark')) {
    const darkSections = $$('[data-on-dark]');
    if (darkSections.length) {
      const checkDark = () => {
        const mid = innerHeight / 2;
        const isDark = darkSections.some((s) => {
          const r = s.getBoundingClientRect();
          return r.top < mid && r.bottom > mid;
        });
        document.body.classList.toggle('on-dark', isDark);
      };
      addEventListener('scroll', checkDark, { passive: true });
      checkDark();
    }
  }

  /* ---------- Quick menu (contact / kakao / scroll-to-top) ---------- */
  if (!$('.quick-menu')) {
    const menu = document.createElement('div');
    menu.className = 'quick-menu';
    menu.innerHTML = `
      <a class="qm-btn qm-contact" href="/#contact" aria-label="문의하기">
        <span class="qm-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg></span>
        <span class="qm-label">문의하기</span>
      </a>
      <a class="qm-btn qm-kakao" href="https://pf.kakao.com/_BDanX/chat" target="_blank" rel="noopener" aria-label="카카오톡 문의">
        <span class="qm-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C6.48 3 2 6.58 2 11c0 2.86 1.87 5.37 4.68 6.79-.2.75-.73 2.73-.84 3.15-.13.52.19.51.4.37.16-.11 2.6-1.77 3.66-2.49.68.1 1.38.15 2.1.15 5.52 0 10-3.58 10-8s-4.48-8-10-8z"/></svg></span>
        <span class="qm-label">카톡문의</span>
      </a>
      <button type="button" class="qm-btn qm-toggle" aria-label="문의 메뉴 열기" aria-expanded="false">
        <span class="qm-icon"><svg class="qm-i-open" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg><svg class="qm-i-close" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 6l12 12M18 6L6 18"/></svg></span>
      </button>
      <button type="button" class="qm-btn qm-top" aria-label="맨 위로 이동">
        <span class="qm-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 19V5M5 12l7-7 7 7"/></svg></span>
      </button>
    `;
    document.body.appendChild(menu);

    // Phones: contact + kakao fold behind one button so they don't cover the text.
    const toggle = $('.qm-toggle', menu);
    const setOpen = (open) => {
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? '문의 메뉴 닫기' : '문의 메뉴 열기');
    };
    toggle.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!menu.classList.contains('is-open')); });
    document.addEventListener('click', (e) => { if (!menu.contains(e.target)) setOpen(false); });
    $$('.qm-contact, .qm-kakao', menu).forEach((a) => a.addEventListener('click', () => setOpen(false)));

    const topBtn = $('.qm-top', menu);
    topBtn.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
    addEventListener('scroll', () => {
      topBtn.classList.toggle('show', scrollY > 400);
    }, { passive: true });
  }

  /* ---------- Mobile fold ----------
     Long lists marked data-fold="N" show their first N items on phones,
     with a button that opens the rest. Desktop always shows everything. */
  const foldMq = matchMedia('(max-width: 640px)');
  $$('[data-fold]').forEach((list) => {
    const n = parseInt(list.dataset.fold, 10) || 3;
    const items = Array.from(list.children);
    if (items.length <= n + 1) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fold-more';
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = `<span>${list.dataset.foldLabel || '더 보기'}</span><em>+${items.length - n}</em>`;
    list.insertAdjacentElement('afterend', btn);
    let open = false;
    const apply = () => {
      const folded = foldMq.matches && !open;
      items.forEach((el, i) => el.classList.toggle('fold-hidden', folded && i >= n));
      btn.hidden = !folded;
    };
    const unfold = () => { open = true; btn.setAttribute('aria-expanded', 'true'); apply(); };
    btn.addEventListener('click', () => {
      unfold();
      const next = items[n];
      if (next) { const f = next.querySelector('a, button, [tabindex]') || next; f.focus({ preventScroll: true }); }
    });
    // A link straight to a folded item (e.g. #wk-faq-7) opens the list.
    const openForHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const t = id && document.getElementById(id);
      if (t && list.contains(t) && !open) { unfold(); t.scrollIntoView(); }
    };
    addEventListener('hashchange', openForHash);
    foldMq.addEventListener ? foldMq.addEventListener('change', apply) : foldMq.addListener(apply);
    apply();
    openForHash();
  });
})();
