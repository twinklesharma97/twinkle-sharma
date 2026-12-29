(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Playground slider (free drag with inertia) ---------- */
  var wrap = $('.pgwrap'), track = $('.pgtrack');
  var cur = document.createElement('div');
  cur.className = 'pgcur';
  cur.innerHTML = '<span class="l">&#8249;</span><b></b><span class="r">&#8250;</span>';
  document.body.appendChild(cur);

  var pgX = 0, pgRaf = 0, drag = null;
  function maxX() {
    var n = $$('.pgslide', track).length, S = 440, G = 40;
    return Math.max(0, n * S + (n - 1) * G - wrap.clientWidth);
  }
  function setX(x) { track.style.transform = 'translateX(' + (-x) + 'px)'; }
  function clampX() { pgX = Math.min(Math.max(pgX, 0), maxX()); setX(pgX); }
  window.addEventListener('resize', clampX);

  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var over = e.target && e.target.closest && e.target.closest('.pgwrap');
    cur.classList.toggle('on', !!over || !!drag);
    cur.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
  }, { passive: true });

  document.addEventListener('pointerdown', function (e) {
    var w = e.target && e.target.closest && e.target.closest('.pgwrap');
    if (!w || (e.pointerType === 'mouse' && e.button !== 0)) return;
    var stopped = false;
    if (pgRaf) { cancelAnimationFrame(pgRaf); pgRaf = 0; track.style.transition = 'none'; stopped = true; }
    var bx = pgX;
    try { bx = -new DOMMatrix(getComputedStyle(track).transform).m41; } catch (_) {}
    drag = { x0: e.clientX, y0: e.clientY, base: bx, id: e.pointerId, on: false, stopped: stopped, x: bx, lx: e.clientX, lt: performance.now(), vx: 0 };
  });

  document.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x0;
    if (!drag.on) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - drag.y0)) return;
      drag.on = true; cur.classList.add('drag'); track.style.transition = 'none'; wrap.classList.add('dragging');
      try { wrap.setPointerCapture(e.pointerId); } catch (_) {}
    }
    var now = performance.now(), dt = Math.max(now - drag.lt, 1);
    drag.vx = drag.vx * 0.7 + ((drag.lx - e.clientX) / dt) * 0.3;
    drag.lx = e.clientX; drag.lt = now;
    var mx = maxX(), x = drag.base - dx;
    if (x < 0) x = x / 3;
    if (x > mx) x = mx + (x - mx) / 3;
    drag.x = x;
    setX(x);
  }, { passive: true });

  function endDrag() {
    if (!drag) return;
    var d = drag; drag = null;
    cur.classList.remove('drag');
    if (!d.on) {
      if (d.stopped) { track.style.transition = ''; pgX = Math.min(Math.max(d.base, 0), maxX()); }
      return;
    }
    wrap.classList.remove('dragging');
    var mx = maxX(), x = d.x, v = Math.max(Math.min(d.vx, 3), -3) * 16;
    function finish() { pgRaf = 0; pgX = Math.min(Math.max(x, 0), mx); track.style.transition = ''; }
    function tick() {
      if (x < 0 || x > mx) {
        var edge = x < 0 ? 0 : mx;
        x += (edge - x) * 0.18; v = 0;
        if (Math.abs(edge - x) < 0.5) { x = edge; setX(x); return finish(); }
      } else {
        x += v; v *= 0.94;
        if (x < 0 || x > mx) v *= 0.3;
        if (Math.abs(v) < 0.15 && x >= 0 && x <= mx) { setX(x); return finish(); }
      }
      setX(x);
      pgRaf = requestAnimationFrame(tick);
    }
    pgRaf = requestAnimationFrame(tick);
  }
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);

  /* ---------- Card hover glow follows the cursor ---------- */
  document.addEventListener('pointermove', function (e) {
    var c = e.target && e.target.closest && e.target.closest('.cscard');
    if (!c) return;
    var r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* ---------- Side menu: scroll spy, smooth scroll, stop above the night scene ---------- */
  var menu = $('#sidemenu'), night = $('#night');
  var secs = ['work', 'playground', 'about'], active = 'work';
  function setActive(id) {
    active = id;
    $$('.sm', menu).forEach(function (a) { a.setAttribute('aria-current', a.dataset.sec === id ? 'true' : 'false'); });
  }
  function stopAtNight() {
    var h = menu.offsetHeight, bottom = window.innerHeight / 2 + h / 2;
    menu.style.translate = '0 ' + Math.min(0, night.getBoundingClientRect().top - bottom - 24) + 'px';
  }
  window.addEventListener('resize', stopAtNight);
  window.addEventListener('scroll', function () {
    stopAtNight();
    var c = 'work';
    secs.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) c = id;
    });
    if (c !== active) setActive(c);
  }, { passive: true });
  setTimeout(stopAtNight, 0);
  $$('.sm', menu).forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var t = document.getElementById(a.dataset.sec);
      if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActive(a.dataset.sec);
    });
  });

  /* ---------- Case study popup ---------- */
  var bg = $('#sheetbg'), sheet = $('#sheet'), body = $('#csbody'), navList = $('#csnavlist');
  var CS = {
    a: { title: 'Hexa', secs: [['overview', 'Overview'], ['problem', 'Problem'], ['research', 'Research'], ['users', 'Who it is for'], ['decisions', 'Key decisions'], ['experience', 'Experience'], ['visual', 'Visual design'], ['outcome', 'Outcome']] },
    e: { title: 'Tenzora', secs: [['overview', 'Overview'], ['screen', 'On the screen'], ['closeups', 'Close-ups']] }
  };
  var order = ['a', 'e'], openId = null, sheetSec = 'overview', closing = false;

  function renderNav() {
    navList.innerHTML = '';
    CS[openId].secs.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sm smb';
      b.setAttribute('aria-current', s[0] === sheetSec ? 'true' : 'false');
      b.innerHTML = '<span class="tick" aria-hidden="true"></span>' + s[1];
      b.addEventListener('click', function () {
        var el = document.getElementById('cs-' + s[0]);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setSec(s[0]);
      });
      navList.appendChild(b);
    });
  }
  function setSec(id) {
    sheetSec = id;
    $$('.smb', navList).forEach(function (b, i) { b.setAttribute('aria-current', CS[openId].secs[i][0] === id ? 'true' : 'false'); });
  }
  function fill(id) {
    openId = id; sheetSec = 'overview';
    $('#cstitle').textContent = CS[id].title;
    sheet.setAttribute('aria-label', CS[id].title);
    body.innerHTML = '';
    body.appendChild($('#tpl-' + id).content.cloneNode(true));
    renderNav();
  }
  function setFull(f) { sheet.classList.toggle('full', f); }
  function openSheet(id) {
    closing = false; bg.classList.remove('closing');
    fill(id); setFull(false);
    sheet.style.removeProperty('--dy'); sheet.scrollTop = 0;
    bg.hidden = false;
    menu.style.opacity = '0'; menu.style.pointerEvents = 'none';
    $('#grab').focus({ preventScroll: true });
  }
  function closeSheet() {
    if (closing || bg.hidden) return;
    closing = true; bg.classList.add('closing');
    setTimeout(function () {
      bg.hidden = true; bg.classList.remove('closing'); closing = false; openId = null;
      setFull(false); sheet.style.removeProperty('--dy');
      menu.style.opacity = ''; menu.style.pointerEvents = '';
    }, 350);
  }
  $$('[data-open]').forEach(function (b) { b.addEventListener('click', function () { openSheet(b.dataset.open); }); });
  bg.addEventListener('click', function (e) { if (e.target === bg) closeSheet(); });
  function goNext() {
    sheet.scrollTop = 0;
    fill(order[(order.indexOf(openId) + 1) % order.length]);
    setFull(false);
  }
  ['#csback', '#csback2'].forEach(function (s) { $(s).addEventListener('click', closeSheet); });
  ['#csnext', '#csnext2'].forEach(function (s) { $(s).addEventListener('click', goNext); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !bg.hidden) closeSheet(); });

  sheet.addEventListener('scroll', function () {
    var t = sheet.scrollTop;
    var full = sheet.classList.contains('full');
    if (!full && t > 120) setFull(true);
    else if (full && t <= 4) setFull(false);
    var top = sheet.getBoundingClientRect().top, c = 'overview';
    CS[openId].secs.forEach(function (s) {
      var el = document.getElementById('cs-' + s[0]);
      if (el && el.getBoundingClientRect().top - top < sheet.clientHeight * 0.35) c = s[0];
    });
    if (c !== sheetSec) setSec(c);
  });

  /* drag the handle down to close */
  var grab = $('#grab'), ds = null, dy = 0, dragged = false;
  grab.addEventListener('pointerdown', function (e) {
    ds = e.clientY; dy = 0; dragged = false;
    try { grab.setPointerCapture(e.pointerId); } catch (_) {}
    sheet.setAttribute('data-drag', '1');
  });
  grab.addEventListener('pointermove', function (e) {
    if (ds == null) return;
    dy = Math.max(0, e.clientY - ds);
    if (dy > 5) dragged = true;
    sheet.style.setProperty('--dy', dy + 'px');
  });
  function grabUp() {
    if (ds == null) return;
    ds = null;
    sheet.removeAttribute('data-drag');
    if (dy > 120) closeSheet(); else sheet.style.setProperty('--dy', '0px');
  }
  grab.addEventListener('pointerup', grabUp);
  grab.addEventListener('pointercancel', grabUp);
  grab.addEventListener('click', function () { if (dragged) { dragged = false; return; } closeSheet(); });
})();
