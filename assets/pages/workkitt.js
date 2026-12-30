/* WorkKitt product page — interactive parts.
 *
 *   1. Videos     : muted loops load only when on screen, pause when off screen or in a hidden tab.
 *                   With reduced motion they do not autoplay; controls are shown instead.
 *   2. Tour tabs  : ARIA tabs with arrow-key support; switching tabs plays that tab's video.
 *   3. AI demo    : a scripted chat where Claude answers a WorkKit request and a change waits for [확인].
 *   4. Quota card : bars fill when the card scrolls into view.
 *   5. Form       : posts to the WorkKit /contact API (same as the home form).
 *
 * Every name and number in the demos is made up.
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ------------------------------------------------------------------
   * 1. Videos
   * ------------------------------------------------------------------ */
  var lazyVideos = Array.prototype.slice.call(document.querySelectorAll('video[data-src]'));
  var heroVideo = document.querySelector('.wk-hero-video video');
  var visible = new WeakMap();

  function isShown(v) { return !v.closest('[hidden]'); }
  function load(v) {
    if (v.dataset.src && !v.getAttribute('src')) { v.src = v.dataset.src; v.load(); }
  }
  function sync(v) {
    var on = visible.get(v) && isShown(v) && !document.hidden;
    if (on) {
      load(v);
      if (!reduceMotion) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    } else if (!v.paused) {
      v.pause();
    }
  }

  if (reduceMotion) {
    if (heroVideo) { heroVideo.removeAttribute('autoplay'); heroVideo.pause(); heroVideo.controls = true; }
    lazyVideos.forEach(function (v) { v.controls = true; v.preload = 'none'; v.src = v.dataset.src; });
  } else if (hasIO) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible.set(e.target, e.isIntersecting); sync(e.target); });
    }, { rootMargin: '200px 0px', threshold: 0.01 });
    lazyVideos.forEach(function (v) { io.observe(v); });
    if (heroVideo) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { var p = heroVideo.play(); if (p && p.catch) p.catch(function () {}); }
          else heroVideo.pause();
        });
      }).observe(heroVideo);
    }
    document.addEventListener('visibilitychange', function () { lazyVideos.forEach(sync); });
  } else {
    lazyVideos.forEach(function (v) { v.controls = true; load(v); });
  }

  /* ------------------------------------------------------------------
   * 2. Tour tabs
   * ------------------------------------------------------------------ */
  (function tourTabs() {
    var root = document.getElementById('wkTour');
    if (!root) return;
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle('is-on', on);
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      root.querySelectorAll('video[data-src]').forEach(function (v) {
        if (!isShown(v)) { v.pause(); return; }
        try { v.currentTime = 0; } catch (e) { /* not loaded yet */ }
        if (!reduceMotion) { visible.set(v, true); sync(v); }
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.tabIndex = i === 0 ? 0 : -1;
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, j = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + 1) % n;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i - 1 + n) % n;
        else if (k === 'Home') j = 0;
        else if (k === 'End') j = n - 1;
        if (j !== null) { e.preventDefault(); select(tabs[j], true); }
      });
    });
  })();

  /* ------------------------------------------------------------------
   * 3. AI demo
   * ------------------------------------------------------------------ */
  (function aiDemo() {
    var root = document.getElementById('wkAiDemo');
    if (!root) return;
    var log = root.querySelector('[data-role="log"]');
    var input = root.querySelector('[data-role="input"]');
    var caret = '<span class="wk-caret"></span>';

    var PEOPLE = {
      jun: { name: '이준호', color: '#5b7cfa', init: '준' },
      seo: { name: '박서연', color: '#e0679a', init: '서' },
      me: { name: '김하늘', color: '#f48d65', init: '하' }
    };

    function msg(who, text, time) {
      var p = PEOPLE[who], m = el('div', 'wk-msg');
      var av = el('span', 'wk-msg-av', p.init); av.style.background = p.color;
      var body = el('div');
      var head = el('div'); head.appendChild(el('span', 'wk-msg-name', p.name)); head.appendChild(el('span', 'wk-msg-time', time));
      body.appendChild(head); body.appendChild(el('p', '', text));
      m.appendChild(av); m.appendChild(body);
      return m;
    }
    function card(title) {
      var c = el('div', 'wk-card');
      var h = el('div', 'wk-card-head'); h.appendChild(document.createTextNode(title)); h.appendChild(el('span', '', '나만 보기'));
      c.appendChild(h);
      return c;
    }
    function tasksCard() {
      var c = card('워킷 · 이번 주 마감 태스크 3건');
      var ul = el('ul');
      [['로고 시안 2차', '12.31', '박서연'], ['브랜드 가이드 목차', '1.2', '이준호'], ['SNS 템플릿 6종', '1.3', '정유진']].forEach(function (r) {
        var li = el('li'); li.appendChild(el('span', '', r[0])); li.appendChild(el('em', '', r[1])); li.appendChild(el('em', '', r[2])); ul.appendChild(li);
      });
      c.appendChild(ul);
      return c;
    }
    function changeCard() {
      var c = card('워킷 · 태스크 마감일 변경');
      var dl = el('dl', 'wk-diff');
      dl.appendChild(el('dt', '', '태스크')); dl.appendChild(el('dd', '', '로고 시안 2차'));
      dl.appendChild(el('dt', '', '마감일'));
      var dd = el('dd'); dd.appendChild(el('del', '', '12.31 (목)')); dd.appendChild(document.createTextNode('  →  ')); dd.appendChild(el('ins', '', '1.2 (토)'));
      dl.appendChild(dd);
      c.appendChild(dl);
      var btns = el('div', 'wk-card-btns');
      btns.appendChild(el('b', '', '취소'));
      btns.appendChild(el('b', 'is-primary', '마감일 변경 확인'));
      c.appendChild(btns);
      return c;
    }

    var steps = [];
    function at(ms, fn) { steps.push([ms, fn]); }
    function type(text, startMs, per) {
      for (var i = 1; i <= text.length; i++) {
        (function (n) { at(startMs + n * per, function () { input.innerHTML = ''; input.appendChild(document.createTextNode(text.slice(0, n))); input.insertAdjacentHTML('beforeend', caret); }); })(i);
      }
      return startMs + text.length * per;
    }
    function clearInput() { input.innerHTML = caret; }
    function add(node) { log.appendChild(node); while (log.children.length > 6) log.removeChild(log.firstChild); return node; }

    var Q1 = '리브랜딩 프로젝트 이번 주 마감 태스크 보여줘';
    var Q2 = '로고 시안 2차 마감을 토요일로 바꿔줘';
    var wait1, wait2, change;
    at(0, function () { log.innerHTML = ''; clearInput(); add(msg('seo', '클라이언트 피드백 왔어요. 로고는 B안으로 가고, 색만 조금 더 따뜻하게 해 달래요.', '오후 1:52')); add(msg('jun', '시안 일정 다시 맞춰야 할 것 같아요. 이번 주에 걸린 거 뭐 있죠?', '오후 2:10')); });
    var t = type(Q1, 900, 55);
    at(t + 400, function () { clearInput(); add(msg('me', Q1, '오후 2:11')); wait1 = add(card('워킷에서 확인 중…')); wait1.classList.add('wk-card-wait'); });
    at(t + 1900, function () { log.replaceChild(tasksCard(), wait1); });
    t = type(Q2, t + 3600, 55);
    at(t + 400, function () { clearInput(); add(msg('me', Q2, '오후 2:12')); wait2 = add(card('워킷에서 확인 중…')); wait2.classList.add('wk-card-wait'); });
    at(t + 1800, function () { change = changeCard(); log.replaceChild(change, wait2); });
    at(t + 3800, function () { change.querySelector('.is-primary').classList.add('is-press'); });
    at(t + 4100, function () {
      var b = change.querySelector('.wk-card-btns'); b.innerHTML = '';
      b.appendChild(el('span', 'wk-card-done', '✓ 변경했습니다 · 태스크 열기'));
    });
    at(t + 7600, function () { /* loop */ });
    var total = t + 7600;

    var timers = [], running = false;
    function run() {
      if (running) return;
      running = true;
      steps.forEach(function (s) { timers.push(setTimeout(s[1], s[0])); });
      timers.push(setTimeout(function () { running = false; timers = []; run(); }, total));
    }
    function stop() { timers.forEach(clearTimeout); timers = []; running = false; }

    if (reduceMotion || !hasIO) {
      // Static final state.
      add(msg('seo', '클라이언트 피드백 왔어요. 로고는 B안으로 가고, 색만 조금 더 따뜻하게 해 달래요.', '오후 1:52'));
      add(msg('jun', '시안 일정 다시 맞춰야 할 것 같아요. 이번 주에 걸린 거 뭐 있죠?', '오후 2:10'));
      add(msg('me', Q1, '오후 2:11')); add(tasksCard());
      add(msg('me', Q2, '오후 2:12')); add(changeCard());
      return;
    }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) run(); else stop(); });
    }, { threshold: 0.25 }).observe(root);
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  })();

  /* ------------------------------------------------------------------
   * 4. Quota card
   * ------------------------------------------------------------------ */
  (function quota() {
    var q = document.querySelector('.wk-quota');
    if (!q) return;
    if (!hasIO || reduceMotion) { q.classList.add('is-in'); return; }
    var o = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { q.classList.add('is-in'); o.disconnect(); } });
    }, { threshold: 0.4 });
    o.observe(q);
  })();

  /* ------------------------------------------------------------------
   * 5. Contact form → WorkKit /contact
   * ------------------------------------------------------------------ */
  (function contactForm() {
    var form = document.getElementById('wkForm');
    if (!form) return;
    var API = 'https://workkit-production.up.railway.app';
    var btn = form.querySelector('button[type="submit"]');
    var status = form.querySelector('[data-role="status"]');
    function say(msg, kind) { status.textContent = msg; status.className = 'form-status full' + (kind ? ' is-' + kind : ''); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var data = Object.fromEntries(new FormData(form).entries());
      btn.disabled = true;
      say('전송 중…', 'pending');
      fetch(API + '/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (res) {
        if (res.ok) {
          // Meta Pixel Lead — only after the server accepted it; no personal data in params.
          if (typeof window.fbq === 'function') {
            window.fbq('track', 'Lead', { content_name: form.getAttribute('data-lead') || 'WorkKitt 도입 상담', content_category: data.inquiryType, source_url: location.pathname });
          }
          form.reset();
          say('상담 신청이 접수되었습니다. 빠르게 연락드리겠습니다.', 'success');
        } else if (res.status === 429) {
          say('요청이 많습니다. 잠시 후 다시 시도해주세요.', 'error');
        } else {
          say('전송에 실패했습니다. 잠시 후 다시 시도하거나 partner@kitt.ai.kr 로 연락주세요.', 'error');
        }
      }).catch(function () {
        say('네트워크 오류로 전송하지 못했습니다. partner@kitt.ai.kr 로 연락주세요.', 'error');
      }).then(function () { btn.disabled = false; });
    });
  })();
})();
