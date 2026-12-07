/* ECKitt product page — interactive parts.
 *
 *   1. Hero demo     : a KakaoTalk order typed out, turned into a slip, confirmed, saved.
 *   2. Self check    : 30-second checklist with a gauge and a verdict.
 *   3. Try demo      : rule-based order parser that runs only in the browser.
 *                      Nothing typed here is sent anywhere.
 *   4. Feature tabs  : ARIA tabs with arrow-key support.
 *   5. Savings calc  : visitor inputs + visible assumptions only, no fixed savings rate.
 *   6. Diagnosis form: posts to the WorkKitt /contact API (same as the home form).
 *
 * The demo master data below is made up and unrelated to any real customer.
 */
(function () {
  'use strict';

  var won = new Intl.NumberFormat('ko-KR');
  var hrs = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 });
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function role(root, name) { return root.querySelector('[data-role="' + name + '"]'); }

  /* ------------------------------------------------------------------
   * 1. Hero demo
   * ------------------------------------------------------------------ */
  (function heroDemo() {
    var root = document.getElementById('ekHeroDemo');
    if (!root) return;
    var ORDER = '거래처 바른유통\n출고 11/14 택배\n주문 친환경 에어캡 20-20-10 2400m 1박스\n박스당 18,000원\n담당 010-****-****';
    var FIELDS = [
      ['거래처', '바른유통 · C1001'],
      ['출고일', '2026-11-14'],
      ['품목', '친환경 에어캡 20-20-10 2400m'],
      ['수량', '1 박스'],
      ['단가', '18,000원 / 박스'],
      ['연락처', '해석 전 제거됨']
    ];
    var STEPS = ['원문 정리', '거래처·품목 확정', '중복 조회', '입력값 재확인', '저장 1회', '전표 재조회'];
    var FRAME = 70, CPF = 2;

    var typed = role(root, 'typed'), fields = role(root, 'fields'), steps = role(root, 'steps');
    var status = role(root, 'status'), confirm = role(root, 'confirm'), slip = role(root, 'slip');

    FIELDS.forEach(function (f, i) {
      var row = el('div', i === FIELDS.length - 1 ? 'is-private' : '');
      row.appendChild(el('dt', '', f[0]));
      row.appendChild(el('dd', '', f[1]));
      fields.appendChild(row);
    });
    STEPS.forEach(function (s) { steps.appendChild(el('li', '', s)); });
    var fieldRows = fields.children, stepRows = steps.children;

    function render(state) {
      typed.textContent = ORDER.slice(0, state.chars);
      for (var i = 0; i < fieldRows.length; i++) fieldRows[i].classList.toggle('is-on', i < state.fields);
      for (var j = 0; j < stepRows.length; j++) stepRows[j].classList.toggle('is-on', j < state.steps);
      confirm.classList.toggle('is-wait', state.phase === 'confirm');
      confirm.classList.toggle('is-press', !!state.press);
      confirm.classList.toggle('is-done', state.phase === 'done');
      confirm.textContent = state.phase === 'done' ? '이카운트 전표 저장됨 · 기록 보관' : '담당자 확인 후 저장';
      slip.classList.toggle('is-done', state.phase === 'done');
      status.textContent = state.phase === 'done' ? '저장 완료' : state.phase === 'confirm' || state.phase === 'final' ? '확인 대기' : 'parsing';
      status.className = 'ek-slip-status' + (state.phase === 'done' ? ' is-done' : state.phase === 'confirm' ? ' is-wait' : '');
    }

    if (reduceMotion) {
      render({ chars: ORDER.length, fields: FIELDS.length, steps: STEPS.length, phase: 'done' });
      return;
    }

    // Build the whole timeline once as a list of frames, then loop over it.
    var frames = [];
    var s = { chars: 0, fields: 0, steps: 0, phase: 'typing', press: false };
    function push(patch, n) {
      for (var k = 0; k < (n || 1); k++) {
        for (var key in patch) s[key] = patch[key];
        frames.push({ chars: s.chars, fields: s.fields, steps: s.steps, phase: s.phase, press: s.press });
      }
    }
    for (var c = 0; c <= ORDER.length; c += CPF) push({ chars: Math.min(c, ORDER.length) });
    push({ chars: ORDER.length, phase: 'fields' }, 4);
    for (var f = 1; f <= FIELDS.length; f++) push({ fields: f }, 5);
    for (var st = 1; st <= 4; st++) push({ steps: st }, 6);
    push({ phase: 'confirm' }, 12);
    push({ press: true }, 6);
    push({ press: false, phase: 'final', steps: 5 }, 6);
    push({ steps: 6 }, 6);
    push({ phase: 'done' }, 40);

    var i = 0, timer = null, visible = true;
    function tick() { render(frames[i]); i = (i + 1) % frames.length; }
    function start() { if (!timer) timer = setInterval(tick, FRAME); }
    function stop() { clearInterval(timer); timer = null; }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && !document.hidden) start(); else stop();
      }).observe(root);
    } else { start(); }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else if (visible) start();
    });
    tick();
  })();

  /* ------------------------------------------------------------------
   * 2. Self check
   * ------------------------------------------------------------------ */
  (function selfCheck() {
    var root = document.getElementById('ekSelfCheck');
    if (!root) return;
    var boxes = root.querySelectorAll('input[type="checkbox"]');
    var threshold = Number(root.dataset.threshold) || 3;
    var count = role(root, 'count'), bar = role(root, 'bar'), verdict = role(root, 'verdict'), cta = role(root, 'cta');

    function update() {
      var n = 0;
      boxes.forEach(function (b) { if (b.checked) n++; b.closest('li').classList.toggle('is-on', b.checked); });
      count.textContent = n;
      bar.style.transform = 'scaleX(' + (n / boxes.length) + ')';
      root.classList.toggle('is-hit', n >= threshold);
      if (n >= threshold) verdict.textContent = '진단 대상입니다. 옮겨 적고 맞추는 시간이 매달 쌓이고 있을 가능성이 큽니다.';
      else if (n > 0) verdict.textContent = (threshold - n) + '개만 더 해당되면 진단을 권해 드립니다.';
      else verdict.textContent = '해당하는 항목을 눌러 보세요.';
      cta.hidden = n < threshold;
    }
    boxes.forEach(function (b) { b.addEventListener('change', update); });
    update();
  })();

  /* ------------------------------------------------------------------
   * 3. Try demo — browser-only order parser
   * ------------------------------------------------------------------ */
  var DEMO_CUSTOMERS = [
    { code: 'C1001', name: '바른유통' }, { code: 'C1002', name: '한빛상사' },
    { code: 'C1003', name: '푸른포장' }, { code: 'C1004', name: '새솔식자재' },
    { code: 'C1005', name: '다온마켓' }, { code: 'C1006', name: '온누리물산' }
  ];
  var DEMO_ITEMS = [
    { code: 'P2101', name: '친환경 에어캡 20-20-10 2400m', unit: '박스', price: 18000 },
    { code: 'P2102', name: '친환경 에어캡 30-30-10 1200m', unit: '박스', price: 16500 },
    { code: 'P2201', name: 'OPP 테이프 투명 48mm', unit: '박스', price: 32000 },
    { code: 'P2202', name: 'OPP 테이프 갈색 48mm', unit: '박스', price: 32000 },
    { code: 'P2301', name: '택배박스 3호', unit: '묶음', price: 12000 },
    { code: 'P2302', name: '택배박스 5호', unit: '묶음', price: 15000 },
    { code: 'P2401', name: '아이스팩 500g', unit: '박스', price: 21000 },
    { code: 'P2501', name: '스티로폼 박스 중형', unit: '개', price: 1800 }
  ];
  var DEMO_BASE_DATE = '2026-11-12';
  var DEMO_SAMPLES = [
    { id: 'single', label: '단톡방 출고 요청',
      text: '거래처 바른유통\n출고 11/14 택배\n주문 친환경 에어캡 20-20-10 2400m 1박스\n박스당 18,000원' },
    { id: 'multi', label: '여러 품목 한 번에',
      text: '한빛상사 내일 출고요\nOPP테이프 투명 48mm 3박스\n택배박스 3호 10묶음 @12000\n아이스팩 500g 2박스 23,000원\n담당 010-1234-5678' },
    { id: 'messy', label: '표기가 흐트러진 주문',
      text: '(주)신규상회 입니다~ 11월 20일 받을게요\n에어캡 30 30 10 1200 2박스\n보냉백 대 5개\n주소 서울시 어딘가 123' }
  ];

  var QTY = /(\d+)\s*(박스|box|묶음|개|ea|롤|팩|kg)/i;
  var PRICES = [/@\s*(\d[\d,]*)\s*원?/, /(\d{1,3}(?:,\d{3})+|\d{3,})\s*원/];
  var PHONE = /0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}/g;
  var PRIVATE_LINE = /^(주소|연락처|전화|담당|받는\s*분|수령인)/;
  var CORP = /\(주\)|㈜|주식회사/g;
  var UNIT_ALIASES = { box: '박스', ea: '개' };
  var RANK = { ready: 0, check: 1, hold: 2 };

  function norm(v) { return v.replace(CORP, '').toLowerCase().replace(/[^0-9a-z가-힣]/g, ''); }
  function bigrams(v) { var g = []; for (var i = 0; i < v.length - 1; i++) g.push(v.slice(i, i + 2)); return g; }
  function similarity(a, b) {
    var x = bigrams(norm(a)), y = bigrams(norm(b));
    if (!x.length || !y.length) return 0;
    var pool = y.slice(), hits = 0;
    x.forEach(function (g) { var k = pool.indexOf(g); if (k >= 0) { hits++; pool.splice(k, 1); } });
    return (2 * hits) / (x.length + y.length);
  }
  function parsePrice(t) {
    for (var i = 0; i < PRICES.length; i++) {
      var m = t.match(PRICES[i]);
      if (m) return { value: Number(m[1].replace(/,/g, '')), text: m[0] };
    }
    return null;
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function shiftDays(base, d) {
    var dt = new Date(base + 'T00:00:00Z'); dt.setUTCDate(dt.getUTCDate() + d);
    return dt.toISOString().slice(0, 10);
  }
  function parseShipDate(t, base) {
    var rel = t.match(/오늘|내일|모레/);
    if (rel) return shiftDays(base, { 오늘: 0, 내일: 1, 모레: 2 }[rel[0]]);
    var m = t.match(/(\d{1,2})\s*(?:\/|\.|월)\s*(\d{1,2})\s*일?/);
    if (!m) return null;
    var mo = Number(m[1]), d = Number(m[2]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var y = Number(base.slice(0, 4));
    var cand = y + '-' + pad(mo) + '-' + pad(d);
    return (Date.parse(base) - Date.parse(cand)) / 86400000 > 60 ? (y + 1) + '-' + pad(mo) + '-' + pad(d) : cand;
  }
  function cleanItem(t) {
    return t.replace(/^(주문|품목|상품)\s*[:：]?\s*/, '').replace(/(박스|개|묶음)당/g, '')
      .replace(/[·,~]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function findCustomer(lines) {
    for (var i = 0; i < lines.length; i++) {
      var lab = lines[i].match(/^거래처\s*[:：]?\s*(.+)$/);
      if (!lab) continue;
      var name = lab[1].trim();
      var hit = DEMO_CUSTOMERS.filter(function (c) { return norm(c.name) === norm(name); })[0];
      return hit ? { kind: 'matched', name: hit.name, code: hit.code } : { kind: 'new', name: name };
    }
    var joined = norm(lines.join(' '));
    var known = DEMO_CUSTOMERS.filter(function (c) { return joined.indexOf(norm(c.name)) >= 0; })[0];
    if (known) return { kind: 'matched', name: known.name, code: known.code };
    var first = lines[0];
    if (first && !QTY.test(first)) {
      var tok = (first.replace(CORP, '').trim().match(/^[가-힣A-Za-z0-9]+/) || [])[0];
      var nm = tok && tok.replace(/입니다$/, '');
      if (nm && nm.length >= 2 && !/^(출고|주문|오늘|내일|모레|\d)/.test(nm)) return { kind: 'new', name: nm };
    }
    return { kind: 'missing' };
  }
  function matchItem(name) {
    var best = null, score = 0;
    for (var i = 0; i < DEMO_ITEMS.length; i++) {
      var it = DEMO_ITEMS[i];
      if (norm(it.name) === norm(name)) return { item: it, kind: 'exact' };
      var s = similarity(name, it.name);
      if (s > score) { best = it; score = s; }
    }
    return best && score >= 0.55 ? { item: best, kind: 'similar' } : { item: null, kind: 'none' };
  }
  function worst(list) { return list.reduce(function (a, s) { return RANK[s] > RANK[a] ? s : a; }, 'ready'); }

  function parseOrder(text) {
    var removed = 0, lines = [];
    text.split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;
      // Same rule as the app: contact details are dropped before parsing and never logged.
      if (PRIVATE_LINE.test(line)) { removed++; return; }
      var phones = line.match(PHONE);
      if (phones) removed += phones.length;
      var stripped = line.replace(PHONE, '').trim();
      if (stripped) lines.push(stripped);
    });

    var customer = findCustomer(lines), parsed = [], shipDate = null;
    lines.forEach(function (line) {
      var q = line.match(QTY), p = parsePrice(line);
      if (!q) {
        if (shipDate === null) shipDate = parseShipDate(line, DEMO_BASE_DATE);
        var prev = parsed[parsed.length - 1];
        if (p && prev && prev.unitPrice === null) { prev.unitPrice = p.value; prev.priceSource = 'order'; }
        return;
      }
      var rest = line.replace(q[0], ' ');
      if (p) rest = rest.replace(p.text, ' ');
      var unitRaw = q[2].toLowerCase();
      parsed.push({
        itemName: cleanItem(rest), matched: null, quantity: Number(q[1]),
        unit: UNIT_ALIASES[unitRaw] || q[2], unitPrice: p ? p.value : null,
        priceSource: p ? 'order' : null, amount: null, status: 'ready', reasons: []
      });
    });

    parsed.forEach(function (l) {
      var m = matchItem(l.itemName);
      l.matched = m.item;
      if (!m.item) { l.status = 'hold'; l.reasons.push('품목 매칭 실패'); }
      else {
        if (m.kind === 'similar') { l.status = 'check'; l.reasons.push('유사 매칭'); }
        if (l.unitPrice === null) { l.unitPrice = m.item.price; l.priceSource = 'master'; }
        else if (l.unitPrice !== m.item.price) { l.status = worst([l.status, 'check']); l.reasons.push('단가 변동'); }
      }
      l.amount = l.unitPrice === null ? null : l.unitPrice * l.quantity;
    });

    var reasons = [], cStatus = 'ready';
    if (customer.kind === 'new') { cStatus = 'check'; reasons.push('신규 거래처'); }
    else if (customer.kind === 'missing') { cStatus = 'hold'; reasons.push('거래처 특정 불가'); }
    if (!parsed.length) reasons.push('주문 품목을 찾지 못함');
    var status = parsed.length ? worst([cStatus].concat(parsed.map(function (l) { return l.status; }))) : 'hold';
    return { customer: customer, shipDate: shipDate, removed: removed, lines: parsed, status: status, reasons: reasons };
  }

  (function tryDemo() {
    var root = document.getElementById('ekTry');
    if (!root) return;
    var LABEL = { ready: '바로 입력', check: '확인 필요', hold: '보류' };
    var text = role(root, 'text'), samples = role(root, 'samples');
    var badge = role(root, 'badge'), meta = role(root, 'meta'), list = role(root, 'lines'), why = role(root, 'reasons');

    DEMO_SAMPLES.forEach(function (s) {
      var b = el('button', '', s.label);
      b.type = 'button';
      b.dataset.id = s.id;
      b.setAttribute('data-cursor', 'hover');
      b.addEventListener('click', function () { text.value = s.text; setActive(s.id); run(); });
      samples.appendChild(b);
    });
    function setActive(id) {
      samples.querySelectorAll('button').forEach(function (b) {
        var on = b.dataset.id === id;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function metaRow(k, v) { var d = el('div'); d.appendChild(el('dt', '', k)); d.appendChild(el('dd', '', v)); return d; }

    function run() {
      var r = parseOrder(text.value);
      badge.textContent = LABEL[r.status];
      badge.className = 'ek-badge is-' + r.status;

      var c = r.customer;
      meta.replaceChildren(
        metaRow('거래처', c.kind === 'matched' ? c.name + ' · ' + c.code : c.kind === 'new' ? c.name + ' (신규 후보)' : '찾지 못함'),
        metaRow('출고일', r.shipDate || '확인 필요'),
        metaRow('개인정보', r.removed > 0 ? r.removed + '건 해석 전 제거' : '없음')
      );

      list.replaceChildren();
      if (!r.lines.length) {
        list.appendChild(el('li', 'ek-try-empty', '수량이 적힌 품목 줄을 찾지 못했습니다. 예: “택배박스 3호 10묶음”'));
      }
      r.lines.forEach(function (l) {
        var li = el('li', 'is-' + l.status);
        var main = el('div', 'ek-try-main');
        main.appendChild(el('span', 'ek-dot is-' + l.status));
        var names = el('div');
        names.appendChild(el('strong', '', l.matched ? l.matched.name : (l.itemName || '(품목명 없음)')));
        names.appendChild(el('small', '', l.matched ? l.matched.code + ' · 원문 "' + l.itemName + '"' : '원문: ' + l.itemName));
        main.appendChild(names);
        var nums = el('div', 'ek-try-nums');
        nums.appendChild(el('span', '', l.quantity + ' ' + l.unit));
        var price = el('span', '', l.unitPrice === null ? '단가 없음' : won.format(l.unitPrice) + '원');
        if (l.priceSource === 'master') price.appendChild(el('em', '', '마스터 단가'));
        nums.appendChild(price);
        nums.appendChild(el('strong', '', l.amount === null ? '-' : won.format(l.amount) + '원'));
        li.appendChild(main);
        li.appendChild(nums);
        if (l.reasons.length) {
          var rs = el('div', 'ek-try-why');
          l.reasons.forEach(function (x) { rs.appendChild(el('span', '', x)); });
          li.appendChild(rs);
        }
        list.appendChild(li);
      });

      why.hidden = !r.reasons.length;
      why.textContent = r.reasons.length ? '주문 전체 사유: ' + r.reasons.join(' · ') : '';
    }

    text.value = DEMO_SAMPLES[0].text;
    setActive(DEMO_SAMPLES[0].id);
    text.addEventListener('input', function () { setActive(''); run(); });
    run();
  })();

  /* ------------------------------------------------------------------
   * 4. Feature tabs
   * ------------------------------------------------------------------ */
  (function featureTabs() {
    var root = document.getElementById('ekFeatures');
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
   * 5. Savings calculator
   * ------------------------------------------------------------------ */
  (function savings() {
    var root = document.getElementById('ekCalc');
    if (!root) return;
    var FIELDS = [
      { key: 'orders', label: '하루 주문 건수', unit: '건', min: 5, max: 300, step: 5, value: 40 },
      { key: 'minutes', label: '건당 입력 시간', unit: '분', min: 1, max: 15, step: 0.5, value: 3 },
      { key: 'wage', label: '담당자 시급 (실부담)', unit: '원', min: 10000, max: 40000, step: 500, value: 15000 },
      { key: 'days', label: '월 근무일', unit: '일', min: 15, max: 26, step: 1, value: 22 },
      { key: 'review', label: '도입 후 남는 확인 시간 (가정)', unit: '%', min: 10, max: 60, step: 5, value: 30,
        note: '자동 변환 결과를 담당자가 확인하고 예외를 처리하는 시간입니다. 기본값은 보수적으로 30%입니다.' }
    ];
    var box = role(root, 'inputs'), inputs = {}, outs = {};
    FIELDS.forEach(function (f) {
      var lab = el('label', 'ek-calc-field' + (f.note ? ' is-assumption' : ''));
      var head = el('span', '', f.label);
      var val = el('strong');
      head.appendChild(val);
      var input = el('input');
      input.type = 'range'; input.min = f.min; input.max = f.max; input.step = f.step; input.value = f.value;
      input.setAttribute('aria-label', f.label);
      input.addEventListener('input', update);
      lab.appendChild(head); lab.appendChild(input);
      if (f.note) lab.appendChild(el('small', '', f.note));
      box.appendChild(lab);
      inputs[f.key] = input; outs[f.key] = { el: val, unit: f.unit };
    });

    function update() {
      var v = {};
      Object.keys(inputs).forEach(function (k) {
        v[k] = Number(inputs[k].value);
        outs[k].el.textContent = won.format(v[k]) + outs[k].unit;
        var i = inputs[k];
        i.style.setProperty('--fill', ((v[k] - i.min) / (i.max - i.min) * 100) + '%');
      });
      var cur = v.orders * v.minutes * v.days / 60;
      var after = cur * v.review / 100;
      var saved = cur - after;
      var savedCost = Math.round(saved * v.wage);
      role(root, 'nowH').textContent = hrs.format(cur) + '시간';
      role(root, 'afterH').textContent = hrs.format(after) + '시간';
      role(root, 'afterBar').style.transform = 'scaleX(' + (cur > 0 ? after / cur : 0) + ')';
      role(root, 'curH').textContent = hrs.format(cur) + '시간';
      role(root, 'curC').textContent = won.format(Math.round(cur * v.wage)) + '원';
      role(root, 'savH').textContent = '월 ' + hrs.format(saved) + '시간';
      var sc = role(root, 'savC');
      sc.textContent = '월 ' + won.format(savedCost) + '원';
      sc.appendChild(el('small', '', '연 ' + won.format(savedCost * 12) + '원'));
    }
    update();
  })();

  /* ------------------------------------------------------------------
   * 6. Diagnosis form → WorkKitt /contact
   * ------------------------------------------------------------------ */
  (function diagnosisForm() {
    var form = document.getElementById('ekForm');
    if (!form) return;
    var API = 'https://workkit-production.up.railway.app';
    var btn = form.querySelector('button[type="submit"]'), status = role(form, 'status');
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
            window.fbq('track', 'Lead', { content_name: 'ECKitt 무료 진단', content_category: data.inquiryType, source_url: location.pathname });
          }
          form.reset();
          say('진단 신청이 접수되었습니다. 빠르게 연락드리겠습니다.', 'success');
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
