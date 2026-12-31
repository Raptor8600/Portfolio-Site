/* Skyscraper glass: draws the spreadsheet "sheet" behind the page.
   Grid + row numbers scroll with the page; column letters stay frozen under
   the nav; on desktop the cell under the cursor lights up like an active cell. */
(function () {
  if (!document.body) return;

  var root = document.documentElement;
  var nav = document.querySelector('.navbar');

  var sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.setAttribute('aria-hidden', 'true');
  sheet.innerHTML = '<div class="sheet-grid"></div><div class="sheet-rows"></div><div class="sheet-cursor"></div>';
  document.body.insertBefore(sheet, document.body.firstChild);

  var cols = document.createElement('div');
  cols.className = 'sheet-cols';
  cols.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cols);

  var rowsEl = sheet.querySelector('.sheet-rows');
  var cursor = sheet.querySelector('.sheet-cursor');
  var colSpans = [], rowSpans = [];
  var cellW, cellH, gutter, top;

  function px(name) {
    return parseFloat(getComputedStyle(root).getPropertyValue(name)) || 0;
  }

  function colName(i) {
    var s = '';
    i += 1;
    while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }

  function layout() {
    var navH = nav ? nav.offsetHeight : 70;
    root.style.setProperty('--nav-h', navH + 'px');
    // Row 1 starts just below the nav + frozen header row
    root.style.setProperty('--sheet-top', (navH + 18) + 'px');

    cellW = px('--cell-w'); cellH = px('--cell-h'); gutter = px('--gutter'); top = px('--sheet-top');

    var h = Math.max(document.body.offsetHeight, window.innerHeight);
    sheet.style.height = h + 'px';

    var nCols = Math.ceil((window.innerWidth - gutter) / cellW) + 1;
    if (colSpans.length !== nCols) {
      cols.innerHTML = '';
      colSpans = [];
      for (var c = 0; c < nCols; c++) {
        var s = document.createElement('span');
        s.textContent = colName(c);
        cols.appendChild(s);
        colSpans.push(s);
      }
    }

    var nRows = Math.ceil((h - top) / cellH);
    if (rowSpans.length !== nRows) {
      var frag = document.createDocumentFragment();
      rowsEl.innerHTML = '';
      rowSpans = [];
      for (var r = 0; r < nRows; r++) {
        var rs = document.createElement('span');
        rs.textContent = r + 1;
        frag.appendChild(rs);
        rowSpans.push(rs);
      }
      rowsEl.appendChild(frag);
    }
  }

  var pending = false;
  window.addEventListener('resize', function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; layout(); });
  });
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe(document.body);
  window.addEventListener('load', layout);

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Copy-email buttons
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      var done = function () {
        var label = btn.textContent;
        btn.textContent = 'Copied';
        btn.classList.add('copied');
        setTimeout(function () { btn.textContent = label; btn.classList.remove('copied'); }, 1800);
      };
      var fallback = function () {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        document.body.removeChild(ta);
        if (ok) done();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
    });
  });

  // The skyline: a hairline city resting on the footer rule
  var footer = document.querySelector('footer');
  if (footer) {
    var seed = 8600;
    var rand = function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    var W = 1200, H = 150, NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
    svg.innerHTML = '<defs><linearGradient id="skyline-fill" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#0E2240" stop-opacity="0.9"/>' +
      '<stop offset="1" stop-color="#050C18" stop-opacity="0.95"/></linearGradient></defs>';
    var wins = [];
    var el = function (name, attrs) {
      var n = document.createElementNS(NS, name);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      svg.appendChild(n);
      return n;
    };
    var x = 0;
    while (x < W) {
      var w, h, landmark = x > 640 && x < 760 && !svg.querySelector('.beacon');
      if (landmark) { w = 48; h = 128; } else { w = 30 + Math.floor(rand() * 56); h = 36 + Math.floor(rand() * 78); }
      w = Math.min(w, W - x);
      var y = H - h;
      el('rect', { x: x + 0.5, y: y + 0.5, width: w - 1, height: h, 'class': 'bldg' });
      if (landmark) {
        el('line', { x1: x + w / 2, y1: y, x2: x + w / 2, y2: y - 16, stroke: 'rgba(201,165,76,.45)', 'stroke-width': 1 });
        el('circle', { cx: x + w / 2, cy: y - 17, r: 1.8, 'class': 'beacon' });
      }
      for (var wy = y + 10; wy < H - 10; wy += 11) {
        for (var wx = x + 7; wx < x + w - 9; wx += 9) {
          wins.push(el('rect', { x: wx, y: wy, width: 3, height: 5, 'class': 'win' }));
        }
      }
      x += w + Math.floor(rand() * 5);
    }
    var sky = document.createElement('div');
    sky.className = 'skyline';
    sky.setAttribute('aria-hidden', 'true');
    sky.appendChild(svg);
    footer.parentNode.insertBefore(sky, footer);

    var lightUp = function () {
      sky.classList.add('on');
      wins.forEach(function (win) {
        if (rand() < 0.28) {
          if (reduceMotion) { win.classList.add('lit'); return; }
          setTimeout(function () { win.classList.add('lit'); }, 200 + rand() * 2600);
        }
      });
      if (reduceMotion) return;
      // Late night downtown: every few seconds one window changes
      setInterval(function () {
        if (document.hidden) return;
        wins[Math.floor(rand() * wins.length)].classList.toggle('lit');
      }, 2600);
    };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { io.disconnect(); lightUp(); }
      }, { threshold: 0.4 });
      io.observe(sky);
    } else {
      lightUp();
    }
  }

  layout();

  // Active cell follows the cursor (mouse/trackpad only)
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var lastC = -1, lastR = -1, mx = 0, my = 0, queued = false, overPane = false;
  var PANES = '.experience-card, .exp-ledger, .tombstone, .card, .research-card, .research-process, .scored-call, .coverage, .analyst-card, .skills-card, .education-block, #contact, .navbar, .featured-report, .hero-banner, .contact-box, .modal, button, a';

  // Where the sheet really starts on the page. On some pages the first
  // section's top margin pushes <body> (and the sheet inside it) down, so the
  // cursor math can't assume the sheet starts at the top of the document.
  function sheetX() { return sheet.getBoundingClientRect().left + window.scrollX; }
  function sheetY() { return sheet.getBoundingClientRect().top + window.scrollY; }

  function paint() {
    queued = false;
    if (window.innerWidth <= 1100) return;
    var c = Math.floor((mx - sheetX() - gutter) / cellW);
    var r = Math.floor((my + window.scrollY - sheetY() - top) / cellH);
    if (c < 0 || r < 0 || overPane) { sheet.classList.remove('cursor-on'); return; }
    sheet.classList.add('cursor-on');
    if (c === lastC && r === lastR) return;
    cursor.style.transform = 'translate(' + (gutter + c * cellW) + 'px,' + (top + r * cellH) + 'px)';
    if (colSpans[lastC]) colSpans[lastC].classList.remove('on');
    if (rowSpans[lastR]) rowSpans[lastR].classList.remove('on');
    if (colSpans[c]) colSpans[c].classList.add('on');
    if (rowSpans[r]) rowSpans[r].classList.add('on');
    lastC = c; lastR = r;
  }

  function queue(e) {
    if (e) {
      mx = e.clientX; my = e.clientY;
      overPane = !!(e.target && e.target.closest && e.target.closest(PANES));
    }
    if (!queued) { queued = true; requestAnimationFrame(paint); }
  }

  window.addEventListener('mousemove', queue, { passive: true });
  window.addEventListener('scroll', function () { queue(); }, { passive: true });
  document.addEventListener('mouseleave', function () { sheet.classList.remove('cursor-on'); });

  // ── The ghost analyst ────────────────────────────────────────────────
  // Every so often, someone types a formula into an empty cell you can see.
  // It rarely goes well. Desktop only; never under text or a pane.
  var typer = document.createElement('div');
  typer.className = 'sheet-typer';
  typer.innerHTML = '<span class="st-text"></span><span class="st-caret"></span>';
  sheet.appendChild(typer);
  var tText = typer.querySelector('.st-text');

  var GAGS = [
    // The eternal lookup debate
    [['type', '=VLOOKUP(A2,B:C,2,FALSE'], ['wait', 900], ['erase', 22], ['type', 'INDEX(MATCH('], ['wait', 1000],
     ['erase', 12], ['type', 'XLOOKUP(A2,B:B,C:C)'], ['wait', 500], ['enter', '$22.29']],
    // Terminal growth, everyone's favorite dial
    [['type', '=DCF(wacc, g: 7%'], ['wait', 1200], ['erase', 2], ['wait', 500], ['type', '5%'], ['wait', 900],
     ['erase', 2], ['type', '2.5%)'], ['wait', 400], ['enter', '$137']],
    // A method you can't argue with
    [['type', '=IF(thesis_right, post_mortem, post_mortem)'], ['wait', 500], ['enter', 'post_mortem']],
    // Fuel
    [['type', '=AVERAGE(coffee)'], ['wait', 400], ['enter', '#DIV/0!', 'err']],
    // Everyone has done this once
    [['type', '=SELF*(1+growth)'], ['wait', 400], ['enter', 'Circular reference', 'err']],
    [['type', '=SUM(D4:D19'], ['wait', 300], ['type', ')'], ['enter', '#REF!', 'err'], ['wait', 1400], ['undo']],

    // ── DCF mistakes ──
    // Growth equal to the discount rate
    [['type', '=TERMINAL_VALUE(wacc: 6%, g: 6%)'], ['wait', 500], ['enter', '\u221E'], ['enter', 'price target: \u221E']],
    // Where the value really comes from
    [['type', '=TerminalValue/EV'], ['wait', 500], ['enter', '94%'], ['enter', 'the other 6% took three weeks']],
    // Enterprise value is not equity value
    [['type', '=EV/shares'], ['wait', 400], ['enter', '$212'], ['undo'], ['wait', 500],
     ['type', '=(EV-net_debt)/shares'], ['wait', 400], ['enter', '$38']],
    // Units
    [['type', '=price_target'], ['wait', 400], ['enter', '$41,000,000'], ['enter', 'ah. in thousands.']],
    // Working backwards
    [['type', '=GOALSEEK(upside, 20%, wacc)'], ['wait', 600], ['enter', 'wacc = 4.1%'], ['enter', 'seems fair']],
    // The hockey stick
    [['type', '=FORECAST(flat, flat, flat)'], ['wait', 500], ['enter', 'up and to the right']],
    // Choosing a beta
    [['type', '=AVERAGE(betas'], ['wait', 900], ['type', '_I_like)'], ['wait', 400], ['enter', '1.00']],
    // The sensitivity table
    [['type', '=RANGE(sensitivity_table)'], ['wait', 500], ['enter', '$12 to $340'], ['enter', 'high conviction']],

    // ── Accounting ──
    [['type', '=Assets-Liabilities-Equity'], ['wait', 400], ['enter', '4', 'err'], ['undo'], ['wait', 600],
     ['type', '=Assets-Liabilities-Equity'], ['wait', 400], ['enter', '0'], ['enter', 'nobody touch anything']],
    [['type', '=COUNTIF(years, "one-time charge")'], ['wait', 500], ['enter', '5 of 5']],

    // ── Everyday spreadsheet life ──
    // Everything is a date
    [['type', '1/2'], ['wait', 500], ['enter', '2-Jan']],
    [['type', '=COUNTIF(files, "*FINAL*")'], ['wait', 500], ['enter', '14']],
    // From the About section
    [['type', '=IF(popcorn="free", "why?", "enjoy")'], ['wait', 500], ['enter', 'why?']],
    // Excel really does return this
    [['type', '=VALUE("trust me")'], ['wait', 500], ['enter', '#VALUE!', 'err']],
    [['type', '=AUTHOR(hardcoded_number)'], ['wait', 600], ['enter', 'you, 11:52 PM']],
    [['type', '=NPV(10%, one_more_tweak)'], ['wait', 500], ['enter', 'negative']]
  ];
  var gagOrder = GAGS.map(function (_, i) { return i; }).sort(function () { return Math.random() - 0.5; });
  var gagIdx = 0, typing = false;
  var FREE = 'html, body, section, header, main, .container, .hero-container, .hero-background, .geometric-accent, .bg-accent-layer, .hairline-divider';

  function cellFree(x, y) {
    var el = document.elementFromPoint(x, y);
    return !el || (el.matches(FREE) && !el.closest(PANES));
  }

  function findCell() {
    var navH = nav ? nav.offsetHeight : 70;
    var ox = sheetX(), oy = sheetY();
    var maxC = Math.floor((window.innerWidth - ox - gutter) / cellW) - 3;
    var minR = Math.max(0, Math.ceil((window.scrollY + navH + 40 - oy - top) / cellH));
    var maxR = Math.floor((window.scrollY + window.innerHeight - 40 - oy - top) / cellH) - 1;
    if (maxC < 0 || maxR < minR) return null;
    for (var tries = 0; tries < 60; tries++) {
      var c = Math.floor(Math.random() * (maxC + 1));
      var r = minR + Math.floor(Math.random() * (maxR - minR + 1));
      var x0 = ox + gutter + c * cellW, yTop = oy + top + r * cellH - window.scrollY;
      var ok = true;
      // the cell and the two to its right (formulas spill), sampled at 3 heights
      for (var dx = 6; dx < cellW * 3 && ok; dx += 22) {
        for (var dy = 4; dy <= cellH - 4 && ok; dy += (cellH - 8) / 2) {
          if (!cellFree(x0 + dx, yTop + dy)) ok = false;
        }
      }
      if (ok) return { c: c, r: r };
    }
    return null;
  }

  function play() {
    if (typing || document.hidden || window.innerWidth <= 1100) return schedule();
    var spot = findCell();
    if (!spot) return schedule(6000);
    typing = true;
    var gag = GAGS[gagOrder[gagIdx++ % gagOrder.length]];
    var here = colName(spot.c) + (spot.r + 1);
    typer.style.transform = 'translate(' + (gutter + spot.c * cellW) + 'px,' + (top + spot.r * cellH) + 'px)';
    typer.className = 'sheet-typer on editing';
    tText.textContent = '';
    var formula = '', step = 0;

    function next() {
      if (step >= gag.length) return finish();
      var op = gag[step++];
      if (op[0] === 'type') {
        var s = op[1].replace('SELF', here), i = 0;
        typer.className = 'sheet-typer on editing';
        (function key() {
          if (i >= s.length) return next();
          formula += s.charAt(i++);
          tText.textContent = formula;
          setTimeout(key, 55 + Math.random() * 110 + (Math.random() < 0.08 ? 350 : 0));
        })();
      } else if (op[0] === 'erase') {
        var n = op[1];
        (function del() {
          if (n-- <= 0) return next();
          formula = formula.slice(0, -1);
          tText.textContent = formula;
          setTimeout(del, 40);
        })();
      } else if (op[0] === 'wait') {
        setTimeout(next, op[1]);
      } else if (op[0] === 'enter') {
        typer.className = 'sheet-typer on' + (op[2] ? ' err' : '');
        tText.textContent = op[1];
        setTimeout(next, 2600);
      } else if (op[0] === 'undo') {
        formula = '';
        tText.textContent = '';
        typer.className = 'sheet-typer on';
        setTimeout(next, 300);
      }
    }

    function finish() {
      typer.classList.remove('on');
      setTimeout(function () { typing = false; schedule(); }, 800);
    }
    next();
  }

  function schedule(ms) {
    setTimeout(play, ms || 22000 + Math.random() * 16000);
  }
  schedule(7000);
})();

/* Phones: Excel-style sheet tabs along the bottom, plus folding of the
   three longest blocks (Kenvue steps, the lead role, the bio). Desktop is untouched. */
(function () {
  var PHONE = window.matchMedia('(max-width: 760px)');
  var defs = [
    ['research', 'Research'], ['experience', 'Experience'], ['about', 'About'],
    ['projects', 'Projects'], ['articles', 'Writing'], ['awards', 'Awards'],
    ['volunteer', 'Leadership'], ['contact', 'Contact']
  ];
  var items = [];
  defs.forEach(function (d) {
    var el = document.getElementById(d[0]);
    if (el) items.push({ id: d[0], label: d[1], el: el });
  });

  /* ── Sheet tabs ── */
  if (items.length >= 4) {
    var bar = document.createElement('nav');
    bar.className = 'sheet-tabs';
    bar.setAttribute('aria-label', 'Jump to a section');
    var strip = document.createElement('div');
    strip.className = 'st-strip';
    items.forEach(function (it) {
      var a = document.createElement('a');
      a.href = '#' + it.id;
      a.textContent = it.label;
      a.addEventListener('click', function (e) {
        e.preventDefault();
        // script.js also binds every #anchor; this tab handles its own scroll
        e.stopImmediatePropagation();
        var cols = document.querySelector('.sheet-cols');
        var navEl = document.querySelector('.navbar');
        var offset = 0;
        if (cols && getComputedStyle(cols).display !== 'none') offset = cols.getBoundingClientRect().bottom;
        else if (navEl) offset = navEl.getBoundingClientRect().bottom;
        var y = it.el.getBoundingClientRect().top + window.pageYOffset - offset + 4;
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
        if (history.replaceState) history.replaceState(null, '', '#' + it.id);
      });
      it.tab = a;
      strip.appendChild(a);
    });
    bar.appendChild(strip);
    document.body.appendChild(bar);

    var current = null, ticking = false;
    function update() {
      ticking = false;
      if (!PHONE.matches) return;
      var vh = window.innerHeight;
      var first = items[0].el.getBoundingClientRect().top;
      bar.classList.toggle('show', first < vh * 0.75);
      var line = vh * 0.35, active = null;
      items.forEach(function (it) {
        if (it.el.getBoundingClientRect().top <= line) active = it;
      });
      if (active !== current) {
        if (current) { current.tab.classList.remove('on'); current.tab.removeAttribute('aria-current'); }
        current = active;
        if (current) {
          current.tab.classList.add('on');
          current.tab.setAttribute('aria-current', 'true');
          var left = current.tab.offsetLeft - (strip.clientWidth - current.tab.offsetWidth) / 2;
          strip.scrollLeft = Math.max(0, left);
        }
      }
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  if (!PHONE.matches) return;

  /* ── Kenvue: step titles stay, tap a step for its detail ── */
  var steps = document.querySelector('.sc-steps');
  if (steps) {
    steps.classList.add('sc-fold');
    Array.prototype.forEach.call(steps.children, function (li) {
      li.setAttribute('role', 'button');
      li.setAttribute('tabindex', '0');
      li.setAttribute('aria-expanded', 'false');
      function toggle(e) {
        if (e.target.closest('a')) return;
        var open = li.classList.toggle('is-open');
        li.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      li.addEventListener('click', toggle);
      li.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); }
      });
    });
  }

  /* ── Experience: every role starts closed on phones ── */
  var lead = document.querySelector('.exp-row-lead[open]');
  if (lead) lead.removeAttribute('open');

  /* ── Bio: first two paragraphs, then "read the rest" ── */
  var bio = document.querySelector('.about-text .bio');
  if (bio && bio.querySelectorAll('p').length > 2) {
    bio.classList.add('is-folded');
    var more = document.createElement('button');
    more.type = 'button';
    more.className = 'bio-more';
    more.setAttribute('aria-expanded', 'false');
    more.innerHTML = 'Read the rest of my story <span aria-hidden="true">&darr;</span>';
    more.addEventListener('click', function () {
      bio.classList.remove('is-folded');
      more.remove();
    });
    bio.parentNode.insertBefore(more, bio.nextSibling);
  }
})();
