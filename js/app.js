/* PIO Overwatch · app.js · loaded in order by index.html (core, views, events, documents, data, app). */
/* ---------- update prompt ----------
   An app left open keeps running the version it loaded. version.json (published with each update) holds the
   newest version and a few lines on what changed. When it differs from this page's APP_VER, a card offers
   a refresh. Checked when the app comes back to the front and every 10 minutes. Keep APP_VER, version.json
   and the cache name in sw.js the same when publishing. */
var APP_VER = 'v158';
(function(){
  var shown = null, last = 0;
  function check(force){
    if (!force && Date.now() - last < 60000) return; last = Date.now();
    if (!window.fetch || location.protocol === 'file:') return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).then(function(v){
      if (!v || !v.ver) return;
      // just updated: say what changed, once per version on this device
      if (v.ver === APP_VER){ var seen = null; try { seen = localStorage.getItem('pio_seen_ver'); } catch(e){}
        if (seen !== APP_VER && shown !== APP_VER && (v.notes || []).length){ shown = APP_VER; lSet('pio_seen_ver', APP_VER); showDone(v); } return; }
      if (v.ver === shown) return;
      try { if (sessionStorage.getItem('pio_upd_later') === v.ver) return; } catch(e){}
      shown = v.ver; showUpdate(v);
    }).catch(function(){});
  }
  function showUpdate(v, done){
    var old = document.getElementById('upd'); if (old){ if (old._bye) old._bye(); else old.remove(); }
    var notes = (v.notes || []).slice(0, 5);
    var el = document.createElement('div'); el.id = 'upd'; el.className = 'upd-scrim';
    var back = document.activeElement, appEl = document.getElementById('app'), wasInert = appEl ? appEl.inert : false;
    el.innerHTML = '<section class="upd" role="dialog" aria-modal="true" aria-labelledby="updT"><div class="upd-h">' + (done ? ic('check') + '<div><b id="updT">You’re up to date</b><span>Here’s what changed in this version.</span></div></div>' : ic('refresh') + '<div><b id="updT">Update ready</b><span>Refresh to get the newest version.</span></div></div>') +
      (notes.length ? '<div class="upd-new"><div class="upd-k">What’s new</div><ul>' + notes.map(function(n){ return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<div class="upd-f">' + (done ? '<button type="button" class="btn btn-primary btn-sm" data-upd="ok">Got it</button>' : '<button type="button" class="btn btn-ghost btn-sm" data-upd="later">Later</button><button type="button" class="btn btn-primary btn-sm" data-upd="go">' + ic('refresh') + 'Refresh now</button>') + '</div></section>';
    document.body.appendChild(el); document.body.classList.add('locked'); if (appEl) appEl.inert = true;
    el.querySelector('.upd-f .btn-primary').focus();
    var cleanup = function(){ document.removeEventListener('keydown', keys, true); if (appEl) appEl.inert = wasInert; el.remove(); if (!document.querySelector('#modal .scrim')) document.body.classList.remove('locked'); };
    el._bye = cleanup;
    var later = function(){ if (!done) try { sessionStorage.setItem('pio_upd_later', v.ver); } catch(e){}
      el.classList.add('out'); document.removeEventListener('keydown', keys, true);
      setTimeout(function(){ cleanup(); if (back && document.body.contains(back)) back.focus(); }, 200); };
    // Esc = Later; Tab stays inside the two buttons
    var keys = function(ev){
      if (ev.key === 'Escape'){ ev.stopPropagation(); ev.preventDefault(); later(); }
      else if (ev.key === 'Tab'){ var bs = el.querySelectorAll('button:not(:disabled)'), f = bs[0], l = bs[bs.length - 1];
        if (ev.shiftKey && document.activeElement === f){ ev.preventDefault(); l.focus(); } else if (!ev.shiftKey && document.activeElement === l){ ev.preventDefault(); f.focus(); } }
    };
    document.addEventListener('keydown', keys, true);
    el.addEventListener('click', function(ev){
      if (ev.target === el){ later(); return; }          // a tap on the dimmed backdrop counts as Later
      var b = ev.target.closest('[data-upd]'); if (!b) return;
      if (b.dataset.upd !== 'go'){ later(); return; }
      b.disabled = true; b.lastChild.textContent = 'Refreshing…'; reloadWhenSaved();
    });
  }
  /* after updating: a quiet card in the lower right that fades out after 5 seconds
     (it waits while the pointer is on it or it has keyboard focus, so it can be read) */
  function showDone(v, n){
    // live app: wait (up to 2 minutes) for sign-in so the alerts ask can show
    if (typeof LIVE !== 'undefined' && LIVE && !(window.S && S.me) && (n || 0) < 120){ setTimeout(function(){ showDone(v, (n || 0) + 1); }, 1000); return; }
    var ask = typeof pushAskHtml === 'function' ? pushAskHtml() : '';
    var notes = (v.notes || []).slice(0, 5), el = document.createElement('section');
    el.className = 'upd-done'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<div class="upd-h">' + ic('check') + '<div><b>You’re up to date</b><span>What’s new in this version:</span></div>' +
      '<button type="button" class="icon-btn" aria-label="Close">' + ic('x') + '</button></div>' +
      '<ul>' + notes.map(function(n){ return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' + ask + (ask ? '' : '<i class="upd-timer" aria-hidden="true"></i>');
    document.body.appendChild(el);
    var t = null, gone = false, bar = el.querySelector('.upd-timer');
    var bye = function(){ if (gone) return; gone = true; el.classList.add('out'); setTimeout(function(){ el.remove(); }, 260); };
    if (ask){ el.querySelector('.icon-btn').addEventListener('click', bye); el.addEventListener('click', function(ev){ if (ev.target.closest('[data-act="notifOn"]')) setTimeout(bye, 300); }); return; }
    var run = function(){ clearTimeout(t); bar.classList.remove('hold'); void bar.offsetWidth; bar.classList.add('go'); t = setTimeout(bye, 5000); };
    var hold = function(){ clearTimeout(t); bar.classList.remove('go'); bar.classList.add('hold'); };
    el.addEventListener('pointerenter', hold); el.addEventListener('pointerleave', function(){ if (!el.contains(document.activeElement)) run(); });
    el.addEventListener('focusin', hold); el.addEventListener('focusout', function(ev){ if (!el.contains(ev.relatedTarget)) run(); });
    el.querySelector('.icon-btn').addEventListener('click', bye);
    run();
  }
  // never throw away a change that is still being saved
  function reloadWhenSaved(){
    if (typeof Q !== 'undefined' && Q && (Q.busy || (Q.ops && Q.ops.length))){ setTimeout(reloadWhenSaved, 500); return; }
    location.reload();
  }
  window.addEventListener('focus', function(){ check(); });
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) check(); });
  setInterval(function(){ if (!document.hidden) check(true); }, 10 * 60000);
  setTimeout(function(){ check(true); }, 4000);
  window.pioCheckUpdate = function(){ last = 0; check(true); };
})();

/* Installable app: cache the page shell so it opens fast and works as a home-screen app. */
if ('serviceWorker' in navigator && (window.isSecureContext || location.protocol === 'https:')) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function(r){ r.update(); }).catch(function(){});

/* ---------- boot ----------
   A remembered device shows its last data instantly, then refreshes in the background. */
/* Dismiss the splash as soon as the first render finishes instead of blocking for 2 seconds */
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hideSplash = function(){
    var s = document.getElementById('splash'), app = document.getElementById('app'); if (!s) return;
    if (reduce || !app){ s.remove(); return; }
    s.classList.add('out');
    setTimeout(function(){ s.remove(); }, 220);
  };
  if (typeof render === 'function'){
    var R0 = render, once = false;
    render = function(){ R0.apply(this, arguments); if (!once){ once = true; requestAnimationFrame(hideSplash); } };
  }
  setTimeout(hideSplash, reduce ? 100 : 1200);
})();

/* =====================================================================
   v42: search, phone Back button and page links, accessibility fixes,
   dispatch orders for events near the Capitol within office hours
   ===================================================================== */

/* ---------- every page has its own link; the phone's Back button works ---------- */
var NAV = { init: false, fromPop: false };
function navViews(){ return navItems().map(function(x){ return x[0]; }).concat(['log', 'records', 'inventory']); }
function navSync(){
  if (!S.me || typeof NAV === 'undefined' || !NAV) return;
  var h = '#' + S.view;
  if (!NAV.init){
    NAV.init = true;
    var want = location.hash.slice(1);
    // the first page opened sits on top of Home, so Back goes Home before it leaves the app
    var home = navItems()[0][0];
    var moved = !!(want && want !== S.view && navViews().indexOf(want) >= 0);
    if (moved){ S.view = want; h = '#' + want; }
    if (S.view !== home){ history.replaceState({ v: home }, '', '#' + home); history.pushState({ v: S.view }, '', h); }
    else history.replaceState({ v: S.view }, '', h);
    if (moved) render();
    return;
  }
  if (NAV.fromPop){ NAV.fromPop = false; return; }
  if (location.hash !== h){
    history.pushState({ v: S.view }, '', h);
    var m = document.getElementById('main'); if (m) m.focus({ preventScroll: true });   // screen readers start at the new page
  }
}
window.addEventListener('popstate', function(){
  if (!S.me) return;
  if (NAV_M.ignore){ NAV_M.ignore = false; return; }       // the step of a window closed with X or Cancel
  if (document.querySelector('#modal .scrim')){            // Back closes an open window first
    var back = !document.querySelector('#modal .modal.day-wide') && NAV_M.dayUnder;
    NAV_M.popping = true; closeModal(); NAV_M.popping = false; NAV_M.on = false;
    if (back){ dayPop(back); }                              // a window opened from a day goes back to that day
    return;
  }
  var v = location.hash.slice(1);
  if (v && v !== S.view && navViews().indexOf(v) >= 0){ NAV.fromPop = true; S.view = v; S.selDay = null; render(); window.scrollTo(0, 0); }
});

/* ---------- accessibility fixes applied to every page ---------- */
function a11yFix(root){
  root.querySelectorAll('th').forEach(function(th){ if (!th.textContent.trim() && !th.children.length) th.innerHTML = '<span class="sr-only">Actions</span>'; });
  root.querySelectorAll('.table-wrap').forEach(function(w){
    if (w.hasAttribute('tabindex')) return;
    var h = w.closest('.panel'), t = h && h.querySelector('h2');
    w.setAttribute('tabindex', '0'); w.setAttribute('role', 'region'); w.setAttribute('aria-label', (t ? t.textContent.trim() : 'Table') + ' (scrolls sideways)');
  });
  root.querySelectorAll('.lgscroll').forEach(function(w){ if (!w.hasAttribute('tabindex')){ w.setAttribute('tabindex', '0'); w.setAttribute('role', 'region'); w.setAttribute('aria-label', 'Legend (scrolls sideways)'); } });
}

/* ---------- search everything (top bar, or press / ) ---------- */
function searchModal(){
  modal('Search', '<div class="field"><label for="sq" class="sr-only">Search</label><input class="input" id="sq" type="search" autocomplete="off" placeholder="Name, event, place, TO number, date…" aria-describedby="sqh" aria-controls="sres"><span class="hint" id="sqh">Staff, events, travel orders, TEVs, offsets and leaves. Press Enter to open the first result. Open search any time with / or Ctrl K.</span></div><div id="sres" role="region" aria-live="polite"></div>', '', '');
  setTimeout(function(){ var i = document.getElementById('sq'); if (i) i.focus(); }, 30);
  searchRun('');
}
/* pages search can open, with the words people might use for them */
var PAGE_WORDS = { pub: 'bantayog publication newsletter articles news editorial board vote score lineup', tasks: 'tasks to do work assignment graphic design pubmat caption writing layout report accomplishment summary', dashboard: 'home start overview', calendar: 'events schedule dispatch day', travel: 'travel orders to trips print', log: 'offset offsets log earn overtime', leaves: 'leave vacation sick wellness', tev: 'tev reimbursement claim cheque', monthly: 'monthly report summary', records: 'records history list entries', approvals: 'review approve pending requests', staff: 'staff people accounts pin days field office', settings: 'settings holidays backup rules', inventory: 'equipment camera gear inventory' };
function searchPages(){ var seen = {}; return navItems().concat(isAdmin() ? [['log', 'plus', 'Log offset'], ['approvals', 'check', 'Approvals']] : []).filter(function(n){ if (seen[n[0]]) return false; seen[n[0]] = 1; return true; }); }
function sNorm(s){ return String(s || '').toLowerCase(); }
function searchRun(q){
  var box = document.getElementById('sres'); if (!box) return;
  var words = sNorm(q).split(/\s+/).filter(Boolean);
  // nothing typed yet: every page, one tap away
  if (!words.length){ box.innerHTML = '<div class="label" style="margin-top:12px">Go to</div><div class="s-pages">' + searchPages().map(function(p){ return '<button type="button" class="chip" data-go="' + p[0] + '">' + ic(p[1]) + esc(p[2]) + '</button>'; }).join('') + '</div>'; return; }
  function hit(text){ text = sNorm(text); return words.every(function(w){ return text.indexOf(w) >= 0; }); }
  var long = { month:'long', day:'numeric', year:'numeric' }, groups = [], adm = isAdmin();
  var pg = searchPages().filter(function(p){ return hit(p[2] + ' ' + (PAGE_WORDS[p[0]] || '')); });
  if (pg.length) groups.push(['Pages', pg.map(function(p){ return { a: 'data-go="' + p[0] + '"', ic: p[1], t: p[2], m: 'Open this page' }; })]);
  var ppl = S.users.filter(function(u){ return hit(u.name + ' ' + u.username + ' ' + (u.empType || '') + ' ' + (u.position || '')); }).slice(0, 5);
  if (ppl.length) groups.push(['Staff', ppl.map(function(u){ return { a: adm || u.username === S.me.username ? 'data-person="' + esc(u.username) + '"' : 'data-go="calendar"', ic: 'users', t: u.name, m: (u.empType || '') + (u.active === false ? ' · inactive' : '') }; })]);
  var evs = (S.events || []).filter(function(e){ return hit([e.title, e.venue, e.requester, e.date, fDate(e.date, long), evKind(e) === 'tasking' ? 'dispatch order' : 'travel order', (evNeedsText(e) || []).join(' ')].join(' ')); })
    .sort(function(a, b){ return a.date < b.date ? 1 : -1; }).slice(0, 6);
  if (evs.length) groups.push(['Events', evs.map(function(e){ return { a: 'data-act="evPick" data-id="' + esc(e.id) + '"', ic: 'megaphone', t: e.title, m: evShort(e) + ' · ' + e.venue + ' · ' + EV_LABEL[evState(e)] }; })]);
  var tos = S.travelOrders.filter(function(t){ return hit([t.event, t.destination, t.toNo, (t.names || []).join(' '), t.dateFrom, fDate(t.dateFrom, long), t.status].join(' ')); })
    .sort(function(a, b){ return a.dateFrom < b.dateFrom ? 1 : -1; }).slice(0, 6);
  if (tos.length) groups.push(['Travel orders', tos.map(function(t){ return { a: 'data-act="findTO" data-id="' + t.id + '"', ic: 'route', t: t.event, m: fRange(t.dateFrom, t.dateTo, { month:'short', day:'numeric', year:'numeric' }) + (t.destination ? ' · ' + t.destination : '') + ' · ' + t.status }; })]);
  var tevs = (S.tevs || []).filter(function(v){ var t = toOf(v.toId) || {}; return hit([v.name, t.event, t.destination, v.chequeNo, v.status].join(' ')); }).slice(0, 6);
  if (tevs.length) groups.push(['TEVs', tevs.map(function(v){ var t = toOf(v.toId) || {}; return { a: adm ? 'data-act="tevEdit" data-id="' + v.id + '"' : 'data-go="tev"', ic: 'peso', t: dispName(v.name) + ' · ' + (t.event || ''), m: v.status + ' · ' + peso(v.total) }; })]);
  var ents = S.entries.filter(function(e){ return hit([userName(e.username), e.event, e.venue, e.category, e.date, fDate(e.date, long), e.type === 'USE' ? 'day off' : 'offset', e.status].join(' ')); })
    .sort(function(a, b){ return a.date < b.date ? 1 : -1; }).slice(0, 6);
  if (ents.length) groups.push(['Offsets and days off', ents.map(function(e){ return { a: 'data-entry="' + e.id + '"', ic: e.type === 'USE' ? 'plane' : 'plus', t: (adm ? userName(e.username) + ' · ' : '') + (e.type === 'USE' ? 'Day off' : (e.event || e.category)), m: fDate(e.date) + ' · ' + e.status }; })]);
  var lv = S.leaves.filter(function(l){ return !/^ADJ/.test(l.type) && hit([userName(l.username), leaveName(l.type), l.dateFrom, fDate(l.dateFrom, long), l.note].join(' ')); }).slice(0, 5);
  if (lv.length) groups.push(['Leaves', lv.map(function(l){ return { a: 'data-go="leaves"', ic: 'plane', t: (adm ? userName(l.username) + ' · ' : '') + leaveName(l.type), m: fRange(l.dateFrom, l.dateTo, { month:'short', day:'numeric', year:'numeric' }) }; })]);
  box.innerHTML = groups.length ? groups.map(function(g){ return '<div class="label" style="margin-top:12px">' + g[0] + '</div><ul class="list sres">' + g[1].map(function(x){ return '<li class="row tap" ' + x.a + ' role="button" tabindex="0"><span class="mark act">' + ic(x.ic) + '</span><div class="body"><div class="t">' + esc(x.t) + '</div><div class="m">' + esc(x.m) + '</div></div></li>'; }).join('') + '</ul>'; }).join('')
    : '<p class="hint" style="margin:12px 0 0">Nothing found for “' + esc(q) + '”.</p>';
}
document.addEventListener('input', function(ev){ if (ev.target.id === 'sq') searchRun(ev.target.value); });
document.addEventListener('keydown', function(ev){
  if (ev.target.id === 'sq' && ev.key === 'Enter'){ ev.preventDefault(); var f = document.querySelector('#sres .row'); if (f) f.click(); return; }
  if (ev.target.closest && ev.target.closest('#sres') && ev.key === 'Enter' && ev.target.classList.contains('row')){ ev.preventDefault(); ev.target.click(); return; }
  var a = document.activeElement, typing = a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable);
  if (ev.key === '/' && !typing && S.me && !document.querySelector('#modal .scrim')){ ev.preventDefault(); searchModal(); }
});
/* opening a travel order from search: go to its tab and point at it */
function findTO(id){
  var t = toOf(id); if (!t) return;
  closeModal();
  S.view = 'travel'; S.toMine = false; S.toPer = 'all'; S.toType = 'all'; S.toQ = '';
  S.toFilter = t.status === 'Cancelled' ? 'Cancelled' : (t.dateTo || t.dateFrom) < today() ? 'past' : 'upcoming';
  render(); window.scrollTo(0, 0);
  setTimeout(function(){ var el = document.getElementById('to-' + id); if (el){ el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('flash'); setTimeout(function(){ el.classList.remove('flash'); }, 1800); } }, 60);
}
(function(){
  var T = toRow;
  toRow = function(t){ return T(t).replace('<li class="to-card"', '<li class="to-card" id="to-' + esc(t.id) + '"'); };
})();
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act]'); if (!t) return;
  if (t.dataset.act === 'search') searchModal();
  else if (t.dataset.act === 'findTO') findTO(t.dataset.id);
});

/* ---------- events: dispatch order vs travel order ----------
   Most coverage is at the Capitol or nearby, within 8 AM to 5 PM, and staff can come back for the
   biometric at noon or the event is only half a day. Those need a dispatch order, not a travel order.
   A travel order is for out-of-town, multi-day, or after-hours work. */
var OFFICE = { start: '08:00', end: '17:00', noon: '12:00' };
function evSuggest(d){
  var multi = d.dateTo && d.date && d.dateTo !== d.date;
  var early = d.time && d.time < OFFICE.start, late = (d.timeEnd && d.timeEnd > OFFICE.end) || (d.time && d.time >= OFFICE.end);
  var wkend = d.date && [0, 6].indexOf(pd(d.date).getDay()) >= 0;
  if (multi) return { k: 'travel', why: 'more than one day' };
  if (early || late) return { k: 'travel', why: 'outside 8 AM to 5 PM' };
  if (wkend) return { k: 'travel', why: 'on a weekend' };
  return { k: 'tasking', why: 'one day, within office hours' };
}
function evHalf(e){
  if (!e.time || (e.dateTo && e.dateTo !== e.date)) return '';
  var end = e.timeEnd || '';
  if (end && end <= '12:30') return 'Half day · morning';
  if (e.time >= '12:00' && (!end || end <= OFFICE.end)) return 'Half day · afternoon';
  return '';
}
(function(){
  var EM = evModal;
  evModal = function(id){
    EM(id);
    var f = document.querySelector('#modal form[data-form="saveEvent"]'); if (!f) return;
    // clearer choices
    var lab = { travel: ['Travel order', 'Away from the Capitol, overnight, or on a weekend'], tasking: ['Dispatch order', 'Capitol grounds or nearby; staff can come back for the biometric'] };
    f.querySelectorAll('input[name=kind]').forEach(function(r){ var l = f.querySelector('label[for="' + r.id + '"]'); if (l && lab[r.value]) l.innerHTML = '<b>' + lab[r.value][0] + '</b><small>' + lab[r.value][1] + '</small>'; });
    var seg = f.querySelector('input[name=kind]'); if (!seg) return;
    var box = seg.closest('.seg'), hint = document.createElement('p'); hint.className = 'hint'; hint.id = 'evKindHint'; hint.style.margin = '6px 0 0';
    box.parentNode.insertBefore(hint, box.nextSibling);
    var isNew = !(f.querySelector('input[name=id]') || {}).value;
    // new events: nothing is picked for you; the person adding it says what is needed (required)
    f.querySelectorAll('input[name=kind]').forEach(function(r){ r.required = true; if (isNew) r.checked = false; });
    var leg = box.closest('fieldset') && box.closest('fieldset').querySelector('legend'); if (leg) leg.innerHTML = 'How will staff be sent? <span class="req" aria-hidden="true" style="color:var(--red)">*</span>';
    evKindSync(f);
  };
})();
function evWeekend(d1, d2){ if (!d1) return false; for (var d = d1; d <= (d2 || d1); d = addDays(d, 1)){ var w = pd(d).getDay(); if (w === 0 || w === 6) return true; if (d > addDays(d1, 31)) break; } return false; }
function evAllWeekend(d1, d2){ if (!d1) return false; for (var d = d1; d <= (d2 || d1); d = addDays(d, 1)){ var w = pd(d).getDay(); if (w !== 0 && w !== 6) return false; if (d > addDays(d1, 31)) break; } return true; }
function evKindSync(f){
  var g = function(n){ var x = f.querySelector('[name=' + n + ']'); return x ? x.value : ''; };
  var d = { date: g('date'), dateTo: g('dateTo'), time: g('time'), timeEnd: g('timeEnd') };
  var wk = evAllWeekend(d.date, d.dateTo), part = !wk && evWeekend(d.date, d.dateTo), disp = f.querySelector('input[name=kind][value=tasking]'), trav = f.querySelector('input[name=kind][value=travel]');
  // rule: weekend events always need a travel order
  if (disp){ disp.disabled = wk; if (wk && disp.checked){ disp.checked = false; if (trav) trav.checked = true; } if (wk && trav && !trav.checked) trav.checked = true; }
  var h = document.getElementById('evKindHint'); if (!h) return;
  var half = evHalf(d), s = evSuggest(d), cur = (f.querySelector('input[name=kind]:checked') || {}).value;
  if (wk){ h.textContent = 'Weekend events always need a travel order.'; return; }
  if (part && cur === 'tasking'){ h.textContent = 'This runs over a weekend. A dispatch order covers the weekdays only; anyone sent on Saturday or Sunday needs a travel order.'; return; }
  // a hint only: the person who knows the event decides
  // no guessing from the time of day: office hours alone do not make it a dispatch order
  h.textContent = 'Pick by where it is: a dispatch order only if it is on the Capitol grounds or nearby and staff can come back for the biometric. Anywhere else needs a travel order.' + (half ? ' ' + half + '.' : '');
}
document.addEventListener('input', function(ev){
  var f = ev.target.closest && ev.target.closest('form[data-form="saveEvent"]'); if (!f) return;
  if (/^(date|dateTo|time|timeEnd|kind)$/.test(ev.target.name)) evKindSync(f);
});
document.addEventListener('change', function(ev){
  var f = ev.target.closest && ev.target.closest('form[data-form="saveEvent"]'); if (!f) return;
  if (/^(date|dateTo|kind)$/.test(ev.target.name)) evKindSync(f);
});
(function(){
  var EC = evCard;
  evCard = function(e){
    var h = EC(e), half = evHalf(e), miss = e.status !== 'Cancelled' ? evMissing(e) : [];
    if (miss.length){ var only = miss.length === 1 && miss[0] === 'more people'; h = h.replace('>Incomplete</span>', '>Incomplete · ' + (only ? 'more people to be added' : 'no ' + miss.join(' or ').replace('more people', 'full crew') + ' yet') + '</span>'); }
    h = h.replace('Dispatch order <span class="hint">(within the Capitol)</span>', 'Dispatch order <span class="hint">(Capitol or nearby, office hours)</span>');
    if (half) h = h.replace(/(<dt>Time<\/dt><dd>)([^<]*)/, '$1$2 <span class="pill off">' + half + '</span>');
    // a travel-order event that fits office hours: say a dispatch order may be enough
    return h;
  };
  var EP = evPrompt;
  evPrompt = function(e){ EP(e); var b = document.querySelector('#modal .panel-b p'); if (b && evKind(e) === 'tasking') b.innerHTML = b.innerHTML.replace('Assign the people who will cover it so it shows on their dashboards.', 'Assign the people who will cover it. A dispatch order was picked, so no travel order is made.'); };
  var AM = assignModal;
  assignModal = function(id){ AM(id); var e = S.events.filter(function(x){ return x.id === id; })[0], half = e && evHalf(e), sb = document.querySelector('#modal .sumbox span'); if (half && sb) sb.textContent += ' · ' + half; };
})();

/* ---------- styles ---------- */
(function(){
  var st = document.createElement('style');
  st.textContent = '.sr-only{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}' +
    '#main:focus{outline:none}.table-wrap:focus-visible{outline:2px solid var(--brand);outline-offset:2px}' +
    '.to-card.flash{animation:flash 1.6s ease-out}@keyframes flash{0%,40%{background:var(--brand-soft)}100%{background:transparent}}' +
    '.side-search kbd{margin-left:auto;font:600 12px inherit;border:1px solid rgba(255,255,255,.25);border-radius:6px;padding:1px 6px;opacity:.8}@media (pointer:coarse){.side-search kbd{display:none}}' +
    '.sres .row{padding-block:10px}.sres .t{white-space:normal;overflow:visible}' +
    // dark mode: primary button uses --brand-fill (passes 4.5:1 with white text)
    '@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .btn-primary{background:var(--brand-fill)}:root:not([data-theme="light"]) .btn-primary:hover{background:#16602B}}:root[data-theme="dark"] .btn-primary{background:var(--brand-fill)}:root[data-theme="dark"] .btn-primary:hover{background:#16602B}' +
    // phones and tablets: everything tappable at least 44px
    // phones: top bar title stays on one line
    '.tile .k{word-break:normal;overflow-wrap:normal}' +
    '.topbar b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
    // waiting tags sit in a one-line meta row that cuts off on phones; let that row wrap so the tag stays visible
    '.row .m:has(.age){white-space:normal;overflow:visible}' +
    // smallest click targets at least 24px (WCAG 2.2)
    '.legend .lgh{font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}.legend .lgsep{width:1px;align-self:stretch;min-height:16px;background:var(--line-strong);padding:0}' +
    'button.pill{min-height:24px}.seg input:disabled+label{opacity:.5;cursor:not-allowed}' +
    '@media (pointer:coarse){.chip,.input{min-height:44px}.icon-btn{min-width:44px;min-height:44px}.topbar button{width:44px;height:44px}button.pill{min-height:32px;padding-inline:12px}}';
  document.head.appendChild(st);
})();


/* ---------- one person on a dispatch order: final, or more to come? ---------- */
document.addEventListener('submit', function(ev){
  var f = ev.target.closest && ev.target.closest('#modal form[data-form="assignEvent"]'); if (!f) return;
  var n = f.querySelectorAll('input[name=user]:checked').length, open = f.querySelector('input[name=open]');
  if (!open){ open = document.createElement('input'); open.type = 'hidden'; open.name = 'open'; open.value = ''; f.appendChild(open); }
  if (n !== 1){ open.value = n === 0 ? '' : '0'; return; }
  if (open.value === '0' || open.value === '1') return;          // already answered
  ev.preventDefault(); ev.stopImmediatePropagation();
  var who = f.querySelector('input[name=user]:checked'), lab = who && f.querySelector('label input[value="' + who.value + '"]'), name = lab ? lab.closest('label').textContent.trim().split('\n')[0] : 'one person';
  var box = document.getElementById('crewAsk');
  if (!box){ box = document.createElement('div'); box.id = 'crewAsk'; box.className = 'warn-note'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-labelledby', 'crewAskT'); var pb = f.querySelector('.panel-b') || f; pb.insertBefore(box, pb.firstChild); }
  box.innerHTML = ic('users') + '<span><b id="crewAskT">Only one person is dispatched.</b> Is that final, or will you add more people later?' +
    '<span class="conflict-acts" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"><button type="button" class="btn btn-sm btn-primary" data-act="crewFinal">One is enough · final</button><button type="button" class="btn btn-sm btn-ghost" data-act="crewOpen">More people later</button></span></span>';
  box.scrollIntoView({ block: 'nearest' }); var b1 = box.querySelector('[data-act=crewFinal]'); if (b1) b1.focus();
}, true);
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="crewFinal"],[data-act="crewOpen"]'); if (!t) return;
  var f = t.closest('form'); if (!f) return;
  f.querySelector('input[name=open]').value = t.dataset.act === 'crewOpen' ? '1' : '0';
  if (f.requestSubmit) f.requestSubmit(); else f.querySelector('[type=submit]').click();
});
// changing who is ticked asks again
document.addEventListener('change', function(ev){
  if (ev.target.name !== 'user') return; var f = ev.target.closest('form[data-form="assignEvent"]'); if (!f) return;
  var o = f.querySelector('input[name=open]'); if (o) o.value = ''; var b = document.getElementById('crewAsk'); if (b) b.remove();
});

/* ---------- link travel orders to calendar events ----------
   A trip filed straight on the Travel orders page asks which event it is for, or makes one,
   so the calendar shows one item per trip. "No event" is for after-hours work and similar. */
function toEventChoices(d1, d2, cur){
  d2 = d2 || d1;
  return (S.events || []).filter(function(e){ return e.status !== 'Cancelled' && (e.id === cur || (e.date <= d2 && (e.dateTo || e.date) >= d1)); }).sort(evSort);
}
function toEventField(form, keep){
  var box = form.querySelector('#toEvBox'); if (!box) return;
  var g = function(n){ var x = form.querySelector('[name=' + n + ']'); return x ? x.value : ''; };
  var prev = keep != null ? keep : (form.querySelector('input[name=eventId]:checked') || {}).value;
  var dayoff = (form.querySelector('input[name=toType]:checked') || {}).value === 'dayoff';
  if (dayoff){ box.innerHTML = '<input type="hidden" name="eventId" value=""><p class="hint" style="margin:0">Day-off travel orders are not tied to an event.</p>'; return; }
  var isNew = box.dataset.isnew === '1';
  if (isNew && box.dataset.picked !== '1' && keep == null) prev = null;     // follow the dates until someone picks
  var list = toEventChoices(g('dateFrom'), g('dateTo'), prev);
  if (prev == null || prev === undefined) prev = isNew ? (list.length ? '' : '__new') : 'none';
  var opt = function(v, title, sub){ return '<label class="check" style="padding:10px 12px"><input type="radio" name="eventId" value="' + esc(v) + '"' + (prev === v ? ' checked' : '') + '><span><b>' + title + '</b>' + (sub ? '<br><span class="hint">' + sub + '</span>' : '') + '</span></label>'; };
  box.innerHTML = '<div style="display:grid;gap:8px">' +
    list.map(function(e){ return opt(e.id, esc(e.title), esc(evShort(e)) + (e.venue ? ' · ' + esc(e.venue) : '') + ' · ' + EV_LABEL[evState(e)]); }).join('') +
    opt('__new', 'Add it to the calendar as a new event', 'Uses the purpose, place and dates above. You can edit the event later.') +
    opt('none', 'No event', 'For after-hours work or anything that is not a coverage event') + '</div>' +
    (list.length ? '<p class="hint" style="margin:6px 0 0">' + list.length + ' event' + (list.length === 1 ? '' : 's') + ' on these dates.</p>' : '');
}
(function(){
  var TM = toModal;
  toModal = function(id, pre){
    TM(id, pre);
    var f = document.querySelector('#modal form[data-form="saveTO"]'); if (!f) return;
    if (f.querySelector('input[type=hidden][name=eventId]')) return;      // already made from an event
    var t = id ? S.travelOrders.filter(function(x){ return x.id === id; })[0] : null;
    var fs = document.createElement('fieldset'); fs.className = 'field'; fs.style.cssText = 'border:0;padding:0;margin:0';
    fs.innerHTML = '<legend class="label" style="margin-bottom:6px">Which event is this for? <span aria-hidden="true" style="color:var(--red)">*</span></legend><div id="toEvBox" data-isnew="' + (t ? '' : '1') + '"></div>';
    var anchor = f.querySelector('#te'); anchor = anchor && anchor.closest('.field');
    var pb = f.querySelector('.panel-b') || f;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(fs, anchor); else pb.appendChild(fs);
    // move it below Location so it reads after purpose and place
    var loc = f.querySelector('#tdst'); loc = loc && loc.closest('.field'); if (loc && loc.nextSibling) loc.parentNode.insertBefore(fs, loc.nextSibling);
    toEventField(f, t ? (t.eventId && (S.events || []).some(function(e){ return e.id === t.eventId; }) ? t.eventId : 'none') : null);
  };
})();
document.addEventListener('change', function(ev){
  var f = ev.target.closest && ev.target.closest('#modal form[data-form="saveTO"]'); if (!f || !f.querySelector('#toEvBox')) return;
  if (ev.target.name === 'eventId'){
    f.querySelector('#toEvBox').dataset.picked = '1';
    var evObj = S.events.filter(function(x){ return x.id === ev.target.value; })[0];
    if (evObj && evObj.venue){
      var muEl = f.querySelector('#tmuni'), dsEl = f.querySelector('#tdst');
      var m = typeof muniOf === 'function' ? muniOf({ destination: evObj.venue }) : '';
      if (muEl && !muEl.value && m) muEl.value = m;
      if (dsEl && !dsEl.value){
        var v = String(evObj.venue);
        if (m && m !== 'Outside Camarines Norte'){ v = v.replace(new RegExp(',?\\s*' + m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(,?\\s*Camarines Norte)?$', 'i'), '').trim(); if (v.toLowerCase() === m.toLowerCase()) v = ''; }
        dsEl.value = v;
      }
      if (typeof toLocSync === 'function') toLocSync();
    }
    return;
  }
  if (/^(dateFrom|dateTo|toType)$/.test(ev.target.name)) toEventField(f);
});
// "none" is a form value only
document.addEventListener('submit', function(ev){
  var f = ev.target.closest && ev.target.closest('#modal form[data-form="saveTO"]'); if (!f) return;
  var r = f.querySelector('input[name=eventId]:checked'); if (r && r.value === 'none'){ r.value = ''; }
}, true);

/* =====================================================================
   v43 polish: undo instead of "Are you sure?", calmer motion, steady numbers
   ===================================================================== */

/* ---------- Undo for deletes (6 seconds), instead of asking first ---------- */
var UNDO_MAP = { deleteEvent: ['events', 'id'], deleteItem: ['inventory', 'id'], deleteTO: ['travelOrders', 'id'], deleteLeave: ['leaves', 'id'], deleteEntry: ['entries', 'id'], deleteTEV: ['tevs', 'id'], deleteHoliday: ['holidays', 'date'] };
var UNDO = { list: [] };
function undoHide(){ UNDO.list.forEach(function(x){ var arr = S[x.c]; if (arr) S[x.c] = arr.filter(function(r){ return r[x.k] !== x.id; }); }); }
(function(){
  var A0 = apply; apply = function(d){ A0(d); undoHide(); };       // a background refresh must not bring it back
  var ACT = act;
  act = function(action, p, msg){
    var m = UNDO_MAP[action]; if (!m) return ACT(action, p, msg);
    var c = m[0], k = m[1], id = p && (k === 'date' ? p.date : p.id), rec = (S[c] || []).filter(function(r){ return r[k] === id; })[0];
    if (!rec) return ACT(action, p, msg);
    var job = { c: c, k: k, id: id, rec: rec, action: action, p: p, msg: msg };
    UNDO.list.push(job); undoHide(); render();
    job.timer = setTimeout(function(){ undoSend(job); }, 6000);
    undoToast(job, (msg || 'Deleted').replace(/^Deleted$/, 'Deleted'));
    return Promise.resolve({});
  };
  window.__actRaw = ACT;
})();
function undoSend(job){
  clearTimeout(job.timer); var i = UNDO.list.indexOf(job); if (i < 0) return; UNDO.list.splice(i, 1);
  undoToastHide(job);
  window.__actRaw(job.action, job.p, '').catch(function(e){ (S[job.c] = S[job.c] || []).push(job.rec); render(); toast(e.message); });
}
function undoBack(job){
  clearTimeout(job.timer); var i = UNDO.list.indexOf(job); if (i < 0) return; UNDO.list.splice(i, 1);
  (S[job.c] = S[job.c] || []).push(job.rec); render(); undoToastHide(job); toast('Restored');
}
// leaving the page sends anything still waiting, so a delete is never lost silently
document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'hidden') UNDO.list.slice().forEach(undoSend); });
function undoToast(job, msg){
  var t = document.getElementById('undoToast');
  if (!t){ t = document.createElement('div'); t.id = 'undoToast'; t.className = 'toast undo-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
  var old = t._job; if (old && old !== job) undoSend(old);               // one undo at a time: the earlier one goes through
  t._job = job; t.hidden = false;
  t.innerHTML = '<span>' + esc(msg) + '</span><button type="button" class="undo-btn" data-act="undoDel">Undo</button><i class="undo-bar" aria-hidden="true"></i>';
  var tt = document.getElementById('toast'); if (tt) tt.hidden = true;
}
function undoToastHide(job){ var t = document.getElementById('undoToast'); if (t && t._job === job){ t.hidden = true; t._job = null; } }
document.addEventListener('click', function(ev){ var b = ev.target.closest('[data-act="undoDel"]'); if (!b) return; var t = document.getElementById('undoToast'); if (t && t._job) undoBack(t._job); });

/* ---------- windows leave faster than they arrive (no blocking, no bounce) ---------- */
(function(){
  var CM = closeModal;
  closeModal = function(){
    var sc = document.querySelector('#modal .scrim'), reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!sc || reduce) return CM();
    var ghost = sc.cloneNode(true);
    ghost.querySelectorAll('[id]').forEach(function(e){ e.removeAttribute('id'); });
    ghost.querySelectorAll('[data-act],[data-form],[name]').forEach(function(e){ e.removeAttribute('data-act'); e.removeAttribute('data-form'); e.removeAttribute('name'); });
    ghost.removeAttribute('data-act'); ghost.classList.add('leaving'); ghost.setAttribute('aria-hidden', 'true'); ghost.style.pointerEvents = 'none';
    var host = document.getElementById('modal'); host.parentNode.insertBefore(ghost, host);   // the next window, if any, sits on top
    CM();
    setTimeout(function(){ ghost.remove(); }, 200);
  };
})();

/* ---------- charts: a text version for screen readers ---------- */
(function(){
  var TC = trendChart;
  trendChart = function(data){
    var h = TC(data), tot = data.reduce(function(a, d){ return [a[0] + d.earned, a[1] + d.used]; }, [0, 0]);
    h = h.replace('aria-label="Offsets earned and used per month"', 'aria-label="Offsets earned and used per month: ' + fD(tot[0]) + ' earned and ' + fD(tot[1]) + ' used over ' + data.length + ' months"');
    return h + '<table class="sr-only"><caption>Offsets per month</caption><thead><tr><th>Month</th><th>Earned</th><th>Used</th></tr></thead><tbody>' +
      data.map(function(d){ return '<tr><td>' + fMonth(d.m) + '</td><td>' + fD(d.earned) + '</td><td>' + fD(d.used) + '</td></tr>'; }).join('') + '</tbody></table>';
  };
})();

(function(){
  var st = document.createElement('style');
  st.textContent =
    ':root{--ease-out:cubic-bezier(.22,1,.36,1);--ease-in:cubic-bezier(.55,0,1,.45)}' +
    // entrances ease out; exits about 30% shorter and ease in
    '.modal{animation:pop .24s var(--ease-out)}@media (max-width:640px){.modal{animation:sheet .28s var(--ease-out)}}' +
    '.scrim.leaving{animation:fadeOut .17s var(--ease-in) forwards}.scrim.leaving .modal{animation:popOut .17s var(--ease-in) forwards}' +
    '@media (max-width:640px){.scrim.leaving .modal{animation:sheetOut .2s var(--ease-in) forwards}}' +
    '@keyframes fadeOut{to{opacity:0}}@keyframes popOut{to{opacity:0;transform:translateY(8px) scale(.98)}}@keyframes sheetOut{to{transform:translateY(40px);opacity:0}}' +
    // every tap gets an answer: a small press, no layout change
    '.btn,.chip,.tile,.icon-btn,.tabbar button,.nav button{transition:background .15s,box-shadow .15s,transform .12s var(--ease-out)}' +
    '.btn:active,.chip:active,.icon-btn:active,.tabbar button:active{transform:scale(.97)}button.tile:active{transform:scale(.985)}' +
    '.row.tap:active,.nav button:active{background:var(--surface-2)}' +
    // numbers line up and do not wiggle when they change
    '.amt,.big,.big-amt,.tile .v,td.r,.badge,.num,.mini-tiles b,.pill{font-variant-numeric:tabular-nums}' +
    // no one-word last lines on headings; nicer breaks in body text
    'h1,h2,h3,h4,.t,.tile .k{text-wrap:balance}p,.hint,.m,.info-note span,.warn-note span{text-wrap:pretty}' +
    // undo toast
    '.undo-toast{display:flex;align-items:center;gap:14px;padding:8px 8px 8px 18px;overflow:hidden}.undo-toast[hidden]{display:none}' +
    '.undo-btn{background:none;border:0;color:var(--sun);font:inherit;font-weight:700;padding:8px 12px;border-radius:999px;cursor:pointer;min-height:36px}.undo-btn:hover{background:rgba(255,255,255,.1)}' +
    '.undo-bar{position:absolute;left:0;bottom:0;height:3px;width:100%;background:var(--sun);transform-origin:left;animation:undoBar 6s linear forwards}@keyframes undoBar{to{transform:scaleX(0)}}' +
    '@media (pointer:coarse){.undo-btn{min-height:44px}}';
  document.head.appendChild(st);
})();


/* =====================================================================
   v46: skills, easier assigning, equipment for an event, division views
   ===================================================================== */
var SKILLS = ['Photographer', 'Videographer', 'Livestream', 'OBS operator', 'Writer', 'Emcee / Host', 'Graphic artist'];
var NEED_SKILL = { 'Photo Documentation': ['Photographer'], 'Video Documentation': ['Videographer'], 'Livestreaming': ['Livestream', 'OBS operator'], 'News and Write-up': ['Writer'], 'Emcee or Hosting': ['Emcee / Host'] };
function skillsOf(u){ u = typeof u === 'string' ? userOf(u) : u; return (u && u.skills) || []; }
function canSkills(){ return !!S.me && (isAdmin() || S.me.role === 'scheduler'); }
function skillChips(u){ var k = skillsOf(u); return k.length ? '<span class="skchips">' + k.map(function(x){ return '<span class="skc">' + esc(x) + '</span>'; }).join('') + '</span>' : ''; }

/* who else is busy that day: on leave, on another trip, or dispatched to another event */
function busyOn(u, d, exceptEv){
  var s = statusOn(u, d); if (s && s.kind !== 'to') return { why: s.label || 'Out', hard: true };
  if (s && s.kind === 'to' && !(exceptEv && s.ref && s.ref.eventId === exceptEv)) return { why: 'Travel: ' + s.label, hard: true };
  var ask = S.entries.filter(function(x){ return x.username === u && x.type === 'USE' && x.status === 'Pending' && !x._del && x.date === d; })[0];
  if (ask) return { why: 'Asked for a day off', hard: true };
  var other = (S.events || []).filter(function(e){ return e.id !== exceptEv && e.status !== 'Cancelled' && e.date <= d && (e.dateTo || e.date) >= d && evMine(e, u, d); })[0];
  return other ? { why: 'Also on: ' + other.title, hard: false } : null;
}
/* busy over the whole event: out on every day = busy; out on some days = a note naming the days */
function busyRange(u, e){
  var ds = evDays(e); if (ds.length < 2) return busyOn(u, e.date, e.id);
  var hits = ds.map(function(d){ return busyOn(u, d, e.id); }), hard = hits.filter(function(b){ return b && b.hard; }).length;
  if (hard === ds.length) return hits[0];
  var some = ds.filter(function(d, i){ return hits[i]; }); if (!some.length) return null;
  return { why: hits[ds.indexOf(some[0])].why + ' (' + some.map(function(d){ return fDate(d, { weekday: 'short', day: 'numeric' }); }).join(', ') + ')', hard: false };
}
/* recent workload: trips and dispatch orders in the last 30 days and the next 14, and the last one before today.
   Used to give others a turn instead of sending the same people every time. */
function loadMap(){
  var from = addDays(today(), -30), to = addDays(today(), 14), td = today(), m = {};
  var add = function(u, d1, d2){ var x = m[u] || (m[u] = { n: 0, last: '' }); x.n++; if (d1 <= td){ var l = d2 < td ? d2 : td; if (l > x.last) x.last = l; } };
  (S.travelOrders || []).forEach(function(t){ if (t.status === 'Cancelled' || t._del || isOffsetTO(t) || t.dateTo < from || t.dateFrom > to) return; (t.usernames || []).forEach(function(u){ add(u, t.dateFrom, t.dateTo); }); });
  (S.events || []).forEach(function(e){ if (e.status === 'Cancelled' || evKind(e) !== 'tasking' || (e.dateTo || e.date) < from || e.date > to) return; (e.assigned || []).forEach(function(u){ add(u, e.date, e.dateTo || e.date); }); });
  return m;
}
function loadText(l){ l = l || { n: 0, last: '' }; return l.n ? l.n + (l.n === 1 ? ' trip' : ' trips') + ' lately' + (l.last ? ' · last ' + fDate(l.last, { month: 'short', day: 'numeric' }) : '') : 'No trips lately'; }
/* 2 to 5 people: first someone for each skill the event needs, then others with fewer recent trips */
function fairPicks(e, LM){
  LM = LM || loadMap();
  var needs = (e.needs || []).filter(function(n){ return NEED_SKILL[n]; }), want = Math.max(2, Math.min(5, needs.length + 1));
  var L = function(u){ return LM[u.username] || { n: 0, last: '' }; };
  var fair = function(a, b){ return L(a).n - L(b).n || (L(a).last || '0') .localeCompare(L(b).last || '0') || byDiv(a, b); };
  var pool = S.users.filter(function(u){ if (!u.active || u.role === 'admin') return false; var b = busyRange(u.username, e); return !(b && b.hard); });
  var picked = [], why = {};
  needs.forEach(function(n){ var sk = NEED_SKILL[n];
    var c = pool.filter(function(u){ return picked.indexOf(u) < 0 && skillsOf(u).some(function(x){ return sk.indexOf(x) >= 0; }); }).sort(fair)[0];
    if (c){ picked.push(c); why[c.username] = n.replace(/ Documentation$/, '').replace(/^News and /, ''); } });
  var wantSk = []; needs.forEach(function(n){ wantSk = wantSk.concat(NEED_SKILL[n]); });
  var rest = pool.filter(function(u){ return picked.indexOf(u) < 0; }).sort(function(a, b){
    var sa = skillsOf(a).some(function(x){ return wantSk.indexOf(x) >= 0; }) ? 0 : 1, sb = skillsOf(b).some(function(x){ return wantSk.indexOf(x) >= 0; }) ? 0 : 1;
    return sa - sb || fair(a, b); });
  while (picked.length < want && rest.length) picked.push(rest.shift());
  return picked.map(function(u){ return { u: u, why: why[u.username] || '', load: L(u) }; });
}
/* people for each thing the event needs, free first, then whoever went out least lately */
function suggestFor(e){
  var out = [], d = e.date, LM = loadMap();
  (e.needs || []).forEach(function(n){
    var sk = NEED_SKILL[n]; if (!sk) return;
    var ppl = S.users.filter(function(u){ return u.active && skillsOf(u).some(function(x){ return sk.indexOf(x) >= 0; }); })
      .map(function(u){ return { u: u, busy: busyRange(u.username, e) }; })
      .sort(function(a, b){ return (a.busy ? (a.busy.hard ? 2 : 1) : 0) - (b.busy ? (b.busy.hard ? 2 : 1) : 0) || ((LM[a.u.username] || {}).n || 0) - ((LM[b.u.username] || {}).n || 0) || byDiv(a.u, b.u) || (a.u.name < b.u.name ? -1 : 1); });
    out.push({ need: n, skills: sk, people: ppl });
  });
  return out;
}

/* ---------- multi-day events: which days each person goes ---------- */
function asDaysRender(f, e){
  var box = f.querySelector('#asDays'); if (!box) return;
  var keep = {}; box.querySelectorAll('input[data-ad]').forEach(function(i){ (keep[i.dataset.ad] = keep[i.dataset.ad] || {})[i.value] = i.checked; });
  var ds = evDays(e), who = [].map.call(f.querySelectorAll('input[name=user]:checked'), function(x){ return x.value; });
  if (!who.length){ box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = '<div class="dsec">Which days?</div><p class="hint" style="margin:0 0 8px">Untick the days a person does not go. Days they are out are left off.</p>' + who.map(function(u){
    var x = userOf(u), had = e.assignDays && e.assignDays[u];
    return '<div class="ad-row"><b>' + esc(x ? x.name : u) + '</b><div class="ad-days">' + ds.map(function(d){
      var wkd = evKind(e) === 'tasking' && [0, 6].indexOf(pd(d).getDay()) >= 0;
      if (wkd) return '<label class="ad-day busy" title="Weekend days need a travel order"><input type="checkbox" data-ad="' + esc(u) + '" value="' + d + '" disabled><span>' + esc(fDate(d, { weekday: 'short', day: 'numeric' })) + '<small>Needs a travel order</small></span></label>';
      var b = busyOn(u, d, e.id), on = keep[u] && keep[u][d] != null ? keep[u][d] : had && had.length ? had.indexOf(d) >= 0 : (e.assigned || []).indexOf(u) >= 0 ? true : !(b && b.hard);
      return '<label class="ad-day' + (b && b.hard ? ' busy' : '') + '"' + (b ? ' title="' + esc(b.why) + '"' : '') + '><input type="checkbox" data-ad="' + esc(u) + '" value="' + d + '"' + (on ? ' checked' : '') + '><span>' + esc(fDate(d, { weekday: 'short', day: 'numeric' })) + (b ? '<small>' + esc(b.hard ? b.why : 'Also on another event') + '</small>' : '') + '</span></label>';
    }).join('') + '</div></div>';
  }).join('');
}
(function(){
  var AM2 = assignModal;
  assignModal = function(id){
    AM2(id);
    var e = S.events.filter(function(x){ return x.id === id; })[0], f = document.querySelector('#modal form[data-form="assignEvent"]'); if (!e || !f || evDays(e).length < 2) return;
    var pb = f.querySelector('.panel-b') || f, note = pb.querySelector('.info-note'), box = document.createElement('div'); box.id = 'asDays'; box.className = 'asdays';
    if (note) pb.insertBefore(box, note); else pb.appendChild(box);
    asDaysRender(f, e);
  };
})();
document.addEventListener('change', function(ev){
  if (ev.target.name !== 'user') return; var f = ev.target.closest('form[data-form="assignEvent"]'); if (!f) return;
  var e = S.events.filter(function(x){ return x.id === M.id; })[0]; if (e && evDays(e).length > 1) asDaysRender(f, e);
});

/* ---------- staff skills (admins and division leaders) ---------- */
function skillsModal(){
  var staff = S.users.filter(function(u){ return u.active; }).sort(byDiv), last = null;
  var divs = S.divisions.filter(function(dv){ return staff.some(function(u){ return u.division === dv.id; }); });
  var f = [['all', 'Everyone · ' + staff.length], ['none', 'No skills yet']].concat(divs.map(function(dv){ return ['div:' + dv.id, dv.short || dv.name]; }));
  modal('Staff skills', '<div class="ppk sk-ppk" data-f="all"><div class="ppk-top"><p class="hint" style="margin:0">Tick what each person can do. Events then suggest free people with the skill they need. Saves as you tick.</p>' +
    '<input class="input sk-q" type="search" placeholder="Search a name, division or skill" autocomplete="off" aria-label="Search staff">' +
    '<div class="ppk-f" role="group" aria-label="Show">' + f.map(function(x, i){ return '<button type="button" data-act="skF" data-f="' + esc(x[0]) + '" aria-pressed="' + (i === 0) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></div>' +
    staff.map(function(u){
      var d = divOf(u.division), head = u.division !== last ? '<div class="dsec" data-div="' + esc(u.division || '') + '">' + esc(d ? d.name : 'No division') + '</div>' : ''; last = u.division;
      return head + '<fieldset class="skrow" data-div="' + esc(u.division || '') + '" data-q="' + esc([u.name, d ? (d.short || '') + ' ' + d.name : ''].join(' ').toLowerCase()) + '"><legend>' + esc(u.name) + '</legend><div class="skgrid">' + SKILLS.map(function(k){ return '<label class="skopt"><input type="checkbox" data-skill-u="' + esc(u.username) + '" value="' + esc(k) + '"' + (skillsOf(u).indexOf(k) >= 0 ? ' checked' : '') + '><span>' + esc(k) + '</span></label>'; }).join('') + '</div></fieldset>';
    }).join('') + '<p class="hint ppk-none" hidden>No one matches.</p></div>', '<button type="button" class="btn btn-primary" data-act="close">Done</button>');
}
/* the skills list: search and filters, so a big office is quick to go through */
function skApply(box){
  var words = ((box.querySelector('.sk-q') || {}).value || '').trim().toLowerCase().split(/\s+/).filter(Boolean), f = box.dataset.f || 'all', any = false;
  box.querySelectorAll('.skrow').forEach(function(r){
    var sk = [].map.call(r.querySelectorAll('input:checked'), function(i){ return i.value.toLowerCase(); }), q = r.dataset.q + ' ' + sk.join(' ');
    var hit = words.every(function(w){ return q.indexOf(w) >= 0; }) && (f === 'all' || (f === 'none' && !sk.length) || (f.indexOf('div:') === 0 && r.dataset.div === f.slice(4)));
    r.hidden = !hit; if (hit) any = true; });
  box.querySelectorAll('.dsec[data-div]').forEach(function(h){ h.hidden = ![].some.call(box.querySelectorAll('.skrow'), function(r){ return !r.hidden && r.dataset.div === h.dataset.div; }); });
  box.querySelector('.ppk-none').hidden = any;
}
document.addEventListener('input', function(ev){ if (ev.target.classList && ev.target.classList.contains('sk-q')) skApply(ev.target.closest('.sk-ppk')); });
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="skF"]'); if (!t) return; var box = t.closest('.sk-ppk'); box.dataset.f = t.dataset.f;
  box.querySelectorAll('[data-act="skF"]').forEach(function(b){ b.setAttribute('aria-pressed', String(b === t)); }); skApply(box); });
document.addEventListener('change', function(ev){
  var u = ev.target.dataset && ev.target.dataset.skillU; if (!u) return;
  var list = Array.prototype.slice.call(document.querySelectorAll('#modal input[data-skill-u="' + u + '"]:checked')).map(function(x){ return x.value; });
  var x = userOf(u); if (x) x.skills = list;               // show it right away
  call('setSkills', { username: u, skills: list }).catch(function(e){ toast(e.message); });
});
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="skillsModal"]'); if (t) skillsModal(); });
/* ---------- dispatch fairness overview (last 30d + next 14d) ---------- */
function fairnessModal(){
  var LM = loadMap(), rows = S.users.filter(function(u){ return u.active && u.role !== 'admin'; }).map(function(u){
    return { u: u, load: LM[u.username] || { n: 0, last: '' }, sk: skillsOf(u) };
  }).sort(function(a, b){ return a.load.n - b.load.n || (a.load.last || '0').localeCompare(b.load.last || '0') || byDiv(a.u, b.u) || (a.u.name < b.u.name ? -1 : 1); });
  var maxN = Math.max(1, rows.reduce(function(m, r){ return Math.max(m, r.load.n); }, 0));
  var chips = '<div class="jb-chips" role="group" aria-label="Filter by skill"><button type="button" class="jb-chip" data-act="fairSk" data-sk="" aria-pressed="true">All</button>' +
    SKILLS.map(function(k){ return '<button type="button" class="jb-chip" data-act="fairSk" data-sk="' + esc(k) + '" aria-pressed="false">' + esc(k) + '</button>'; }).join('') + '</div>';
  var list = '<div class="fair-list">' + rows.map(function(r){
    var dv = divOf(r.u.division), pct = Math.round((r.load.n / maxN) * 100);
    return '<div class="fair-row" data-sk="' + esc(r.sk.join('|')) + '">' + avatarHtml(r.u, 32) +
      '<div class="fair-info"><b>' + esc(r.u.name) + '</b><small>' + esc([dv ? (dv.short || dv.name) : 'No division', loadText(r.load)].join(' · ')) + '</small>' +
      (r.sk.length ? '<span class="ppk-sks">' + r.sk.map(function(s){ return '<span class="ppk-sk" data-sk="' + esc(s) + '">' + esc(s) + '</span>'; }).join('') + '</span>' : '') +
      '</div><div class="fair-stat"><b class="num">' + r.load.n + '</b><span class="fair-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span></div></div>';
  }).join('') + '</div>';
  modal('Dispatch fairness', '<p class="hint" style="margin:0 0 10px">Trips and dispatch orders in the last 30 days and next 14 days, fewest first.</p>' + chips + list,
    '<button type="button" class="btn btn-primary" data-act="close">Done</button>');
}
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="fairnessModal"]'); if (t) return fairnessModal();
  t = ev.target.closest('[data-act="fairSk"]'); if (!t) return;
  var m = document.getElementById('modal'), sk = t.dataset.sk || ''; if (!m) return;
  m.querySelectorAll('[data-act="fairSk"]').forEach(function(b){ b.setAttribute('aria-pressed', String(b === t)); });
  m.querySelectorAll('.fair-row').forEach(function(r){
    var hit = !sk || (r.dataset.sk || '').split('|').indexOf(sk) >= 0;
    r.hidden = !hit;
    r.querySelectorAll('.ppk-sk').forEach(function(el){ el.classList.toggle('is-match', !!(sk && el.dataset.sk === sk)); });
  });
});
/* skills on a person's page (admin) */
(function(){
  var PM = personModal;
  personModal = function(username){
    PM(username);
    var u = userOf(username), anchor = document.querySelector('#modal #ppos'); if (!u || !canSkills()) return;
    var box = document.createElement('div'); box.className = 'field';
    box.innerHTML = '<span class="label">Skills</span><div class="skgrid">' + SKILLS.map(function(k){ return '<label class="skopt"><input type="checkbox" data-skill-u="' + esc(u.username) + '" value="' + esc(k) + '"' + (skillsOf(u).indexOf(k) >= 0 ? ' checked' : '') + '><span>' + esc(k) + '</span></label>'; }).join('') + '</div>';
    var at = anchor ? anchor.closest('.field') : document.querySelector('#modal .panel-b .label');
    if (at && at.parentNode) at.parentNode.insertBefore(box, at.nextSibling); else (document.querySelector('#modal .panel-b') || document.body).appendChild(box);
  };
})();

/* ---------- equipment to bring (Social Media and Production) ---------- */
function gearModal(evId){
  var e = S.events.filter(function(x){ return x.id === evId; })[0]; if (!e) return;
  var out = S.inventory.filter(function(i){ return i.eventId === e.id && i.status === 'Out'; }), avail = S.inventory.filter(function(i){ return i.status === 'Available'; }).sort(function(a, b){ return a.name < b.name ? -1 : 1; });
  var ppl = evPeople(e).filter(function(p){ return p.u; }), opts = (ppl.length ? ppl.map(function(p){ return userOf(p.u); }) : S.users.filter(function(u){ return u.active; })).filter(Boolean);
  M = { gear: e.id };
  modal('Equipment to bring', '<div class="sumbox"><b>' + esc(e.title) + '</b><span>' + esc(evShort(e)) + (e.venue ? ' · ' + esc(e.venue) : '') + '</span></div>' +
    (out.length ? '<div class="dsec">Already going</div><ul class="list">' + out.map(function(i){ return '<li class="row"><span class="mark act">' + ic('camera') + '</span><div class="body"><div class="t">' + esc(i.name) + '</div><div class="m">With ' + esc(userName(i.holder)) + (i.dueBack ? ' · back by ' + fDate(i.dueBack) : '') + '</div></div><button type="button" class="btn btn-sm btn-ghost" data-act="gearBack" data-id="' + esc(i.id) + '">Returned</button></li>'; }).join('') + '</ul>' : '') +
    '<div class="dsec">Available now</div>' + (avail.length ? '<div class="skgrid">' + avail.map(function(i){ return '<label class="skopt"><input type="checkbox" name="gear" value="' + esc(i.id) + '"><span>' + esc(i.name) + (i.tag ? ' <small class="hint">' + esc(i.tag) + '</small>' : '') + '</span></label>'; }).join('') + '</div>' : '<p class="hint" style="margin:0">Nothing is available right now.</p>') +
    '<div class="two" style="margin-top:12px"><div class="field"><label for="ggw">Who brings it</label><select class="input" id="ggw" name="holder">' + opts.map(function(u){ return '<option value="' + esc(u.username) + '">' + esc(u.name) + '</option>'; }).join('') + '</select></div>' +
    '<div class="field"><label for="ggd">Due back</label><input class="input" id="ggd" name="dueBack" type="date" value="' + addDays(e.dateTo || e.date, 1) + '"></div></div>',
    '<button type="button" class="btn btn-ghost" data-act="close">Close</button>' + (avail.length ? '<button type="button" class="btn btn-primary" data-act="gearGo">' + ic('check') + 'Check out ticked items</button>' : ''));
}
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="gearModal"],[data-act="gearGo"],[data-act="gearBack"]'); if (!t) return;
  var a = t.dataset.act;
  if (a === 'gearModal') return gearModal(t.dataset.id);
  if (a === 'gearBack'){ var evb = M.gear; t.disabled = true; return act('checkinItem', { id: t.dataset.id }, 'Marked as returned').then(function(){ gearModal(evb); }).catch(function(e){ toast(e.message); t.disabled = false; }); }
  var ids = Array.prototype.map.call(document.querySelectorAll('#modal input[name=gear]:checked'), function(x){ return x.value; });
  if (!ids.length) return toast('Tick at least one item.');
  var holder = document.getElementById('ggw').value, due = document.getElementById('ggd').value, evId = M.gear; t.disabled = true;
  ids.reduce(function(p, id){ return p.then(function(){ return call('checkoutItem', { id: id, holder: holder, dueBack: due, eventId: evId, note: '' }); }); }, Promise.resolve())
    .then(function(){ return refresh(); }).then(function(){ toast(ids.length + ' item' + (ids.length === 1 ? '' : 's') + ' checked out to ' + firstName(holder)); gearModal(evId); })
    .catch(function(e){ toast(e.message); t.disabled = false; });
});
/* event card: who has which gear, and a button for it */
(function(){
  var EC = evCard;
  evCard = function(e){
    var h = EC(e);
    if (inProd()){
      var gear = S.inventory.filter(function(i){ return i.eventId === e.id && i.status === 'Out'; });
      if (gear.length) h = h.replace(/<dt>Gear<\/dt><dd>[^<]*<\/dd>/, '<dt>Gear</dt><dd>' + gear.map(function(i){ return esc(i.name) + ' <span class="hint">(' + esc(firstName(i.holder)) + ')</span>'; }).join(', ') + '</dd>');
      if (e.status !== 'Cancelled') h = h.replace('<div class="acts-row">', '<div class="acts-row"><button type="button" class="btn btn-sm btn-ghost" data-act="gearModal" data-id="' + esc(e.id) + '">' + ic('camera') + 'Equipment</button>');
    }
    return h;
  };
})();

/* ---------- calendar: Mine / My division / Everyone (not locked, just a default) ---------- */
function calScope(){ return S.calScope || (isAdmin() || !S.me.division ? 'all' : 'div'); }
function inMyDiv(u){ var x = userOf(u); return !!x && !!S.me.division && x.division === S.me.division; }
(function(){
  calItems = function(){
    var me = S.me.username, adm = isAdmin(), items = [], live = {}, sc = calScope();
    var keep = function(us, isEvent, e){ if (sc === 'all') return true; if (sc === 'mine') return us.indexOf(me) >= 0;
      return us.some(inMyDiv) || us.indexOf(me) >= 0 || (isEvent && canSched() && evState(e) === 'need') || (isEvent && e.createdBy && inMyDiv(e.createdBy)); };
    S.events.forEach(function(e){ if (e.status === 'Cancelled') return; live[e.id] = 1; var us = evPeople(e).map(function(p){ return p.u; }).filter(Boolean); if (!keep(us, true, e)) return; var st = evState(e); items.push({ s: e.date, e: e.dateTo, gap: evGaps(e), cls: 'b-' + st, t: e.title, un: e.status === 'Pending', mine: us.indexOf(me) >= 0, pr: st === 'need' ? 0 : st === 'wait' ? 1 : 2 }); });
    activeTOs().forEach(function(t){ if ((t.eventId && live[t.eventId]) || isOffsetTO(t)) return; var us = t.usernames || []; if (!keep(us)) return; items.push({ s: t.dateFrom, e: t.dateTo, cls: 'b-to', t: t.event, mine: us.indexOf(me) >= 0, pr: 3 }); });
    S.leaves.forEach(function(l){ if (/^ADJ/.test(l.type) || !keep([l.username])) return; var mm = l.username === me; items.push({ s: l.dateFrom, e: l.dateTo, cls: 'b-lv', t: (adm && !mm ? firstName(l.username) + ' · ' : '') + leaveName(l.type), mine: mm, pr: 4 }); });
    S.entries.forEach(function(e){ if (e.type !== 'USE' || e.status === 'Rejected' || !keep([e.username])) return; var mm = e.username === me; items.push({ s: e.date, e: e.date, cls: 'b-lv', t: (adm && !mm ? firstName(e.username) + ' · ' : '') + 'Day off', un: e.status === 'Pending', mine: mm, pr: 4 }); });
    if (!adm) S.board.forEach(function(b){ if (b.username === me || !keep([b.username])) return; items.push({ s: b.from, e: b.to, cls: 'b-lv', t: firstName(b.username) + ' · ' + (b.kind === 'leave' ? 'On leave' : 'Day off'), pr: 4 }); });
    return items;
  };
  var VC = viewCalendar;
  viewCalendar = function(){
    var v = VC(), sc = calScope();
    var seg = '<div class="tabs calscope" role="group" aria-label="Show on the calendar">' + [['mine', 'Mine'], ['div', 'My division'], ['all', 'Everyone']].filter(function(o){ return o[0] !== 'div' || S.me.division; })
      .map(function(o){ return '<button type="button" data-act="calScope" data-s="' + o[0] + '" aria-pressed="' + (sc === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
    v.body = v.body.replace(/<label class="keep" style="font-size:13.5px"><input type="checkbox" id="calMine"[^>]*>Only mine<\/label>/, seg);
    if (canSkills()) v.body = v.body.replace('<div class="row-btns cal-rtools">', '<div class="row-btns cal-rtools"><button type="button" class="btn btn-sm btn-ghost" data-act="skillsModal">' + ic('users') + 'Staff skills</button><button type="button" class="btn btn-sm btn-ghost" data-act="fairnessModal">' + ic('chart') + 'Fairness</button>');
    return v;
  };
})();
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="calScope"]'); if (!t) return; S.calScope = t.dataset.s; render(); });

(function(){
  var st = document.createElement('style');
  st.textContent = '.skchips{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.skc{font-size:12px;font-weight:600;padding:1px 7px;border-radius:999px;background:var(--surface-2);color:var(--ink-2);border:1px solid var(--line)}' +
    '.is-busy{opacity:.7}.hint.busy{color:var(--red)}' +
    '.sugrow{display:grid;gap:6px;margin:8px 0}.sugrow>b{font-size:13px}.sugppl{display:flex;flex-wrap:wrap;gap:6px}' +
    '.sugp{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line-strong);background:var(--surface);color:var(--ink);border-radius:12px;padding:6px 10px;cursor:pointer;font:inherit;text-align:left;min-height:40px;transition:background .15s,transform .12s var(--ease-out,ease-out)}' +
    '.sugp span{display:flex;flex-direction:column;line-height:1.2;font-weight:600;font-size:13.5px}.sugp small{font-weight:500;font-size:12px;color:var(--muted)}.sugp svg{width:16px;height:16px;flex:none}' +
    '.sugp.on{background:var(--brand-soft);border-color:var(--brand);color:var(--brand-strong)}.sugp.busy small{color:var(--red)}.sugp:active{transform:scale(.97)}' +
    '.tosug{margin-top:10px;padding:10px 12px;border:1px dashed var(--line-strong);border-radius:12px}' +
    '.skrow{border:0;padding:0;margin:0 0 10px}.skrow legend{font-weight:600;font-size:14px;margin-bottom:6px}.skgrid{display:flex;flex-wrap:wrap;gap:6px}' +
    '.skopt{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line-strong);border-radius:999px;padding:6px 12px;cursor:pointer;font-size:13.5px;min-height:36px}.skopt:has(input:checked){background:var(--brand-soft);border-color:var(--brand);color:var(--brand-strong);font-weight:600}' +
    '.calscope{flex:none}@media (pointer:coarse){.sugp,.skopt{min-height:44px}}';
  document.head.appendChild(st);
})();

/* =====================================================================
   v47: inventory as kits (Camera + Lens + SD card + Battery + others),
   how many are left on any date, and which dates need equipment
   ===================================================================== */
INV_CATS = ['Camera', 'Lens', 'SD card', 'Battery', 'Drone', 'Tripod and Support', 'Audio', 'Lighting', 'Computer', 'Accessory', 'Other'];
var KIT = ['Camera', 'Lens', 'SD card', 'Battery'];
var CAT_PLURAL = { 'Camera': 'Cameras', 'Lens': 'Lenses', 'SD card': 'SD cards', 'Battery': 'Batteries', 'Drone': 'Drones', 'Tripod and Support': 'Tripods', 'Audio': 'Audio', 'Lighting': 'Lights', 'Computer': 'Computers', 'Accessory': 'Accessories', 'Other': 'Other' };
var GEAR_NEEDS = ['Photo Documentation', 'Video Documentation', 'Livestreaming'];
ICONS.lens = '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 4v4M18.9 8l-3.5 2M18.9 16l-3.5-2"/>';
ICONS.sd = '<path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M10 3v4M13 3v4M16 5v2"/>';
ICONS.battery = '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4"/><path d="M7 10v4M11 10v4"/>';
ICONS.drone = '<circle cx="5.5" cy="5.5" r="2.5"/><circle cx="18.5" cy="5.5" r="2.5"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/><path d="M8 8l2.5 2.5M16 8l-2.5 2.5M8 16l2.5-2.5M16 16l-2.5-2.5"/><rect x="10" y="10" width="4" height="4" rx="1"/>';
ICONS.tripod = '<path d="M12 4v6M12 10l-6 10M12 10l6 10M12 10v10"/><rect x="9" y="3" width="6" height="3" rx="1"/>';
ICONS.mic = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>';
ICONS.bulb = '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>';
ICONS.laptop = '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>';
var CAT_IC = { 'Camera': 'camera', 'Lens': 'lens', 'SD card': 'sd', 'Battery': 'battery', 'Drone': 'drone', 'Tripod and Support': 'tripod', 'Audio': 'mic', 'Lighting': 'bulb', 'Computer': 'laptop', 'Accessory': 'plus', 'Other': 'plus' };
function catOf(i){ var c = i.category || 'Other'; if (c === 'Storage and Cards') return 'SD card'; return INV_CATS.indexOf(c) >= 0 ? c : 'Other'; }

/* is this item free on a date? (out and not due back yet, broken, or planned for another event that day) */
function gearPlannedOn(itemId, d, exceptEv){
  return (S.events || []).filter(function(e){ return e.id !== exceptEv && e.status !== 'Cancelled' && (e.gear || []).indexOf(itemId) >= 0 && e.date <= d && (e.dateTo || e.date) >= d; })[0] || null;
}
function gearFree(i, d, exceptEv){
  if (i.status === 'Repair' || i.status === 'Missing') return false;
  if (i.status === 'Out'){ if (!(exceptEv && i.eventId === exceptEv) && (!i.dueBack || i.dueBack >= d)) return false; }
  return !gearPlannedOn(i.id, d, exceptEv);
}
function gearFreeRange(i, d1, d2, exceptEv){ for (var d = d1; d <= (d2 || d1); d = addDays(d, 1)){ if (!gearFree(i, d, exceptEv)) return false; if (d > addDays(d1, 31)) break; } return true; }
function stockOn(d){
  var o = {}; INV_CATS.forEach(function(c){ o[c] = { total: 0, free: 0 }; });
  S.inventory.forEach(function(i){ var c = catOf(i); o[c].total++; if (gearFree(i, d)) o[c].free++; });
  return o;
}
function kitText(ids){
  var by = {}; ids.forEach(function(id){ var i = S.inventory.filter(function(x){ return x.id === id; })[0]; if (!i) return; var c = catOf(i); by[c] = (by[c] || 0) + 1; });
  return INV_CATS.filter(function(c){ return by[c]; }).map(function(c){ return (by[c] > 1 ? by[c] + ' ' + CAT_PLURAL[c].toLowerCase() : c); }).join(' + ');
}
function needsGear(e){ return (e.needs || []).some(function(n){ return GEAR_NEEDS.indexOf(n) >= 0; }); }

/* ---------- the Inventory page ---------- */
viewInventory = function(){
  var F = S.invF || 'all', C = S.invCat || '', Q = (S.invQ || '').toLowerCase(), td = today(), D = S.invDay || td;
  var all = S.inventory.slice().sort(function(a, b){ return INV_CATS.indexOf(catOf(a)) - INV_CATS.indexOf(catOf(b)) || (a.name < b.name ? -1 : 1); });
  var n = { Available: 0, Out: 0, bad: 0, over: 0 }; all.forEach(function(i){ if (i.status === 'Available') n.Available++; else if (i.status === 'Out') n.Out++; else n.bad++; if (invOverdue(i)) n.over++; });
  var tiles = '<div class="tiles cal4" style="margin-bottom:16px">' + [
    ['all', 'Equipment', 'camera', String(all.length), 'Items on the list', ''],
    ['Available', 'Available now', 'check', String(n.Available), 'On the shelf', 'ok'],
    ['Out', 'Checked out', 'clock', String(n.Out), n.over ? n.over + ' overdue' : 'None overdue', n.over ? 'warn' : ''],
    ['attention', 'Needs attention', 'flag', String(n.bad + n.over), 'Repair, missing or overdue', n.bad + n.over ? 'bad' : '']
  ].map(function(x){ return tile(x[1], x[3], x[4], x[5], x[2], 'data-act="invF" data-f="' + x[0] + '" aria-pressed="' + (F === x[0]) + '"'); }).join('') + '</div>';

  // The counts and filters live on the equipment list (tabs) and problems show inside "What is free",
  // so there is no separate row of summary tiles.
  var stTabs = '<div class="tabs" role="group" aria-label="Show equipment">' + [['all', 'All', all.length], ['Available', 'Available', n.Available], ['Out', 'Checked out', n.Out], ['attention', 'Needs attention', n.bad + n.over]]
    .map(function(x){ return '<button type="button" data-act="invF" data-f="' + x[0] + '" aria-pressed="' + (F === x[0]) + '">' + x[1] + ' · ' + x[2] + '</button>'; }).join('') + '</div>';
  var probs = [n.over ? n.over + ' overdue' : '', n.bad ? n.bad + ' in repair or missing' : ''].filter(Boolean).join(' · ');
  var alertNote = probs ? '<div class="warn-note inv-alert">' + ic('flag') + '<span><b>Needs attention:</b> ' + probs + '</span><button type="button" class="btn btn-sm btn-ghost" data-act="invSheet" data-c="attention" aria-haspopup="dialog">Show</button></div>' : '';

  // the kit: Camera + Lens + SD card + Battery, how many of each are free on the chosen day
  var st = stockOn(D), kits = Math.min.apply(null, KIT.map(function(c){ return st[c].free; }));
  var card = function(c, big){ var x = st[c], pct = x.total ? Math.round(100 * x.free / x.total) : 0, low = x.total && x.free === 0;
    return '<button type="button" class="kcard' + (big ? ' big' : '') + (low ? ' low' : '') + '" data-act="invSheet" data-c="' + esc(c) + '" aria-haspopup="dialog">' +
      '<span class="kic">' + ic(CAT_IC[c] || 'camera') + '</span><span class="kname">' + esc(CAT_PLURAL[c]) + '</span>' +
      '<span class="knum"><b>' + x.free + '</b><small> of ' + x.total + ' free</small></span><span class="kbar" aria-hidden="true"><i style="width:' + pct + '%"></i></span></button>'; };
  var others = INV_CATS.filter(function(c){ return KIT.indexOf(c) < 0 && st[c].total; });
  var kitPanel = '<section class="panel kitpanel"><div class="panel-h"><h2>' + ic('camera') + 'What is free</h2><div class="row-btns"><button type="button" class="btn btn-sm btn-ghost" data-act="invSheet" data-c="all" aria-haspopup="dialog">' + ic('list') + 'All equipment</button><label class="hint" for="invDay" style="margin:0">On</label><input class="input" type="date" id="invDay" value="' + D + '" style="width:auto;margin:0">' + (D !== td ? '<button type="button" class="btn btn-sm btn-ghost" data-act="invToday">Today</button>' : '') + '</div></div>' +
    '<div class="kitrow">' + KIT.map(function(c, i){ return (i ? '<span class="kplus" aria-hidden="true">+</span>' : '') + card(c, true); }).join('') + '</div>' +
    '<div class="kitsum"><b>' + kits + '</b> full kit' + (kits === 1 ? '' : 's') + ' ready ' + (D === td ? 'today' : 'on ' + fDate(D, { weekday:'short', month:'short', day:'numeric' })) + ' <span class="hint">(camera + lens + SD card + battery)</span></div>' +
    (others.length ? '<div class="kitrow small"><span class="hint" style="align-self:center">Also</span>' + others.map(function(c){ return card(c, false); }).join('') + '</div>' : '') + '</section>';

  // which dates need equipment (next 3 weeks)
  var lim = addDays(td, 21), ups = (S.events || []).filter(function(e){ return e.status !== 'Cancelled' && (e.dateTo || e.date) >= td && e.date <= lim && (needsGear(e) || (e.gear || []).length); }).sort(evSort);
  var byDay = {}; ups.forEach(function(e){ var k = e.date < td ? td : e.date; (byDay[k] = byDay[k] || []).push(e); });
  // the next 4 dates show; the rest open with "Show N more dates"
  var needDays = Object.keys(byDay).sort(), needMore = needDays.length - 4;
  var needs = needDays.map(function(d, di){
    var evs = byDay[d], s2 = stockOn(d), want = evs.filter(function(e){ return needsGear(e) && !(e.gear || []).length; }).length, short = want > 0 && s2.Camera.free < want;
    return '<div class="nday' + (di >= 4 && !S.needAll ? ' shut' : '') + '"><div class="ndate' + (short ? ' bad' : '') + '"><b>' + fDate(d, { day:'numeric' }) + '</b><span>' + fDate(d, { month:'short' }) + '</span><small>' + fDate(d, { weekday:'short' }) + '</small></div><div class="nlist">' +
      evs.map(function(e){ var g = e.gear || [], who = e.gearHolder && userOf(e.gearHolder);
        return '<div class="nev"><div class="grow"><b><button type="button" class="lnk" data-act="evPick" data-id="' + esc(e.id) + '">' + esc(e.title) + '</button></b><div class="hint">' + esc((e.needs || []).filter(function(x){ return GEAR_NEEDS.indexOf(x) >= 0; }).join(', ') || 'Equipment planned') + (e.venue ? ' · ' + esc(e.venue) : '') + '</div>' +
          (g.length ? '<div class="kitline">' + ic('check') + esc(kitText(g)) + (who ? ' <span class="hint">· ' + esc(who.name) + '</span>' : '') + '</div>' : '<div class="kitline none">' + ic('flag') + 'No equipment planned yet</div>') + '</div>' +
          '<button type="button" class="btn btn-sm ' + (g.length ? 'btn-ghost' : 'btn-primary') + '" data-act="gearModal" data-id="' + esc(e.id) + '">' + (g.length ? 'Change' : 'Plan kit') + '</button></div>'; }).join('') +
      '<div class="hint nstock">' + s2.Camera.free + ' camera' + (s2.Camera.free === 1 ? '' : 's') + ' free that day' + (short ? ' · <b style="color:var(--red)">not enough for ' + want + ' event' + (want === 1 ? '' : 's') + '</b>' : '') + '</div></div></div>'; }).join('');
  if (needMore > 0) needs += '<div class="nmore"><button type="button" class="btn btn-sm btn-ghost" data-act="needAll" aria-expanded="' + !!S.needAll + '">' + ic(S.needAll ? 'minus' : 'plus') + (S.needAll ? 'Show fewer dates' : 'Show ' + needMore + ' more date' + (needMore === 1 ? '' : 's')) + '</button></div>';
  var needPanel = panel('Dates that need equipment', 'cal', needs ? '<div class="ndays">' + needs + '</div>' : empty('cal', 'Nothing coming up', 'Events in the next 3 weeks that need photo, video or livestream show here.'), '<span class="hint">Next 3 weeks</span>', '');

  // the list, grouped in kit order
  var list = all.filter(function(i){
    if (C && catOf(i) !== C) return false;
    if ((F === 'Available' || F === 'Out') && i.status !== F) return false;
    if (F === 'attention' && !(i.status === 'Repair' || i.status === 'Missing' || invOverdue(i))) return false;
    if (Q){ var u = i.holder && userOf(i.holder); if ((i.name + ' ' + catOf(i) + ' ' + (i.tag || '') + ' ' + (i.serial || '') + ' ' + (u ? u.name : '')).toLowerCase().indexOf(Q) < 0) return false; }
    return true; });
  var groups = INV_CATS.map(function(c){ var g = list.filter(function(i){ return catOf(i) === c; }); if (!g.length) return '';
    var fr = g.filter(function(i){ return gearFree(i, td); }).length;
    return '<li class="invgrp"><span class="kic">' + ic(CAT_IC[c] || 'camera') + '</span><b>' + esc(CAT_PLURAL[c]) + '</b><span class="hint">' + fr + ' of ' + g.length + ' free today</span></li>' + g.map(invRow).join(''); }).join('');
  var body = '<div class="mcbar"><input class="input" id="invQ" type="search" value="' + esc(S.invQ || '') + '" placeholder="Search name, tag, serial or person" aria-label="Search equipment" style="max-width:340px;margin:0">' + stTabs + (C ? '<button type="button" class="btn btn-sm btn-ghost" data-act="invCat" data-c="">' + ic('x') + 'Showing ' + esc(CAT_PLURAL[C]) + '</button>' : '') + '</div>' +
    (list.length ? '<ul style="list-style:none;margin:0;padding:0">' + groups + '</ul>' : empty('camera', all.length ? 'No equipment matches' : 'No equipment yet', all.length ? 'Try another filter or search.' : 'Add cameras first, then lenses, SD cards and batteries, then drones, tripods and the rest.', '<button type="button" class="btn btn-primary" data-act="invNew">' + ic('plus') + 'Add equipment</button>'));
  return { eyebrow: 'Production', title: 'Inventory', sub: 'What is free, what is out, and which dates need equipment.',
    actions: '<button type="button" class="btn btn-sun" data-act="invNew">' + ic('plus') + 'Add equipment</button>',
    // the equipment list lives in sheets now (tap a card, "All equipment" or the notice); the page keeps only an empty-state prompt
    body: (all.length ? kitPanel.replace(/<\/section>$/, alertNote + '</section>') + needPanel : '') + (all.length ? '' : panel('Equipment', 'camera', empty('camera', 'No equipment yet', 'Add cameras first, then lenses, SD cards and batteries, then drones, tripods and the rest.', '<button type="button" class="btn btn-primary" data-act="invNew">' + ic('plus') + 'Add equipment</button>'), '', '')) };
};
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="invCat"],[data-act="invToday"]'); if (!t) return;
  if (t.dataset.act === 'invToday'){ S.invDay = ''; render(); return; }
  S.invCat = S.invCat === t.dataset.c ? '' : t.dataset.c; render();
  var l = document.querySelector('.invgrp'); if (l && S.invCat) l.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
document.addEventListener('change', function(ev){ if (ev.target.id === 'invDay'){ S.invDay = ev.target.value; render(); } });

/* ---------- plan a kit for an event: Camera + Lens + SD card + Battery + others ---------- */
gearModal = function(evId){
  var e = S.events.filter(function(x){ return x.id === evId; })[0]; if (!e) return;
  var d1 = e.date, d2 = e.dateTo || e.date, plan = (e.gear || []).slice(), out = S.inventory.filter(function(i){ return i.eventId === e.id && i.status === 'Out'; });
  var ppl = evPeople(e).filter(function(p){ return p.u; }).map(function(p){ return userOf(p.u); }).filter(Boolean), opts = ppl.length ? ppl : S.users.filter(function(u){ return u.active; });
  var holder = e.gearHolder || (ppl[0] && ppl[0].username) || S.me.username;
  if (!opts.some(function(u){ return u.username === holder; }) && userOf(holder)) opts = [userOf(holder)].concat(opts);
  M = { gear: e.id };
  var step = function(c, i){
    var items = S.inventory.filter(function(x){ return catOf(x) === c && (plan.indexOf(x.id) >= 0 || gearFreeRange(x, d1, d2, e.id)); });
    var busy = S.inventory.filter(function(x){ return catOf(x) === c && items.indexOf(x) < 0; }).length;
    if (!items.length && !busy && KIT.indexOf(c) < 0) return '';
    return '<div class="kstep"><div class="kstep-h"><span class="kn">' + (i < KIT.length ? i + 1 : '+') + '</span><span class="kic">' + ic(CAT_IC[c] || 'camera') + '</span><b>' + esc(c) + '</b><span class="hint">' + items.length + ' free' + (busy ? ' · ' + busy + ' busy' : '') + '</span></div>' +
      (items.length ? '<div class="kchips">' + items.map(function(x){ var on = plan.indexOf(x.id) >= 0; return '<label class="kchip"><input type="checkbox" name="gear" value="' + esc(x.id) + '"' + (on ? ' checked' : '') + '><span>' + esc(x.name) + (x.tag ? '<small>' + esc(x.tag) + '</small>' : '') + '</span></label>'; }).join('') + '</div>'
        : '<p class="hint" style="margin:4px 0 0">None free on ' + (d1 === d2 ? 'that day' : 'those days') + '.</p>') + '</div>';
  };
  var steps = KIT.map(step).join('<div class="kjoin" aria-hidden="true">+</div>') + '<div class="kjoin" aria-hidden="true">+</div><div class="dsec" style="margin-top:4px">Others</div>' + INV_CATS.filter(function(c){ return KIT.indexOf(c) < 0; }).map(function(c){ return step(c, 99); }).join('');
  var started = d1 <= today();
  modal('Equipment for this event', '<div class="sumbox"><b>' + esc(e.title) + '</b><span>' + esc(evShort(e)) + (e.venue ? ' · ' + esc(e.venue) : '') + '</span></div>' +
    '<div class="kformula" id="kformula" aria-live="polite"></div>' +
    (out.length ? '<div class="dsec">Handed out</div><ul class="list">' + out.map(function(i){ return '<li class="row"><span class="mark act">' + ic(CAT_IC[catOf(i)] || 'camera') + '</span><div class="body"><div class="t">' + esc(i.name) + '</div><div class="m">With ' + esc(userName(i.holder)) + (i.dueBack ? ' · back by ' + fDate(i.dueBack) : '') + '</div></div><button type="button" class="btn btn-sm btn-ghost" data-act="gearBack" data-id="' + esc(i.id) + '">Returned</button></li>'; }).join('') + '</ul>' : '') +
    steps +
    '<div class="field" style="margin-top:12px"><label for="ggw">Who brings it</label><select class="input" id="ggw">' + opts.map(function(u){ return '<option value="' + esc(u.username) + '"' + (u.username === holder ? ' selected' : '') + '>' + esc(u.name) + '</option>'; }).join('') + '</select></div>' +
    '<p class="hint" style="margin:0">Planning keeps these free for this event. ' + (started ? 'Hand out marks them checked out now.' : 'Hand them out on the day.') + '</p>',
    '<button type="button" class="btn btn-ghost" data-act="close">Close</button>' + (started ? '<button type="button" class="btn btn-ghost" data-act="gearHand">' + ic('check') + 'Hand out now</button>' : '') + '<button type="button" class="btn btn-primary" data-act="gearSave">Save plan</button>');
  kitFormula();
};
function kitFormula(){
  var box = document.getElementById('kformula'); if (!box) return;
  var ids = Array.prototype.map.call(document.querySelectorAll('#modal input[name=gear]:checked'), function(x){ return x.value; });
  var by = {}; ids.forEach(function(id){ var i = S.inventory.filter(function(x){ return x.id === id; })[0]; if (i){ var c = catOf(i); by[c] = (by[c] || 0) + 1; } });
  box.innerHTML = KIT.map(function(c){ var n = by[c] || 0; return '<span class="kf' + (n ? ' on' : '') + '">' + ic(CAT_IC[c]) + esc(c) + (n > 1 ? ' ×' + n : '') + '</span>'; }).join('<span class="kfp">+</span>') +
    INV_CATS.filter(function(c){ return KIT.indexOf(c) < 0 && by[c]; }).map(function(c){ return '<span class="kfp">+</span><span class="kf on">' + esc(c) + (by[c] > 1 ? ' ×' + by[c] : '') + '</span>'; }).join('') +
    '<span class="kfsum">' + (ids.length ? ids.length + ' item' + (ids.length === 1 ? '' : 's') : 'Nothing picked yet') + (KIT.every(function(c){ return by[c]; }) ? ' · full kit' : '') + '</span>';
}
document.addEventListener('change', function(ev){ if (ev.target.name === 'gear' && ev.target.closest('#modal')) kitFormula(); });
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="gearSave"],[data-act="gearHand"]'); if (!t) return;
  var evId = M.gear, ids = Array.prototype.map.call(document.querySelectorAll('#modal input[name=gear]:checked'), function(x){ return x.value; }), holder = (document.getElementById('ggw') || {}).value || '';
  var e = S.events.filter(function(x){ return x.id === evId; })[0]; if (!e) return;
  t.disabled = true;
  var p = call('planGear', { id: evId, items: ids, holder: holder });
  if (t.dataset.act === 'gearHand') p = p.then(function(){ return ids.filter(function(id){ var i = S.inventory.filter(function(x){ return x.id === id; })[0]; return i && i.status === 'Available'; })
    .reduce(function(q, id){ return q.then(function(){ return call('checkoutItem', { id: id, holder: holder, dueBack: addDays(e.dateTo || e.date, 1), eventId: evId, note: '' }); }); }, Promise.resolve()); });
  p.then(function(){ return refresh(); }).then(function(){ toast(t.dataset.act === 'gearHand' ? 'Handed out to ' + firstName(holder) : (ids.length ? 'Kit planned: ' + kitText(ids) : 'Plan cleared')); closeModal(); })
    .catch(function(err){ toast(err.message); t.disabled = false; });
});
/* event card: the planned kit */
(function(){
  var EC = evCard;
  evCard = function(e){
    var h = EC(e), g = e.gear || [];
    if (g.length && inProd()) h = h.replace(/(<dt>Needed<\/dt><dd>)/, '<dt>Kit</dt><dd>' + esc(kitText(g)) + (e.gearHolder ? ' <span class="hint">(' + esc(firstName(e.gearHolder)) + ')</span>' : '') + '</dd>$1');
    return h;
  };
})();

(function(){
  var st = document.createElement('style');
  st.textContent =
    '.kitpanel .panel-h .row-btns{gap:8px;align-items:center}' +
    '.kitrow{display:flex;align-items:stretch;gap:8px;padding:14px 18px 6px;flex-wrap:wrap}.kitrow.small{padding-top:4px;padding-bottom:16px}.kitrow.small .kcard{flex:0 1 150px}' +
    '.kplus{align-self:center;font:800 22px/1 var(--f-display,inherit);color:var(--muted)}' +
    '.kcard{flex:1 1 140px;display:grid;grid-template-columns:auto 1fr;grid-template-areas:"ic name" "num num" "bar bar";gap:6px 8px;text-align:left;border:1px solid var(--line-strong);background:var(--surface);border-radius:14px;padding:12px;cursor:pointer;font:inherit;color:var(--ink);transition:transform .12s var(--ease-out,ease-out),border-color .15s}' +
    '.kcard:active{transform:scale(.97)}.kcard.on{border-color:var(--brand);box-shadow:inset 0 0 0 1px var(--brand)}.kcard.low .knum b{color:var(--red)}' +
    '.kic{grid-area:ic;display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:var(--brand-soft);color:var(--brand-strong)}.kic svg{width:18px;height:18px}' +
    '.kname{grid-area:name;align-self:center;font-weight:700;font-size:13px}.knum{grid-area:num}.knum b{font:800 26px/1 var(--f-display,inherit);font-variant-numeric:tabular-nums}.kcard:not(.big) .knum b{font-size:18px}.knum small{color:var(--muted);font-size:12px}' +
    '.kbar{grid-area:bar;height:5px;border-radius:99px;background:var(--surface-2);overflow:hidden}.kbar i{display:block;height:100%;background:var(--brand)}.kcard.low .kbar i{background:var(--red)}' +
    '.kitsum{padding:4px 18px 14px;font-size:14px}.kitsum b{font-variant-numeric:tabular-nums}' +
    '.ndays{display:grid}.nday{display:grid;grid-template-columns:64px 1fr;gap:12px;padding:12px 18px;border-top:1px solid var(--line)}.nday:first-child{border-top:0}' +
    '.ndate{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;border-radius:12px;background:var(--surface-2);padding:6px 4px;height:max-content}.ndate b{font:800 22px/1 var(--f-display,inherit)}.ndate span{font-size:12px;font-weight:700;text-transform:uppercase}.ndate small{font-size:12px;color:var(--muted)}.ndate.bad{background:var(--red-soft);color:var(--red)}' +
    '.nlist{display:grid;gap:8px;min-width:0}.nev{display:flex;gap:10px;align-items:flex-start;justify-content:space-between}.nev .grow{min-width:0}' +
    '.kitline{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--brand-strong);margin-top:4px;flex-wrap:wrap}.kitline svg{width:14px;height:14px}.kitline.none{color:var(--gold)}' +
    '.invgrp{display:flex;align-items:center;gap:10px;padding:14px 4px 6px;border-top:1px solid var(--line);margin-top:6px}.invgrp:first-child{border-top:0;margin-top:0}.invgrp .hint{margin-left:auto}' +
    '.kformula{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:10px 12px;border-radius:12px;background:var(--surface-2);margin:10px 0;position:sticky;top:0;z-index:2}' +
    '.kf{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:600;padding:4px 10px;border-radius:999px;border:1px dashed var(--line-strong);color:var(--muted)}.kf svg{width:14px;height:14px}.kf.on{border-style:solid;border-color:var(--brand);background:var(--brand-soft);color:var(--brand-strong)}' +
    '.kfp{font-weight:800;color:var(--muted)}.kfsum{margin-left:auto;font-size:12.5px;color:var(--muted)}' +
    '.kstep{border:1px solid var(--line);border-radius:14px;padding:10px 12px}.kstep-h{display:flex;align-items:center;gap:8px;margin-bottom:8px}.kstep-h .hint{margin-left:auto}.kstep-h .kic{width:26px;height:26px}' +
    '.kn{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--ink);color:var(--surface);font-size:12px;font-weight:800}' +
    '.kjoin{text-align:center;font:800 18px/1 var(--f-display,inherit);color:var(--muted);margin:4px 0}' +
    '.kchips{display:flex;flex-wrap:wrap;gap:6px}.kchip{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line-strong);border-radius:12px;padding:8px 12px;cursor:pointer;font-size:13.5px;min-height:40px}' +
    '.kchip span{display:flex;flex-direction:column;line-height:1.2;font-weight:600}.kchip small{font-weight:500;color:var(--muted);font-size:12px}.kchip:has(input:checked){background:var(--brand-soft);border-color:var(--brand);color:var(--brand-strong)}' +
    '@media (max-width:640px){.kitrow{padding:12px 12px 4px}.kplus{display:none}.kcard{flex:1 1 calc(50% - 8px)}.nday{grid-template-columns:52px 1fr;padding:12px}.nev{flex-direction:column}}' +
    '@media (pointer:coarse){.kchip{min-height:44px}}';
  document.head.appendChild(st);
})();

(function(){
  var IR = invRow; invRow = function(i){ var h = IR(i); return i.category === catOf(i) ? h : h.replace('<div class="hint">' + esc(i.category), '<div class="hint">' + esc(catOf(i))); };
})();

/* Add or edit equipment. The type is one tap (no dropdown to scroll), it starts on the last type used
   (or the type the page is filtered by), optional details are folded away, and "Add & add another"
   keeps the form open with the same type so several items can be entered in a row. */
var INV_SHORT = { 'Tripod and Support': 'Tripod' };
invModal = function(id){
  var i = id ? S.inventory.filter(function(x){ return x.id === id; })[0] : null;
  var cat = i ? catOf(i) : (S.invCat || lGet('pio_inv_cat') || 'Camera'); if (INV_CATS.indexOf(cat) < 0) cat = 'Camera';
  var hist = i ? (i.history || []).slice(0, 5).map(function(h){ var u = h.who && userOf(h.who); return '<li class="hint">' + esc(fDate(String(h.at).slice(0, 10), { month:'short', day:'numeric' })) + ' · ' + esc(h.act) + (u ? ' · ' + esc(u.name) : '') + (h.note ? ' · ' + esc(h.note) : '') + '</li>'; }).join('') : '';
  var more = i && (i.tag || i.serial || i.note); M.added = 0;
  var types = '<fieldset class="typepick"><legend>Type</legend><div class="tgrid">' + INV_CATS.map(function(c, k){
    return '<input type="radio" name="category" id="ivc' + k + '" value="' + esc(c) + '"' + (c === cat ? ' checked' : '') + ' required><label for="ivc' + k + '">' + ic(CAT_IC[c] || 'camera') + '<span>' + esc(INV_SHORT[c] || c) + '</span></label>'; }).join('') + '</div></fieldset>';
  modal(i ? 'Edit equipment' : 'Add equipment',
    '<input type="hidden" name="id" value="' + esc(i ? i.id : '') + '">' + types +
    '<div class="field"><label for="ivn">Name</label><input class="input" id="ivn" name="name" maxlength="120" value="' + esc(i ? i.name : '') + '" placeholder="e.g. Sony A7 III" autocomplete="off" required></div>' +
    '<details class="ivmore"' + (more ? ' open' : '') + '><summary>More details <span class="hint">(optional: asset tag, serial number, notes)</span></summary>' +
      '<div class="two"><div class="field"><label for="ivt">Asset tag</label><input class="input" id="ivt" name="tag" maxlength="40" value="' + esc(i ? i.tag || '' : '') + '"></div>' +
      '<div class="field"><label for="ivs">Serial number</label><input class="input" id="ivs" name="serial" maxlength="60" value="' + esc(i ? i.serial || '' : '') + '"></div></div>' +
      '<div class="field"><label for="ivo">Notes</label><input class="input" id="ivo" name="note" maxlength="300" value="' + esc(i ? i.note || '' : '') + '" placeholder="Condition, what is in the bag, etc."></div></details>' +
    (i && i.status === 'Available' ? '<div class="ivstat"><span class="hint">Damaged or not working?</span><button type="button" class="btn btn-sm btn-ghost" data-act="invRepair" data-id="' + esc(i.id) + '">' + ic('flag') + 'Send for repair</button></div>' : '') +
    (hist ? '<div class="dsec">Recent history</div><ul style="margin:0;padding-left:18px">' + hist + '</ul>' : '') +
    (i ? '' : '<p class="hint" id="ivDone" aria-live="polite" style="margin:0"></p>'),
    (i && isAdmin() ? '<button type="button" class="btn btn-danger" data-act="invDel" data-id="' + i.id + '">' + ic('trash') + 'Delete</button>' : '') +
    (i ? '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Save</button>'
       : '<button class="btn btn-ghost" type="submit" data-again="1" title="Save it and keep this form open for the next item">' + ic('plus') + 'Add another</button><button class="btn btn-primary" type="submit">Add equipment</button>'), 'saveItem');
  if (!i){ var n = document.getElementById('ivn'); if (n) n.focus(); }
};
/* Equipment sheets: tapping a type card (Cameras, Lenses...), "All equipment" or the attention notice opens
   the items in a sheet with their actions. The sheet redraws itself when data changes (return, check out...). */
function invSheetItems(mode, f, q){
  q = (q || '').trim().toLowerCase();
  return S.inventory.filter(function(i){
    if (mode === 'attention') { if (!(i.status === 'Repair' || i.status === 'Missing' || invOverdue(i))) return false; }
    else if (mode !== 'all' && catOf(i) !== mode) return false;
    if (mode === 'all' && f === 'Available' && i.status !== 'Available') return false;
    if (mode === 'all' && f === 'Out' && i.status !== 'Out') return false;
    if (mode === 'all' && f === 'attention' && !(i.status === 'Repair' || i.status === 'Missing' || invOverdue(i))) return false;
    if (q){ var u = i.holder && userOf(i.holder); if ((i.name + ' ' + catOf(i) + ' ' + (i.tag || '') + ' ' + (i.serial || '') + ' ' + (u ? u.name : '')).toLowerCase().indexOf(q) < 0) return false; }
    return true;
  }).sort(function(a, b){ return INV_CATS.indexOf(catOf(a)) - INV_CATS.indexOf(catOf(b)) || (a.name < b.name ? -1 : 1); });
}
function invSheetList(){
  var items = invSheetItems(M.sheet, M.sheetF, M.sheetQ), grouped = M.sheet === 'all' || M.sheet === 'attention', last = '', html = '';
  items.forEach(function(i){ var c = catOf(i); if (grouped && c !== last){ last = c; html += '<li class="invgrp"><span class="kic">' + ic(CAT_IC[c] || 'camera') + '</span><b>' + esc(CAT_PLURAL[c]) + '</b></li>'; }
    // the sheet title or group heading already names the type, so the row does not repeat it
    var cn = esc(c), row = invRow(i).replace('<div class="hint">' + cn + ' · ', '<div class="hint">').replace('<div class="hint">' + cn + '</div>', '');
    html += row; });
  return html || '<li class="hint" style="padding:18px 4px;text-align:center">' + (M.sheetQ ? 'No equipment matches.' : M.sheet === 'attention' || M.sheetF === 'attention' ? 'Nothing needs attention.' : M.sheetF === 'Out' ? 'Nothing is checked out.' : M.sheetF === 'Available' ? 'Nothing is available right now.' : 'None yet. Use Add to put the first one on the list.') + '</li>';
}
function invSheetTabs(){
  var all = S.inventory, cnt = function(f){ return invSheetItems('all', f, '').length; };
  return '<div class="tabs" role="group" aria-label="Show equipment">' + [['all', 'All', all.length], ['Available', 'Available', cnt('Available')], ['Out', 'Checked out', cnt('Out')], ['attention', 'Needs attention', cnt('attention')]]
    .map(function(x){ return '<button type="button" data-act="invSheetF" data-f="' + x[0] + '" aria-pressed="' + ((M.sheetF || 'all') === x[0]) + '">' + x[1] + ' · ' + x[2] + '</button>'; }).join('') + '</div>';
}
function invSheet(mode){
  M = { sheet: mode, sheetF: 'all', sheetQ: '' };
  var isCat = mode !== 'all' && mode !== 'attention', n = isCat ? S.inventory.filter(function(i){ return catOf(i) === mode; }) : [];
  var title = mode === 'all' ? 'All equipment' : mode === 'attention' ? 'Needs attention' : esc(CAT_PLURAL[mode] || mode);
  var sub = isCat ? '<p class="hint" style="margin:0 0 10px">' + n.filter(function(i){ return gearFree(i, today()); }).length + ' of ' + n.length + ' free today</p>' : '';
  modal(title, '<div class="invsheet">' + sub + (mode === 'all' ? '<div class="invsheet-bar"><input class="input" type="search" id="invSheetQ" placeholder="Search name, tag, serial or person" aria-label="Search equipment" autocomplete="off"><div id="invSheetTabs">' + invSheetTabs() + '</div></div>' : '') +
      '<ul id="invSheetList" class="invsheet-list">' + invSheetList() + '</ul></div>',
    '<button type="button" class="btn btn-ghost" data-act="close">Close</button>' + (mode !== 'attention' ? '<button type="button" class="btn btn-primary" data-act="invNewIn" data-c="' + esc(isCat ? mode : '') + '">' + ic('plus') + (isCat ? 'Add ' + esc((INV_SHORT[mode] || mode).toLowerCase()) : 'Add equipment') + '</button>' : ''));
  requestAnimationFrame(function(){ tabFades(document.getElementById('modal')); });
}
function invSheetRedraw(){
  var l = document.getElementById('invSheetList'); if (!l || !M.sheet) return;
  l.innerHTML = invSheetList(); var tb = document.getElementById('invSheetTabs'); if (tb) tb.innerHTML = invSheetTabs();
}
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="invSheet"],[data-act="invSheetF"],[data-act="invNewIn"]'); if (!t) return;
  var a = t.dataset.act;
  if (a === 'invSheet') invSheet(t.dataset.c);
  else if (a === 'invSheetF'){ M.sheetF = t.dataset.f; invSheetRedraw(); }
  else if (a === 'invNewIn'){ var keep = S.invCat; S.invCat = t.dataset.c || ''; invModal(); S.invCat = keep; }
});
document.addEventListener('input', function(ev){ if (ev.target.id === 'invSheetQ' && M.sheet){ M.sheetQ = ev.target.value; invSheetRedraw(); } });
(function(){ var R = render; render = function(){ R.apply(this, arguments); invSheetRedraw(); }; })();
/* after "Add & add another": keep the type, clear the rest, and go back to Name */
function invNext(f){
  var cat = (f.querySelector('input[name=category]:checked') || {}).value, nm = f.querySelector('#ivn').value;
  ['ivn', 'ivt', 'ivs', 'ivo'].forEach(function(k){ var el = f.querySelector('#' + k); if (el){ el.value = ''; el.removeAttribute('aria-invalid'); } });
  f.querySelectorAll('.ferr').forEach(function(p){ p.remove(); });
  M.added = (M.added || 0) + 1;
  var done = document.getElementById('ivDone'); if (done) done.textContent = '✓ ' + nm + ' added' + (M.added > 1 ? ' · ' + M.added + ' added so far' : '') + '. Add the next ' + (INV_SHORT[cat] || cat || 'item').toLowerCase() + '.';
  f.querySelector('#ivn').focus();
}

/* ---------- quick add: an event that still needs people offers the fairest picks right on its card ---------- */
(function(){
  var EC = evCard;
  evCard = function(e){
    var h = EC(e);
    if (!canSched() || e.status === 'Cancelled' || (e.dateTo || e.date) < today() || evState(e) !== 'need') return h;
    var picks = fairPicks(e).slice(0, 3); if (!picks.length) return h;
    var qa = '<div class="qa"><span class="qa-k">' + ic('users') + 'Quick add</span>' + picks.map(function(p){
      return '<button type="button" class="qa-p" data-act="qAssign" data-id="' + esc(e.id) + '" data-u="' + esc(p.u.username) + '" data-tip="' + esc(p.u.name + (p.why ? '\n' + p.why : '') + '\n' + loadText(p.load)) + '" aria-label="Add ' + esc(p.u.name) + '">' + avatarHtml(p.u, 24) + '<span>' + esc(shortName(p.u)) + '</span>' + ic('plus') + '</button>'; }).join('') +
      '<button type="button" class="qa-more" data-act="evAssign" data-id="' + esc(e.id) + '">Choose…</button></div>';
    return h.indexOf('<div class="acts-row">') >= 0 ? h.replace('<div class="acts-row">', qa + '<div class="acts-row">') : h.replace(/<\/article>$/, qa + '</article>');
  };
})();
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="qAssign"]'); if (!t) return;
  var e = S.events.filter(function(x){ return x.id === t.dataset.id; })[0]; if (!e) return;
  var users = (e.assigned || []).concat([t.dataset.u]).filter(function(u, i, a){ return a.indexOf(u) === i; });
  busy(t, act('assignEvent', { id: e.id, users: users, open: '0' }, firstName(t.dataset.u) + ' added').then(function(){ if (typeof refreshPop === 'function') refreshPop(); }));
});
/* remember whether "More" is open in the side menu */
document.addEventListener('toggle', function(ev){ if (ev.target.classList && ev.target.classList.contains('nav-more')) S.navMore = ev.target.open; }, true);

/* ---------- dashboard entrance: cards rise in one after another and the numbers count up from zero.
   Plays when you arrive on the dashboard (not on every refresh of it); skipped with reduced motion. ---------- */
function countTo(el, delay){
  var full = el.textContent, m = /^([+−-]?)(\d+)([\s\S]*)$/.exec(full); if (!m || +m[2] < 1) return;
  var to = +m[2], tail = m[3].replace(/^[¼½¾]/, ''), t0 = null;
  el.textContent = m[1] + '0' + tail;
  setTimeout(function(){ requestAnimationFrame(function step(ts){ if (!t0) t0 = ts;
    var k = Math.min(1, (ts - t0) / 800), e = 1 - Math.pow(1 - k, 3);
    if (!el.isConnected) return;
    el.textContent = k < 1 ? m[1] + Math.round(to * e) + tail : full;
    if (k < 1) requestAnimationFrame(step); }); }, delay);
}
function dashMotion(force){
  if (!S.me || S.view !== 'dashboard') { S._motionView = S.me ? S.view : null; return; }
  var arrived = S._motionView !== 'dashboard'; S._motionView = 'dashboard';
  if (!arrived && !force) return;
  if ((document.getElementById('splash') || document.querySelector('.wel')) && !force) { S._motionView = null; return; }   // the splash or welcome will call again
  if (lessMotion()) return;
  var g = document.querySelector('.grid.dash'); if (!g) return;
  var kids = [].slice.call(g.children);
  kids.forEach(function(c, i){ c.style.setProperty('--i', Math.min(i, 4)); });
  g.classList.add('rise-in');
  setTimeout(function(){ g.classList.remove('rise-in'); }, 600);
}
(function(){ var R = render; render = function(){ R.apply(this, arguments); try { dashMotion(); } catch(e){} }; })();

/* the sign-in screen: load the people and divisions for the name picker, then show it.
   Used when the app opens signed out, and again after signing out (a session that opened signed in never had the list). */
function loadSignIn(){
  return call('status').then(function(st){ if (S.me) return; S.needsSetup = st.needsSetup; S.divisions = st.divisions || []; S.profiles = st.profiles || [];
    var lu = lGet('pio_lastu'), lp = S.profiles.filter(function(x){ return x.username === lu && x.active !== false; })[0]; if (lp && !S.authDiv) S.authDiv = S.divisions.some(function(d){ return d.id === lp.division; }) ? lp.division : '_';
    render(); var f = document.getElementById('lu') || document.getElementById('sn'); if (f && window.innerWidth > 860) f.focus(); });
}

(function boot(){
  S.token = lGet('pio_tok') || sGet('pio_tok');
  if (!LIVE && S.token && S.token.charAt(0) !== 't'){ clearSession(); S.token = null; }
  var cached = null;
  try { cached = JSON.parse(lGet('pio_cache') || 'null'); } catch(e){}
  if (S.token && cached && LIVE){ apply(cached); render(); }
  var first = S.token ? refresh().catch(function(e){ if (!S.me){ clearSession(); S.token = null; } else toast(e.message); }) : Promise.resolve();
  first.then(function(){
    if (S.me) return;
    return loadSignIn();
  }).catch(function(e){ document.getElementById('app').innerHTML = '<div class="loading"><p>' + esc(e.message) + '</p><button class="btn btn-primary" onclick="location.reload()">Try again</button></div>'; });
})();

/* =====================================================================
   v127: one people list for "Assign people" and travel orders.
   Each person appears once (not again under every suggestion), best fits first,
   with search and filters, so a big office stays easy to pick from.
   ===================================================================== */
function ppkData(e, d1, d2){
  var LM = loadMap(), fp = e ? fairPicks(e, LM) : [], fpWhy = {}, wantSk = [];
  fp.forEach(function(p){ fpWhy[p.u.username] = p.why || ''; });
  if (e) (e.needs || []).forEach(function(n){ if (NEED_SKILL[n]) wantSk = wantSk.concat(NEED_SKILL[n]); });
  var busyFor = function(u){ if (e) return busyRange(u, e); if (!d1) return null; for (var d = d1, i = 0; d <= (d2 || d1) && i < 62; d = addDays(d, 1), i++){ var b = busyOn(u, d, ''); if (b) return b; } return null; };
  return S.users.filter(function(u){ return u.active; }).map(function(u){
    var b = busyFor(u.username), fit = wantSk.length && skillsOf(u).some(function(x){ return wantSk.indexOf(x) >= 0; });
    var rank = b && b.hard ? 3 : fpWhy[u.username] != null ? 0 : fit ? 1 : 2;
    return { u: u, busy: b, rank: rank, why: fpWhy[u.username] || '', load: LM[u.username] || { n: 0, last: '' } };
  }).sort(function(a, b){ return a.rank - b.rank || a.load.n - b.load.n || byDiv(a.u, b.u) || (a.u.name < b.u.name ? -1 : 1); });
}
var PPK_HEAD = ['Suggested', 'Free, with the skill needed', 'Free', 'Not free on these days'];
function ppkRows(data, input){
  var last = -1;
  return data.map(function(p){
    var d = divOf(p.u.division), b = p.busy, sks = skillsOf(p.u), head = p.rank !== last ? '<div class="ppk-h" data-rank="' + p.rank + '">' + PPK_HEAD[p.rank] + '</div>' : ''; last = p.rank;
    var st = b ? '<small class="ppk-st ' + (b.hard ? 'bad' : 'warn') + '">' + esc(b.why) + '</small>' : '<small class="ppk-st ok">Free</small>';
    var skHtml = sks.length ? '<span class="ppk-sks">' + sks.map(function(s){ return '<span class="ppk-sk" data-sk="' + esc(s) + '">' + esc(s) + '</span>'; }).join('') + '</span>' : '';
    return head + '<label class="ppk-row' + (b && b.hard ? ' is-busy' : '') + '" data-rank="' + p.rank + '" data-div="' + esc(p.u.division || '') + '" data-free="' + (b && b.hard ? 0 : 1) + '" data-q="' + esc([p.u.name, d ? (d.short || '') + ' ' + d.name : '', sks.join(' ')].join(' ').toLowerCase()) + '">' +
      input(p) + avatarHtml(p.u, 32) + '<span class="ppk-t"><b>' + esc(p.u.name) + '</b><small>' + esc(d ? (d.short || d.name) : 'No division') + ' · ' + esc(loadText(p.load)) + (p.rank === 0 && p.why ? ' · suggested for ' + esc(p.why) : '') + '</small>' + skHtml + '</span>' + st + '</label>';
  }).join('');
}
function ppkShell(rows, data, picked, tools){
  var free = data.filter(function(p){ return !(p.busy && p.busy.hard); }).length;
  var divs = S.divisions.filter(function(dv){ return data.some(function(p){ return p.u.division === dv.id; }); });
  var f = [['all', 'Everyone · ' + data.length], ['free', 'Free · ' + free]].concat(divs.map(function(dv){ return ['div:' + dv.id, dv.short || dv.name]; }));
  return '<div class="ppk" data-f="all"><div class="ppk-top">' + (picked ? '<div class="ppk-picked" aria-live="polite"></div>' : '') +
    '<input class="input ppk-q" type="search" placeholder="Search a name, division or skill" autocomplete="off" aria-label="Search people">' +
    '<div class="ppk-f" role="group" aria-label="Show">' + f.map(function(x, i){ return '<button type="button" data-act="ppkF" data-f="' + esc(x[0]) + '" aria-pressed="' + (i === 0) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></div>' +
    '<div class="ppk-list">' + rows + '</div><p class="hint ppk-none" hidden>No one matches.</p>' + (tools || '') + '</div>';
}
function ppkApply(box){
  var q = (box.querySelector('.ppk-q') || {}).value || '', f = box.dataset.f || 'all', words = q.trim().toLowerCase().split(/\s+/).filter(Boolean), any = false;
  box.querySelectorAll('.ppk-row').forEach(function(r){
    var on = r.querySelector('input:checked'), hit = words.every(function(w){ return r.dataset.q.indexOf(w) >= 0; }) &&
      (f === 'all' || (f === 'free' && r.dataset.free === '1') || (f.indexOf('div:') === 0 && r.dataset.div === f.slice(4)));
    r.hidden = !hit && !on; if (!r.hidden) any = true; });
  box.querySelectorAll('.ppk-h').forEach(function(h){ var n = h.nextElementSibling, vis = false; while (n && !n.classList.contains('ppk-h')){ if (!n.hidden) vis = true; n = n.nextElementSibling; } h.hidden = !vis; });
  var none = box.querySelector('.ppk-none'); if (none) none.hidden = any;
}
function ppkPicked(box){
  var bar = box.querySelector('.ppk-picked'); if (!bar) return;
  var on = [].slice.call(box.querySelectorAll('.ppk-row input:checked'));
  bar.innerHTML = on.length ? '<span class="ppk-pl">Picked · ' + on.length + '</span>' + on.map(function(cb){ var u = userOf(cb.value); return '<span class="chip on">' + esc(u ? shortName(u) : cb.value) + '<button type="button" data-act="ppkDrop" data-u="' + esc(cb.value) + '" aria-label="Remove ' + esc(u ? u.name : cb.value) + '">' + ic('x') + '</button></span>'; }).join('')
    : '<span class="ppk-pl">No one picked yet</span>';
}
document.addEventListener('input', function(ev){ if (!ev.target.classList || !ev.target.classList.contains('ppk-q')) return; ppkApply(ev.target.closest('.ppk')); });
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="ppkF"]'); if (t){ var box = t.closest('.ppk'); box.dataset.f = t.dataset.f; box.querySelectorAll('[data-act="ppkF"]').forEach(function(b){ b.setAttribute('aria-pressed', String(b === t)); }); ppkApply(box); return; }
  t = ev.target.closest('[data-act="ppkDrop"]'); if (t){ var cb = document.querySelector('#modal .ppk input[name=user][value="' + t.dataset.u + '"]'); if (cb){ cb.checked = false; cb.dispatchEvent(new Event('change', { bubbles: true })); } }
});
document.addEventListener('change', function(ev){ var box = ev.target.closest && ev.target.closest('.ppk'); if (!box) return; ppkPicked(box); });

/* Assign people / dispatch order: the real checkboxes move into the single list, so saving works as before */
(function(){
  var AM = assignModal;
  assignModal = function(id){
    AM(id);
    var e = S.events.filter(function(x){ return x.id === id; })[0], f = document.querySelector('#modal form[data-form="assignEvent"]'); if (!e || !f) return;
    var pb = f.querySelector('.panel-b') || f, cbs = {};
    f.querySelectorAll('input[name=user]').forEach(function(cb){ cbs[cb.value] = cb; });
    var data = ppkData(e).filter(function(p){ return cbs[p.u.username]; });
    var tools = '<div class="row-btns ppk-tools">' + (canSkills() ? '<button type="button" class="btn btn-sm btn-ghost" data-act="skillsModal">' + ic('users') + 'Staff skills</button>' : '') +
      (inProd() ? '<button type="button" class="btn btn-sm btn-ghost" data-act="gearModal" data-id="' + esc(e.id) + '">' + ic('camera') + 'Equipment to bring</button>' : '') + '</div>';
    var wrap = document.createElement('div');
    wrap.innerHTML = ppkShell(ppkRows(data, function(p){ return '<span class="ppk-slot" data-u="' + esc(p.u.username) + '"></span>'; }), data, true, tools);
    var box = wrap.firstChild;
    box.querySelectorAll('.ppk-slot').forEach(function(s){ var cb = cbs[s.dataset.u]; if (cb) s.replaceWith(cb); });
    // the old sections (suggestions, then everyone by division) go; the summary, day picker and note stay
    [].slice.call(pb.children).forEach(function(c){ if (c.classList.contains('sumbox') || c.id === 'asDays' || c.classList.contains('info-note') || c.classList.contains('error') || c.tagName === 'INPUT') return; c.remove(); });
    var sb = pb.querySelector('.sumbox'); if (sb && sb.nextSibling) pb.insertBefore(box, sb.nextSibling); else pb.insertBefore(box, pb.firstChild);
    ppkPicked(box); ppkApply(box);
  };
})();

/* Travel orders: the same list; ticking a person adds their name (typing a name still works for people outside the list) */
function ppkToBuild(f){
  var field = f.querySelector('#toChips'); field = field && field.closest('.field'); if (!field) return;
  var old = field.querySelector('.ppk'); if (old) old.remove();
  var sug = field.querySelector('.tosug'); if (sug) sug.remove();
  var evIn = f.querySelector('input[name=eventId]:checked') || f.querySelector('input[type=hidden][name=eventId]');
  var e = evIn && evIn.value && S.events.filter(function(x){ return x.id === evIn.value; })[0];
  var d1 = (f.querySelector('#tf') || {}).value, d2 = (f.querySelector('#tt') || {}).value || d1;
  var data = ppkData(e || null, d1, d2);
  field.insertAdjacentHTML('beforeend', ppkShell(ppkRows(data, function(p){ var on = TO.names.some(function(n){ return sameName(n, p.u.name); }); return '<input type="checkbox" class="ppk-to" value="' + esc(p.u.username) + '" data-n="' + esc(p.u.name.toUpperCase()) + '"' + (on ? ' checked' : '') + '>'; }), data, false));
  ppkApply(field.querySelector('.ppk'));
}
(function(){
  var TM = toModal;
  toModal = function(id, pre){
    TM(id, pre);
    var f = document.querySelector('#modal form[data-form="saveTO"]'); if (f) ppkToBuild(f);
  };
  // chips removed with their ✕ untick the person in the list too
  var DC = drawChips;
  drawChips = function(){ DC(); document.querySelectorAll('#modal .ppk-to').forEach(function(cb){ cb.checked = TO.names.some(function(n){ return sameName(n, cb.dataset.n); }); }); };
})();
document.addEventListener('change', function(ev){
  var t = ev.target;
  if (t.classList && t.classList.contains('ppk-to')){
    var i = -1; TO.names.forEach(function(n, k){ if (sameName(n, t.dataset.n)) i = k; });
    if (t.checked && i < 0) TO.names.push(t.dataset.n); else if (!t.checked && i >= 0) TO.names.splice(i, 1);
    drawChips(); return; }
  // new dates or another event: who is free changes
  var f = t.closest && t.closest('#modal form[data-form="saveTO"]');
  if (f && (t.id === 'tf' || t.id === 'tt' || t.name === 'eventId')) ppkToBuild(f);
});

/* =====================================================================
   v129: offset wallet (one card instead of three boxes), swipe to approve,
   and "Your year at PIO" (a short year-end story from the app's own records).
   ===================================================================== */
WIDGETS.employee = WIDGETS.employee.filter(function(w){ return w[0] !== 'kpis' && w[0] !== 'recent'; })
  .map(function(w){ return w[0] === 'hero' ? ['hero', 'Your offset', 12] : w; });

/* ---------- the offset wallet: the number first, then every earn and use like a transaction list ---------- */
function walletRow(e){
  var use = e.type === 'USE', pend = e.status === 'Pending', rej = e.status === 'Rejected';
  var t = use ? (pend ? 'Day-off request' : 'Day off') : esc(e.event || e.category);
  var m = fDate(e.date, { month: 'short', day: 'numeric' }) + (use ? '' : ' · ' + esc(e.category));
  return '<li class="row tap wl-row" data-entry="' + e.id + '" role="button" tabindex="0"><span class="mark ' + (pend ? 'pend' : use ? 'use' : 'earn') + '">' + ic(use ? 'plane' : (CAT_ICON[e.category] || 'plus')) + '</span>' +
    '<div class="body"><div class="t">' + t + '</div><div class="m">' + m + '</div></div>' +
    (pend ? '<span class="pill Pending">Waiting</span>' : rej ? '<span class="pill Rejected">Not approved</span>' : '') +
    '<span class="amt ' + (use ? 'minus' : 'plus') + (rej ? ' wl-x' : '') + '">' + fDs(use ? -e.days : e.days, true) + '</span></li>';
}
function walletWidget(n){
  var me = S.me.username, st = stats(me), m = curMonth(), cap = S.settings.carryCap || 0, cos = isCOS();
  var mine = S.entries.filter(function(e){ return e.username === me && !e._del; }).sort(function(a, b){ return (b.date + (b.createdAt || '')) < (a.date + (a.createdAt || '')) ? -1 : 1; });
  var waitN = st.pendN + st.reqN, over = cap > 0 ? st.avail + st.month - cap : 0;
  var warn = cos ? '' : over > 0 ? '<div class="wl-warn">' + ic('clock') + '<span>' + fD(over) + ' above the ' + fD(cap) + ' carry-over limit will be lost on ' + closesOn(m) + '. Use ' + (over === 1 ? 'it' : 'them') + ' first.</span></div>'
    : st.month > 0 ? '<div class="wl-note">' + ic('clock') + '<span>+' + fD(st.month) + ' earned in ' + fMonth(m) + ' becomes usable on ' + closesOn(m) + '.</span></div>' : '';
  return '<section class="panel wallet ' + span(n) + '"><div class="wl-card">' +
    '<div class="wl-top"><span class="wl-k">' + (cos ? 'Day offs' : 'Offset you can use') + '</span>' + (cos ? '' : '<button type="button" class="wl-link" data-go="monthly">Each month' + ic('right') + '</button>') + '</div>' +
    '<div class="wl-big">' + (cos ? frac(st.usedM) + '<em>' + (st.usedM === 1 ? 'day' : 'days') + ' this month</em>' : frac(Math.max(st.avail, 0)) + '<em>' + (Math.abs(st.avail) === 1 ? 'day' : 'days') + '</em>') + '</div>' +
    '<div class="wl-stats">' + (cos
      ? '<div><b>' + fD(st.used) + '</b><span>total day offs</span></div><div><b>' + st.reqN + '</b><span>waiting for review</span></div>'
      : '<div><b>+' + fD(st.month) + '</b><span>earned in ' + mShort(m) + '</span></div><div><b>' + (st.usedM ? '−' + fD(st.usedM) : '0') + '</b><span>used in ' + mShort(m) + '</span></div><div><b>' + waitN + '</b><span>waiting for review</span></div>') + '</div>' +
    '<div class="wl-acts">' + (cos
      ? '<button type="button" class="wl-b" data-act="requestModal">' + ic('plane') + 'Request day off</button>'
      : '<button type="button" class="wl-b" data-act="requestModal"' + (st.free > 0 || st.month > 0 ? '' : ' disabled') + '>' + ic('plane') + 'Use offset</button><button type="button" class="wl-b ghost" data-go="log">' + ic('plus') + 'Log offset</button>') + '</div></div>' +
    warn + (mine.length ? '<ul class="list wl-list">' + mine.slice(0, 5).map(walletRow).join('') + '</ul>' +
      (mine.length > 5 ? '<div class="wl-more"><button type="button" class="btn btn-sm btn-ghost" data-go="records">See all ' + mine.length + '</button></div>' : '')
      : '<p class="hint wl-empty">' + (cos ? 'No day-off requests yet. Request a day off whenever you need one.' : 'Nothing yet. When you work beyond the ' + S.settings.workdays + '-day schedule, log it here.') + '</p>') + '</section>';
}
(function(){
  var EW = empWidgets;
  empWidgets = function(){ var W = EW(); W.hero = walletWidget; delete W.kpis; delete W.recent; return W; };
  // the line under the greeting no longer repeats the balance that the wallet shows
  var Q = quip;
  quip = function(){ var q = Q(); return !isAdmin() && /of offset available\.$|earned this month, usable from/.test(q) ? '' : q; };
})();

/* ---------- swipe to approve (phones): right approves, left rejects; the buttons stay ---------- */
(function(){
  var sw = null;
  function rowOf(t){ var li = t.closest && t.closest('.ny-panel li.rv, .view-approvals li.rv, #main li.rv'); return li && li.querySelector('[data-act="review"]') ? li : null; }
  document.addEventListener('pointerdown', function(ev){
    if (ev.pointerType === 'mouse' || ev.target.closest('button,a,input,select,textarea')) return;
    var li = rowOf(ev.target); if (!li) return;
    sw = { li: li, x: ev.clientX, y: ev.clientY, dx: 0, on: false, id: ev.pointerId };
  }, { passive: true });
  document.addEventListener('pointermove', function(ev){
    if (!sw || ev.pointerId !== sw.id) return;
    var dx = ev.clientX - sw.x, dy = ev.clientY - sw.y;
    if (!sw.on){ if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)){ sw = null; return; } if (Math.abs(dx) < 12) return; sw.on = true; sw.li.classList.add('sw-on'); }
    sw.dx = dx; var far = Math.abs(dx) > 96;
    sw.li.style.transform = 'translateX(' + dx + 'px)';
    sw.li.dataset.sw = dx > 0 ? 'ok' : 'no'; sw.li.classList.toggle('sw-far', far);
  }, { passive: true });
  function end(ev){
    if (!sw || (ev && ev.pointerId !== sw.id)) return;
    var s = sw; sw = null; if (!s.on) return;
    s.li.classList.remove('sw-on', 'sw-far'); s.li.style.transform = ''; delete s.li.dataset.sw;
    // the tap that ends a swipe must not also open the entry
    var stop = function(e){ if (!e.isTrusted) return; e.stopPropagation(); e.preventDefault(); };
    s.li.addEventListener('click', stop, true); setTimeout(function(){ s.li.removeEventListener('click', stop, true); }, 350);
    if (Math.abs(s.dx) <= 96) return;
    var b = s.li.querySelector(s.dx > 0 ? '[data-act="review"]' : '[data-act="rejectModal"]');
    if (b){ if (navigator.vibrate) try { navigator.vibrate(12); } catch(e){} b.click(); }
  }
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', function(){ if (sw){ sw.li.classList.remove('sw-on', 'sw-far'); sw.li.style.transform = ''; delete sw.li.dataset.sw; sw = null; } });
})();
/* a one-time tip on phones, under the first request in Needs you */
(function(){
  var NY = needsYouWidget;
  needsYouWidget = function(n){
    var h = NY(n); if (!h || h.indexOf(' rv"') < 0 || window.innerWidth > 820 || lGet('pio_swipe_tip')) return h;
    return h.replace('</ul>', '</ul><p class="hint sw-tip">' + ic('right') + 'Tip: swipe a request right to approve, or left to reject. <button type="button" class="linkish" data-act="swTipOk">Got it</button></p>');
  };
})();
document.addEventListener('click', function(ev){ if (!ev.target.closest('[data-act="swTipOk"]')) return; lSet('pio_swipe_tip', '1'); var p = ev.target.closest('.sw-tip'); if (p) p.remove(); });

/* ---------- "Your year / month at PIO": a short story from the app's own records ----------
   p is the period: 'YYYY' for the year (December 1 to January 15) or 'YYYY-MM' for last month (first 10 days). */
function wrapYear(){ var d = today(); return d.slice(5) >= '12-01' ? +d.slice(0, 4) : d.slice(5) <= '01-15' ? +d.slice(0, 4) - 1 : 0; }
function wrapLastMonth(){ var d = today(), y = +d.slice(0, 4), m = +d.slice(5, 7) - 1; if (!m){ y--; m = 12; } return y + '-' + (m < 10 ? '0' : '') + m; }
function wrapName(p){ return p.length === 4 ? p : dfmt({ month: 'long' }).format(pd(p + '-01')); }
function wrapNext(p){ if (p.length === 4) return String(+p + 1); var y = +p.slice(0, 4), m = +p.slice(5) + 1; if (m > 12){ y++; m = 1; } return dfmt({ month: 'long' }).format(pd(y + '-' + (m < 10 ? '0' : '') + m + '-01')); }
function wrapIn(d, p){ return (d || '').slice(0, p.length) === p; }
function wrapData(u, p){
  p = String(p); var me = userOf(u) || S.me, months = {}, partners = {}, trips = 0, events = 0, places = {}, spots = {}, wk = [0, 0, 0, 0, 0, 0, 0], days = {}, early = null, solo = 0, earlyN = 0, lateN = 0, longest = 0, longTo = '', jobs = {}, jobEv = {};
  var bump = function(d){ var k = d.slice(0, 7); months[k] = (months[k] || 0) + 1; wk[(pd(d).getDay() + 6) % 7]++; days[d] = (days[d] || 0) + 1; };
  var onTO = {};   // events already counted as a visit through their travel order
  var spot = function(x, hint){ x = wrapTown(x, hint); if (x) spots[x] = (spots[x] || 0) + 1; };
  (S.travelOrders || []).forEach(function(t){
    if (t.status === 'Cancelled' || t._del || isOffsetTO(t) || !wrapIn(t.dateFrom, p) || (t.usernames || []).indexOf(u) < 0) return;
    trips++; bump(t.dateFrom); if (t.eventId) onTO[t.eventId] = 1; if (t.destination){ places[wrapTown(t.destination)] = 1; spot(t.destination); }
    if ((t.usernames || []).length === 1) solo++;
    var len = t.dateTo && t.dateTo > t.dateFrom ? Math.round((pd(t.dateTo) - pd(t.dateFrom)) / 864e5) + 1 : 1; if (len > longest){ longest = len; longTo = t.destination ? wrapTown(t.destination) : String(t.event || '').split(',')[0].trim(); }
    (t.usernames || []).forEach(function(o){ if (o !== u) partners[o] = (partners[o] || 0) + 1; });
    if (typeof toJobs === 'function'){ var tj = toJobs(t); Object.keys(tj).forEach(function(n){ if (sameName(n, me.name || '')){ jobs[tj[n]] = (jobs[tj[n]] || 0) + 1; if (t.eventId) jobEv[t.eventId] = 1; } }); }
  });
  (S.events || []).forEach(function(e){
    if (e.status === 'Cancelled' || !wrapIn(e.date, p)) return;
    if (!evDays(e).some(function(d){ return evMine(e, u, d); })) return;
    events++; bump(e.date); wrapLearned(); if (!onTO[e.id]) spot(e.venue, WRAP_LEARN.toTown[e.id]);
    var jb = typeof evJobs === 'function' && !jobEv[e.id] ? evJobs(e)[u] : ''; if (jb) jobs[jb] = (jobs[jb] || 0) + 1;   // a job already counted on its travel order is not counted twice
    if (e.time && (!early || e.time < early.time)) early = e;
    if (e.time && e.time < '07:30') earlyN++;
    if ((e.time && e.time >= '17:00') || (e.timeEnd && e.timeEnd >= '20:00')) lateN++;
  });
  var earned = 0, used = 0;
  S.entries.forEach(function(e){ if (e.username !== u || e.status !== 'Confirmed' || !wrapIn(e.date, p)) return; if (e.type === 'EARN') earned += e.days; else used += e.days; });
  var best = p.length === 4 ? Object.keys(months).sort(function(a, b){ return months[b] - months[a]; })[0] : '';
  var pal = Object.keys(partners).sort(function(a, b){ return partners[b] - partners[a]; })[0];
  var top = Object.keys(spots).sort(function(a, b){ return spots[b] - spots[a] || (a < b ? -1 : 1); }).slice(0, 5).map(function(k){ return [k, spots[k]]; });
  var bigDay = Object.keys(days).sort(function(a, b){ return days[b] - days[a] || (a < b ? -1 : 1); })[0];
  // task steps you finished, tasks you handed out, holidays you still worked, your offset balance now
  var fin = 0, made = 0;
  (S.tasks || []).forEach(function(t){
    (t.steps || []).forEach(function(x){ if (x.doneBy === u && wrapIn(String(x.doneAt || ''), p)) fin++; });
    if (t.createdBy === u && wrapIn(String(t.createdAt || ''), p) && (t.assignees || []).some(function(a){ return a !== u; })) made++;
  });
  var hol = {}; (S.holidays || []).forEach(function(h){ hol[h.date] = 1; });
  var holN = Object.keys(days).filter(function(x){ return hol[x]; }).length;
  var bal = 0; try { bal = stats(u).avail; } catch(e){}
  // accomplishment reports (weekly + legacy daily): how many sent, how many tasks written, how many in before 4:30 PM
  var reps = 0, repTasks = 0, onTime = 0;
  (S.accomps || []).forEach(function(doc){
    if (doc.username !== u) return;
    if (doc.weekly && typeof accWeek === 'function'){
      Object.keys(doc.weekly).forEach(function(ws){
        var due = addDays(ws, 4);
        if (!wrapIn(ws, p) && !wrapIn(due, p)) return;
        var r = accWeek(u, ws); if (!r || !r.at || !r.lines.length) return;
        reps++; repTasks += r.lines.length;
        var at = new Date(r.at), ad = at.getFullYear() + '-' + pad2(at.getMonth() + 1) + '-' + pad2(at.getDate());
        if (ad < due || (ad === due && at.getHours() * 60 + at.getMinutes() <= 16 * 60 + 30)) onTime++;
      });
    }
    if (doc.daily){
      Object.keys(doc.daily).forEach(function(dd){
        if (!wrapIn(dd, p)) return;
        var v = doc.daily[dd], lines = (v && v.lines) ? v.lines : (Array.isArray(v) ? v : []);
        if (!v || !v.at || !lines.length) return;
        reps++; repTasks += lines.length;
        var at = new Date(v.at), ad = at.getFullYear() + '-' + pad2(at.getMonth() + 1) + '-' + pad2(at.getDate());
        if (ad < dd || (ad === dd && at.getHours() * 60 + at.getMinutes() <= 16 * 60 + 30)) onTime++;
      });
    }
  });
  // admin work: offsets reviewed, travel orders prepared for others, leaves recorded for others
  var reviews = 0, prepared = 0, recorded = 0;
  S.entries.forEach(function(e){ if (e.reviewedBy === u && e.username !== u && wrapIn(String(e.reviewedAt || e.date || '').slice(0, 10), p)) reviews++; });
  (S.travelOrders || []).forEach(function(t){ if (t.createdBy === u && t.status !== 'Cancelled' && wrapIn(t.dateFrom, p) && (t.usernames || []).some(function(x){ return x !== u; })) prepared++; });
  (S.leaves || []).forEach(function(l){ if (l.createdBy === u && l.username !== u && wrapIn(l.dateFrom, p)) recorded++; });
  var jobList = Object.keys(jobs).sort(function(a, b){ return jobs[b] - jobs[a]; }).map(function(k){ return [WRAP_JOB[k] || k, jobs[k], k]; });
  return { reviews: reviews, prepared: prepared, recorded: recorded, reps: reps, repTasks: repTasks, onTime: onTime, jobs: jobList, jobN: function(k){ return jobs[k] || 0; }, weekend: wk[5] + wk[6], longTo: longTo, fin: fin, made: made, holN: holN, longest: longest, bal: bal, mon: wk[0], spotsN: Object.keys(spots).length, solo: solo, earlyN: earlyN, lateN: lateN, pals: Object.keys(partners).length, months: Object.keys(months).length, skills: skillsOf(me).length,
    top: top, towns: Object.keys(spots).filter(wrapIsTown).length, townList: Object.keys(spots).filter(wrapIsTown), byMonth: months, byDay: days, wk: wk, bigDay: bigDay, bigDayN: bigDay ? days[bigDay] : 0, early: early,
    p: p, name: (me.name || '').split(' ')[0], me: me, trips: trips, events: events, best: best, bestN: best ? months[best] : 0, pal: pal ? userOf(pal) : null, palN: pal ? partners[pal] : 0,
    places: Object.keys(places).length, earned: earned, used: used, skill: skillsOf(me)[0] || '' };
}
/* places count by town: "Daet Town Plaza" and "Daet" are both Daet. Outside the 12 towns, the first part of the address is kept. */
var WRAP_TOWNS = [['Jose Panganiban', /\b(jose\s+panganiban|j\.?\s*panganiban|panganiban)\b/i], ['San Lorenzo Ruiz', /\b(san\s+lorenzo(\s+ruiz)?|slr)\b/i], ['San Vicente', /\bsan\s+vicente\b/i],
  ['Santa Elena', /\b(santa|sta\.?)\s*elena\b/i], ['Capalonga', /\bcapalonga\b/i], ['Paracale', /\bparacale\b/i], ['Mercedes', /\bmercedes\b/i], ['Talisay', /\btalisay\b/i],
  ['Vinzons', /\bvinzons\b/i], ['Basud', /\bbasud\b/i], ['Labo', /\blabo\b/i], ['Daet', /\b(daet|provincial\s+capitol|capitol\s+grounds)\b/i]];
/* barangays of Camarines Norte, from the official PSGC list: only names that belong to one town
   and are not everyday words, people's names or saints shared with venues (Rizal, Mabini, Gubat, Bautista...) */
var WRAP_BRGY = {"Basud":"angas|bactas|binatagan|caayunan|guinatungan|hinampacan|lidong|mampili|mandazo|mangcamagong|manmuntay|mantugawe|matnog|mocong|pagsangahan|pinagwarasan|taba taba|tacad|taisan|tuaca","Capalonga":"alayao|binawangan|calabaca|camagsaan|catabaguangan|catioan|itok|lucbanan|mactang|mataque|ubang","Daet":"alawihao|bagasbas|bibirao|borabod|calasgasan|camambugan|cobangbang|dogongan|gahonon|lag on|magang|mambalite|mancruz|pamorangon","San Lorenzo Ruiz":"daculang bolo|dagotdotan|langga|maisog|mampurog|manlimonsito|matacong","Jose Panganiban":"calero|dahican|dayhagan|larap|luklukan norte|luklukan sur|motherlode|nakalaya|santa milagrosa|santa rosa norte|santa rosa sur|tamisan","Labo":"anameam|baay|bagacay|bakiad|bayan bayan|benit|kalamunding|bulhao|cabatuhan|cabusay|canapawan|daguit|dumagmang|exciban|fundado|guisican|iberica|lugui|mabilo i|mabilo ii|macogon|mahawan hawan|malangcao basud|malasugui|malatap|malibago|maot|masalong|matanlang|napaod|pangpang|submakin|talobatib|tigbinan|tulay na lupa","Mercedes":"apuao|caringo|catandunganon|cayucyucan|colasi|gaboc|hamoraon|hinipaan|lanot|mambungalon|manguisoc|masalongsalong|matoogtoog|pambuhan|quinapaguian|tarum","Paracale":"batobalani|calaburnay|capacuan|casalugan|dalnac|dancalan|gumaus|labnig|macolabo island|malacbang|malaguit|mampungo|mangkasay|pinagbirayan malaki|pinagbirayan munti|talusan|tawig","San Vicente":"asdum|cabanbanan|calabagas|fabrica|iraya sur|man ogob","Santa Elena":"basiad|bulala|polungguitguit|guitol|kabuluan|kagtalaba|maulawin|patag ibaba|patag iraya|tabugon","Talisay":"binanuaan|caawigan|cahabaan|calintaan|gabon|itomang","Vinzons":"aguit it|banocboc|cagbalogo|calangcawan norte|calangcawan sur|mangcayo|mangcawayan|manlucugan|matango|napilihan|pinagtigasan|singi|sula"};
/* landmarks whose town is certain */
var WRAP_SPOTS = [['Daet', /\b(provincial\s+capitol|capitol\s+(grounds|compound|building)|sangguniang\s+panlalawigan|camarines\s+norte\s+provincial\s+hospital)\b/i]];
var WRAP_BRGY_RX = null, WRAP_LEARN = null;
function wrapNorm(x){ return ' ' + String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' '; }
/* the town a place is in, from the place alone: the town's name, a landmark, then a barangay; '' when unknown */
function wrapTownOf(x){
  x = String(x || ''); if (!x.trim()) return '';
  var i; for (i = 0; i < WRAP_TOWNS.length; i++) if (WRAP_TOWNS[i][1].test(x)) return WRAP_TOWNS[i][0];
  for (i = 0; i < WRAP_SPOTS.length; i++) if (WRAP_SPOTS[i][1].test(x)) return WRAP_SPOTS[i][0];
  if (!WRAP_BRGY_RX) WRAP_BRGY_RX = Object.keys(WRAP_BRGY).map(function(t){ return [t, new RegExp(' (' + WRAP_BRGY[t] + ') ')]; });
  var n = wrapNorm(x); for (i = 0; i < WRAP_BRGY_RX.length; i++) if (WRAP_BRGY_RX[i][1].test(n)) return WRAP_BRGY_RX[i][0];
  return '';
}
function wrapVenueKey(x){ return wrapNorm(String(x || '').split(',')[0]).trim(); }
/* the office's own records teach it: "Sangguniang Panlalawigan Hall, Daet" once means "Sangguniang Panlalawigan Hall" is in Daet,
   and an event covered on a travel order is in that travel order's town */
function wrapLearned(){
  var sig = [(S.travelOrders || []).length, (S.events || []).length, (S.entries || []).length].join(':');
  if (WRAP_LEARN && WRAP_LEARN.sig === sig) return WRAP_LEARN.map;
  var votes = {}, vote = function(place, town){ var k = wrapVenueKey(place); if (!k || !town) return; votes[k] = votes[k] || {}; votes[k][town] = (votes[k][town] || 0) + 1; };
  var toTown = {};
  (S.travelOrders || []).forEach(function(t){ var tw = wrapTownOf(t.destination); vote(t.destination, tw); if (t.eventId && tw) toTown[t.eventId] = tw; });
  (S.events || []).forEach(function(e){ vote(e.venue, wrapTownOf(e.venue) || toTown[e.id]); });
  (S.entries || []).forEach(function(e){ vote(e.venue, wrapTownOf(e.venue)); });
  var map = {}; Object.keys(votes).forEach(function(k){ var v = votes[k]; map[k] = Object.keys(v).sort(function(a, b){ return v[b] - v[a]; })[0]; });
  WRAP_LEARN = { sig: sig, map: map, toTown: toTown }; return map;
}
/* places count by town: "Daet Town Plaza", "Bagasbas Beach" and "Daet" are all Daet. Outside the 12 towns, the first part of the address is kept. */
function wrapTown(x, hint){
  x = String(x || '').trim(); if (!x) return hint || '';
  return wrapTownOf(x) || wrapLearned()[wrapVenueKey(x)] || hint || x.split(',')[0].trim();
}
function wrapIsTown(x){ return WRAP_TOWNS.some(function(t){ return t[0] === x; }); }
function wrapHas(d){ return !!(d.trips || d.events || d.earned || d.used || d.reps || d.fin || d.made || d.reviews || d.prepared || d.recorded); }
function pad2(n){ return (n < 10 ? '0' : '') + n; }
var WRAP_JOB = { 'Photo Documentation': 'Photos', 'Video Documentation': 'Video', 'Livestreaming': 'Livestreams', 'News and Write-up': 'News and write-ups', 'Emcee or Hosting': 'Emcee or host' };
/* each page: c colour set, f decoration, n the big number (counts up when it is a plain number), h headline, t line under it */
function wrapSlides(d){
  var yr = d.p.length === 4, nm = wrapName(d.p), s = [];
  s.push({ c: 'g', f: 'seal', i: 'star', k: yr ? d.p + (d.p === today().slice(0, 4) && !wrapYear() ? ' so far' : ' in review') : d.p === wrapLastMonth() ? 'Last month' : nm + ' ' + d.p.slice(0, 4), h: 'Your ' + nm + '<br>at PIO', t: esc(d.name) + ', let’s look back at your ' + (yr ? 'year' : 'month') + '.' });
  if (d.trips) s.push({ c: 'v', f: 'road', i: 'plane', k: 'On the road', n: d.trips, h: d.trips === 1 ? 'trip' : 'trips', t: 'Travel orders with your name on them' + (d.places > 1 ? ', to <b>' + d.places + ' different places</b>.' : '.') });
  if (d.top.length > 1 || d.towns > 1) s.push({ c: 't', f: 'map', i: 'flag', k: d.top.every(function(x){ return wrapIsTown(x[0]); }) ? 'Your top towns' : 'Your top places', list: d.top.map(function(x){ return [x[0], x[1], x[1] + (x[1] === 1 ? ' visit' : ' visits')]; }),
    h: d.towns ? '<b>' + d.towns + '</b> of the 12 towns' : '', t: d.towns ? (d.towns === 12 ? 'Every town in Camarines Norte. All of them.' : 'of Camarines Norte, on the ground with PIO.') : '' });
  if (d.events) s.push({ c: 'r', f: 'burst', i: 'camera', k: 'On the ground', n: d.events, h: d.events === 1 ? 'event covered' : 'events covered', t: d.best ? 'Your busiest month was <b>' + fMonth(d.best) + '</b>, with ' + d.bestN + '.' : 'Every one of them made it to the people.' });
  if (d.trips + d.events >= 3){ var wi = d.wk.indexOf(Math.max.apply(null, d.wk)), wn = dfmt({ weekday: 'long' }).format(pd('2024-01-0' + (wi + 1)));
    s.push({ c: 'y', f: 'week', i: 'cal', k: 'Your most active day', n: wn + 's', h: 'kept you the busiest', week: d.wk, wi: wi,
      t: d.bigDayN > 1 ? 'Your busiest single day: <b>' + fDate(d.bigDay, { month: 'long', day: 'numeric' }) + '</b>, with ' + d.bigDayN + ' things.' : '' }); }
  if (d.jobs.length) s.push({ c: 'p', f: 'stars', i: 'camera', k: 'Your craft', list: d.jobs.map(function(j){ return [j[0], j[1]]; }).slice(0, 5), h: d.jobs.length > 1 ? 'Mostly <b>' + esc(d.jobs[0][0].toLowerCase()) + '</b>' : '', t: d.jobs.length > 2 ? d.jobs.length + ' different jobs. You can do it all.' : '' });
  if (d.longest >= 2) s.push({ c: 'v', f: 'road', i: 'route', k: 'Your longest trip', n: d.longest, h: 'days on the road', t: d.longTo ? 'All the way to <b>' + esc(d.longTo) + '</b>.' : 'Pack light, they said.' });
  if (d.weekend) s.push({ c: 'y', f: 'week', i: 'cal', k: 'Weekend duty', n: d.weekend, h: d.weekend === 1 ? 'weekend assignment' : 'weekend assignments', t: 'Saturdays and Sundays, still on the job.' });
  if (d.lateN) s.push({ c: 'd', f: 'night', i: 'moon', k: 'After hours', n: d.lateN, h: d.lateN === 1 ? 'event into the evening' : 'events into the evening', t: 'When the office went home, you were still out there.' });
  if (d.holN) s.push({ c: 'r', f: 'burst', i: 'monument', k: 'Holiday duty', n: d.holN, h: d.holN === 1 ? 'holiday on duty' : 'holidays on duty', t: 'The province never takes a day off. Neither did you.' });
  if (d.early) s.push({ c: 'd', f: 'night', i: d.early.time < '07:00' ? 'moon' : 'sun', k: 'Earliest call time', n: evTime(d.early.time), h: esc(d.early.title || d.early.name || 'An early event'), t: fDate(d.early.date, { weekday: 'long', month: 'long', day: 'numeric' }) + '. Salute to the early risers.' });
  if (d.pal) s.push({ c: 'n', f: 'pair', i: 'users', k: 'Your partner in the field', av: avatarHtml(d.me, 76, 'wrap-av') + avatarHtml(d.pal, 76, 'wrap-av'), n: esc(d.pal.name.split(' ')[0]), h: 'went out with you most', t: 'Together ' + d.palN + (d.palN === 1 ? ' time.' : ' times.') });
  if (d.fin || d.made) s.push({ c: 't', f: 'map', i: 'tick', k: 'Behind the desk', n: d.fin || d.made, h: d.fin ? (d.fin === 1 ? 'task step finished' : 'task steps finished') : 'tasks handed out', t: d.fin && d.made ? 'And you handed out <b>' + d.made + '</b> task' + (d.made === 1 ? '' : 's') + ' to the team.' : 'Pubmats, captions, photos: done and dusted.' });
  var office = [['Offsets reviewed', d.reviews], ['Travel orders prepared', d.prepared], ['Leaves recorded', d.recorded], ['Tasks handed out', d.made]].filter(function(x){ return x[1]; }).sort(function(a, b){ return b[1] - a[1]; });
  if (d.reviews + d.prepared + d.recorded) s.push({ c: 'o', f: 'map', i: 'shield', k: 'Running the office', list: office.map(function(x){ return [x[0], x[1], String(x[1])]; }), h: '<b>' + office.reduce(function(a, x){ return a + x[1]; }, 0) + '</b> things that kept PIO moving', t: 'The paperwork behind every trip, leave and offset.' });
  if (d.reps) s.push({ c: 'n', f: 'stars', i: 'pen', k: 'Your paper trail', n: d.repTasks, h: d.repTasks === 1 ? 'task written down' : 'tasks written down', t: 'In <b>' + d.reps + '</b> accomplishment report' + (d.reps === 1 ? '' : 's') + (d.onTime ? ', ' + (d.onTime === d.reps ? 'every one' : d.onTime) + ' in by 4:30 PM.' : '.') });
  if (d.earned || d.used) s.push({ c: 'o', f: 'rings', i: 'clock', k: 'Time you earned', n: d.earned, frac: 1, h: d.earned === 1 ? 'offset day earned' : 'offset days earned', t: d.used ? 'You took <b>' + fD(d.used) + '</b> off. Rest is part of the work too.' : 'Remember to take your days off.' });
  if (yr && d.skill) s.push({ c: 'p', f: 'stars', i: 'star', k: 'What you bring', n: esc(d.skill), h: 'your skill on file', t: 'Thank you for lending it to the office.' });
  var ps = wrapPersona(d); d.persona = ps;
  s.push({ c: 'z', f: 'persona', i: ps.i, k: 'Your PIO persona', persona: ps });
  s.push({ c: 'z', f: 'why', i: 'chart', k: 'Why this persona?', why: ps, h: ps.alt.length ? 'You stood out the most here' : 'Nothing stood out, and that is the point', t: ps.alt.length ? 'We compared your ' + (yr ? 'year' : 'month') + ' with ' + (ps.n > 1 ? 'all ' + ps.n + ' people' : 'everyone') + ' at PIO. Your strongest number picked your persona.' : 'You were there, steady, the whole ' + (yr ? 'year' : 'month') + '. Every office needs that.' });
  s.push({ c: 'g', f: 'card', d: d });
  return s;
}
/* the last page: everything on one card, like a summary you could screenshot */
/* the last page shows the very picture you can share; it is drawn once the page opens */
function wrapCard(d){
  var sum = (d.me.name || d.name) + ', ' + wrapName(d.p) + ' at PIO: ' + d.trips + ' trips, ' + d.events + ' events, ' + frac(d.earned) + ' offset days' + (d.persona ? ', ' + d.persona.name : '') + (d.top.length ? ', top town ' + d.top[0][0] : '') + '.';
  return '<button type="button" class="wrap-poster wrap-share-pic" aria-label="Your recap picture: ' + esc(sum) + ' Tap to share or save it."><img alt=""></button>' +
    '<h2 class="wrap-bye">Salamat, ' + esc(d.name) + '.</h2><p>See you in ' + wrapNext(d.p) + '.</p>';
}
var WRAP_DECO = {
  seal: '<img src="pio-logo.webp" alt="" class="wd-seal"><i class="wd-ring"></i><i class="wd-ring r2"></i>',
  road: '<i class="wd-road"></i><i class="wd-road r2"></i><i class="wd-blob"></i>',
  burst: '<i class="wd-burst"></i><i class="wd-blob b2"></i>',
  pair: '<i class="wd-blob"></i><i class="wd-blob b2"></i>',
  rings: '<i class="wd-ring"></i><i class="wd-ring r2"></i><i class="wd-ring r3"></i>',
  stars: '<i class="wd-star"></i><i class="wd-star s2"></i><i class="wd-star s3"></i>',
  card: '<i class="wd-blob"></i><i class="wd-blob b2"></i><i class="wd-conf"></i>',
  persona: '<i class="wd-burst"></i><i class="wd-ring r3"></i>',
  map: '<i class="wd-grid"></i><i class="wd-blob"></i>',
  week: '<i class="wd-blob"></i><i class="wd-ring r3"></i>',
  night: '<i class="wd-moon"></i><i class="wd-star"></i><i class="wd-star s2"></i><i class="wd-star s3"></i>'
};
/* "Your PIO persona": what stands out most about you compared with everyone else in the office that period */
var WRAP_PERSONAS = [
  // id, icon, name, line, the number it reads, smallest value that counts, why (n = your number)
  ['early', 'sun', 'The Early Bird', 'You were up before the sun more than anyone.', function(d){ return d.earlyN; }, 2, function(n){ return n + ' calls before 7:30 AM'; }],
  ['owl', 'moon', 'The Night Owl', 'When the office went home, you were still out covering.', function(d){ return d.lateN; }, 2, function(n){ return n + ' events into the evening'; }],
  ['road', 'plane', 'The Road Warrior', 'Your bag was always packed.', function(d){ return d.trips; }, 3, function(n){ return n + ' trips'; }],
  ['explorer', 'flag', 'The Explorer', 'New town, new story. You went everywhere.', function(d){ return d.spotsN; }, 3, function(n){ return n + ' different places'; }],
  ['field', 'camera', 'The Field Reporter', 'If it happened, you were there to cover it.', function(d){ return d.events; }, 3, function(n){ return n + ' events covered'; }],
  ['wolf', 'out', 'The Lone Wolf', 'You took on the road solo and got it done.', function(d){ return d.solo; }, 2, function(n){ return n + ' trips on your own'; }],
  ['social', 'users', 'The Social Butterfly', 'You worked with half the office, and they loved it.', function(d){ return d.pals; }, 4, function(n){ return n + ' different partners'; }],
  ['weekend', 'cal', 'The Weekend Warrior', 'Saturdays and Sundays? Still on duty.', function(d){ return d.wk[5] + d.wk[6]; }, 2, function(n){ return n + ' weekend assignments'; }],
  ['jack', 'sliders', 'The Jack of All Trades', 'Camera, mic, pen: you can do it all.', function(d){ return d.skills; }, 3, function(n){ return n + ' skills on file'; }],
  ['grind', 'clock', 'The Overtimer', 'You put in the extra hours, and earned every offset.', function(d){ return d.earned; }, 3, function(n){ return frac(n) + ' offset days earned'; }],
  ['finisher', 'tick', 'The Finisher', 'You never left a task half-done.', function(d){ return d.fin; }, 3, function(n){ return n + ' task steps finished'; }],
  ['boss', 'list', 'The Delegator', 'You kept the whole team moving.', function(d){ return d.made; }, 3, function(n){ return n + ' tasks handed out'; }],
  ['holiday', 'monument', 'The Holiday Hero', 'Holidays off? Not for you. The province needed you.', function(d){ return d.holN; }, 1, function(n){ return n + (n === 1 ? ' holiday' : ' holidays') + ' on duty'; }],
  ['haul', 'route', 'The Long Hauler', 'Day trips are for beginners.', function(d){ return d.longest; }, 3, function(n){ return 'a ' + n + '-day trip'; }],
  ['regular', 'history', 'The Regular', 'They know you by name there.', function(d){ return d.top.length ? d.top[0][1] : 0; }, 3, function(n, d){ return n + ' visits to ' + d.top[0][0]; }],
  ['duo', 'shield', 'The Dynamic Duo', 'You and ' + '{pal}' + ': the office\u2019s favourite tandem.', function(d){ return d.palN; }, 3, function(n, d){ return n + ' trips with ' + d.pal.name.split(' ')[0]; }],
  ['sprint', 'refresh', 'The Sprinter', 'Three things in one day? Easy.', function(d){ return d.bigDayN; }, 3, function(n){ return n + ' things in a single day'; }],
  ['monday', 'bell', 'The Monday Motivator', 'While everyone dreaded Mondays, you got going.', function(d){ return d.mon; }, 3, function(n){ return n + ' Monday assignments'; }],
  ['saver', 'pie', 'The Saver', 'You keep your offsets like savings. Treat yourself soon.', function(d){ return d.p.length === 4 ? d.bal : 0; }, 5, function(n){ return frac(n) + ' offset days in the bank'; }],
  ['rest', 'month', 'The Balanced One', 'Work hard, rest well. You did both.', function(d){ return d.used; }, 3, function(n){ return fD(n) + ' off taken'; }],
  ['gate', 'shield', 'The Gatekeeper', 'Every offset passed through your hands, fair and square.', function(d){ return d.reviews; }, 3, function(n){ return n + ' offsets reviewed'; }],
  ['dispatch', 'route', 'The Dispatcher', 'You sent the team out the door with their papers in order.', function(d){ return d.prepared; }, 2, function(n){ return n + ' travel orders prepared'; }],
  ['keeper', 'folder', 'The Record Keeper', 'Every leave on file, every balance right.', function(d){ return d.recorded; }, 2, function(n){ return n + ' leaves recorded'; }],
  ['shutter', 'camera', 'The Shutterbug', 'If it moved, you had it in focus.', function(d){ return d.jobN('Photo Documentation'); }, 2, function(n){ return n + ' photo assignments'; }],
  ['director', 'eye', 'The Director', 'Rolling, always rolling.', function(d){ return d.jobN('Video Documentation'); }, 2, function(n){ return n + ' video assignments'; }],
  ['caster', 'radio', 'The Broadcaster', 'You took the province live.', function(d){ return d.jobN('Livestreaming'); }, 2, function(n){ return n + ' livestreams'; }],
  ['wordsmith', 'pen', 'The Wordsmith', 'The story was never done until you wrote it.', function(d){ return d.jobN('News and Write-up'); }, 2, function(n){ return n + ' write-ups'; }],
  ['voice', 'megaphone', 'The Voice', 'Mic in hand, crowd in the palm of it.', function(d){ return d.jobN('Emcee or Hosting'); }, 1, function(n){ return n + (n === 1 ? ' event hosted' : ' events hosted'); }],
  ['multi', 'sliders', 'The Multi-Hyphenate', 'Photographer-writer-host. Pick a lane? No thanks.', function(d){ return d.jobs.length; }, 3, function(n){ return n + ' different jobs'; }],
  ['chronicler', 'edit', 'The Chronicler', 'Every week, written down. Payroll loves you.', function(d){ return d.reps; }, 5, function(n){ return n + ' reports sent'; }],
  ['punctual', 'clock', 'The Punctual One', 'In before 4:30, like clockwork.', function(d){ return d.onTime; }, 5, function(n){ return n + ' reports in on time'; }],
  ['storyteller', 'list', 'The Storyteller', 'Your accomplishment reports read like a novel.', function(d){ return d.reps >= 3 ? Math.round(d.repTasks / d.reps * 10) / 10 : 0; }, 4, function(n){ return n + ' tasks per report on average'; }],
  ['steady', 'star', 'The Steady Hand', 'Month after month, you showed up.', function(d){ return d.months; }, 1, function(n){ return n ? 'active ' + n + (n === 1 ? ' month' : ' months') : 'present and accounted for'; }]
];
var WRAP_ALL = {};
function wrapPersona(d){
  // everyone's numbers for the same period (worked out once per period)
  var all = WRAP_ALL[d.p] || (WRAP_ALL[d.p] = (S.users || []).filter(function(x){ return x.active !== false; }).map(function(x){ return wrapData(x.username, d.p); }).filter(wrapHas));
  var best = null, cands = [];
  WRAP_PERSONAS.forEach(function(P, k){
    var v = P[4](d); if (!(v >= P[5])) return;
    var vals = all.map(function(o){ return +P[4](o) || 0; });
    var below = vals.filter(function(x){ return x < v; }).length, score = all.length > 1 ? below / (all.length - 1) : 0.5;
    if (P[0] === 'steady') score = Math.min(score, 0.3);   // the fallback: only wins when nothing else stands out
    var c = { P: P, v: v, score: score, avg: vals.length ? vals.reduce(function(a, x){ return a + x; }, 0) / vals.length : 0, mx: Math.max.apply(null, vals.concat([v])), rank: vals.filter(function(x){ return x > v; }).length + 1 };
    if (P[0] !== 'steady') cands.push(c); else best = c;
  });
  // the highest percentile wins; on a tie, the number furthest above the office average
  cands.sort(function(a, b){ return b.score - a.score || b.v / (a.avg + b.avg ? b.avg || 0.1 : 1) - a.v / (a.avg + b.avg ? a.avg || 0.1 : 1); });
  if (cands.length && (!best || cands[0].score >= best.score)) best = cands[0];
  if (!best) best = { P: WRAP_PERSONAS[WRAP_PERSONAS.length - 1], v: d.months, score: 0 };
  var top = Math.round((1 - best.score) * 100);
  return { id: best.P[0], i: best.P[1], name: best.P[2], line: best.P[3].replace('{pal}', d.pal ? d.pal.name.split(' ')[0] : 'your partner'), why: best.P[6](best.v, d), n: all.length, alt: cands.slice(0, 3).map(function(c){ return { name: c.P[2], i: c.P[1], why: c.P[6](c.v, d), v: c.v, avg: c.avg, mx: c.mx || 1, rank: c.rank }; }), rank: all.length > 3 && best.rank === 1 ? 'The most in the office' : all.length > 3 && best.score >= 0.75 ? 'Top ' + Math.max(1, top) + '% in the office' : '' };
}
/* top places: a ranked list with bars; the week: seven bars, your day lit up */
function wrapPersonaHtml(ps){
  return '<div class="wrap-pb">' + ic(ps.i) + '</div><div class="wrap-pn">' + esc(ps.name) + '</div><p class="wrap-pl">' + esc(ps.line) + '</p>' +
    '<div class="wrap-pw"><span>' + ic('chart') + esc(ps.why) + '</span>' + (ps.rank ? '<span class="hot">' + ic('star') + ps.rank + '</span>' : '') + '</div>';
}
function wrapList(list){
  var mx = list[0][1];
  return '<ol class="wrap-rank">' + list.map(function(r, k){ return '<li style="--w:' + Math.max(18, Math.round(r[1] / mx * 100)) + '%;--k:' + k + '"><span class="wr-n">' + (k + 1) + '</span><span class="wr-t">' + esc(r[0]) + '</span><span class="wr-c">' + (r[2] != null ? esc(r[2]) : r[1] + '×') + '</span></li>'; }).join('') + '</ol>';
}
function wrapWeek(wk, wi){
  var mx = Math.max.apply(null, wk) || 1, L = ['M', 'T', 'W', 'T', 'F', 'S', 'S'], F = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return '<div class="wrap-week" role="img" aria-label="' + wk.map(function(v, k){ return F[k] + ' ' + v; }).join(', ') + '">' + wk.map(function(v, k){
    return '<div class="ww' + (k === wi ? ' on' : '') + '" style="--h:' + Math.max(6, Math.round(v / mx * 100)) + '%;--k:' + k + '"><b>' + (v || '') + '</b><i></i><span>' + L[k] + '</span></div>'; }).join('') + '</div>';
}
function wrapCount(el, to, fr){
  if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var t0 = performance.now() + 250, dur = 1100;
  (function step(t){ var k = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 3), v = to * e;
    var txt = fr ? frac(Math.round(v * 4) / 4) : String(Math.round(v));
    if (txt !== el.textContent && t - (el._tk || 0) > 55 && k > 0 && k < 1){ el._tk = t; WrapMusic.sfx('tick'); }
    el.textContent = txt; if (k < 1) requestAnimationFrame(step); else { el.classList.add('is-pop'); if (to) WrapMusic.sfx('ding'); } })(t0);
}
/* "Why this persona?": your strongest numbers next to the office average */
function wrapWhyHtml(ps){
  if (!ps.alt.length) return '<div class="wrap-pb is-sm">' + ic(ps.i) + '</div>';
  return '<div class="wy-key" aria-hidden="true"><span><i></i>You</span><span><em></em>Office average</span></div><ol class="wrap-why">' + ps.alt.map(function(a, k){
    var me = Math.max(6, Math.round(a.v / a.mx * 100)), avg = Math.max(2, Math.round(a.avg / a.mx * 100));
    return '<li style="--k:' + k + '"><span class="wy-ic">' + ic(a.i) + '</span><div class="wy-b"><span class="wy-p">' + esc(a.name) + (k ? '' : ' · yours') + '</span><b>' + esc(a.why) + '</b>' +
      '<span class="wy-bar" style="--me:' + me + '%;--avg:' + avg + '%" role="img" aria-label="You ' + frac(a.v) + ', office average ' + frac(Math.round(a.avg * 10) / 10) + '"><i></i><em></em></span>' +
      '<span class="wy-s">' + (a.rank === 1 ? 'The most in the office' : 'Number ' + a.rank + ' in the office') + ' · average ' + frac(Math.round(a.avg * 4) / 4) + '</span></div></li>';
  }).join('') + '</ol>';
}
/* every word of a headline rises out of its own line, one after another */
function wrapSplit(el, d0){
  if (!el) return;
  el.setAttribute('aria-label', el.innerText.replace(/\s+/g, ' ').trim());
  var w = 0, walk = function(n){
    [].slice.call(n.childNodes).forEach(function(c){
      if (c.nodeType === 3){
        var f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(function(t){
          if (!t) return;
          if (/^\s+$/.test(t)){ f.appendChild(document.createTextNode(t)); return; }
          var o = document.createElement('span'), i = document.createElement('span');
          o.className = 'wx'; i.textContent = t; i.style.setProperty('--d', (d0 + w++ * 0.07).toFixed(2) + 's'); o.appendChild(i); f.appendChild(o);
        });
        n.replaceChild(f, c);
      } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
    });
  };
  walk(el); el.classList.add('is-split');
}
/* make long words fit the width, then make the whole page fit the height (no text spills or splits mid-word) */
function wrapFit(c){
  if (!c) return;
  c.style.removeProperty('--z');
  [].slice.call(c.querySelectorAll('.wrap-n.is-w, .wrap-pn')).forEach(function(n){
    n.style.fontSize = ''; var w = n.clientWidth;
    if (w && n.scrollWidth > w + 1) n.style.fontSize = Math.floor(parseFloat(getComputedStyle(n).fontSize) * w / n.scrollWidth * 0.97) + 'px';
  });
  var k = c.children; if (!k.length) return;
  var cs = getComputedStyle(c), room = c.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  var need = function(){ var a = k[0], b = k[k.length - 1]; return b.offsetTop + b.offsetHeight - a.offsetTop; };
  var z = 1, h = need();
  for (var i = 0; i < 6 && h > room + 1 && z > 0.6; i++){ z = Math.max(0.6, z * Math.max(0.9, room / h)); c.style.setProperty('--z', z.toFixed(3)); h = need() * 1; }
}

/* ---------- recap music: an original loop, made on the spot with Web Audio (no files, no copyrighted songs) ---------- */
/* The recap's soundtrack and sound effects, all made in the browser (original, nothing copied).
   The song is drawn once into a recording and played as a seamless loop, so a busy slide or a slow
   phone can never make it skip or stop. Effects play on top; the music ducks under the big moments. */
var WrapMusic = (function(){
  var ac = null, cx, out, fx, master, mus, sfxBus, src = null, noise = null, muted = false, song = null, want = false, ours = false;
  var BPM = 108, S16 = 60 / BPM / 4, BAR = S16 * 16, T0 = 0.05;
  // Fmaj9 - Am7 - Dm9 - Bbmaj7 (bright, a little wistful), bass roots, an arpeggio on top
  var CH = [[53, 57, 60, 64, 67], [57, 60, 64, 67, 71], [50, 53, 57, 60, 64], [46, 50, 53, 57, 62]], BASS = [41, 45, 38, 46];
  var ARP = [0, 2, 4, 3, 1, 4, 2, 3], BASSPAT = { 0: 0, 3: 12, 6: 0, 8: 0, 10: 7, 14: 12 };
  function hz(m){ return 440 * Math.pow(2, (m - 69) / 12); }
  function env(g, t, a, peak, d){ g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(t, f, type, peak, a, d, dest, cut, glide){
    var o = cx.createOscillator(), g = cx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + a + d);
    var last = o;
    if (cut){ var lp = cx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; o.connect(lp); last = lp; }
    last.connect(g); g.connect(dest || out); env(g, t, a, peak, d); o.start(t); o.stop(t + a + d + 0.05);
  }
  function kick(t, v){ var o = cx.createOscillator(), g = cx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); o.connect(g); g.connect(out); env(g, t, 0.004, v, 0.32); o.start(t); o.stop(t + 0.4); }
  function hiss(t, v, type, f, d, dest, f2){ var s = cx.createBufferSource(), b = cx.createBiquadFilter(), g = cx.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = f2 ? 1.2 : 0.7; s.connect(b); b.connect(g); g.connect(dest || out); env(g, t, f2 ? d * 0.45 : 0.002, v, f2 ? d * 0.55 : d); s.start(t); s.stop(t + d + 0.05); }
  function makeNoise(c){ var n = c.createBuffer(1, c.sampleRate, c.sampleRate), ch = n.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; return n; }
  function play(n, t){
    var bar = Math.floor(n / 16) % 4, pos = n % 16, ch = CH[bar], intro = n < 32;
    if (pos === 0){ ch.forEach(function(m, i){ tone(t, hz(m), i % 2 ? 'triangle' : 'sawtooth', 0.018, 0.5, S16 * 15, fx, 1400); }); }
    if (!intro && (pos === 0 || pos === 8 || pos === 11)) kick(t, pos === 11 ? 0.32 : 0.5);
    if (!intro && (pos === 4 || pos === 12)) hiss(t, 0.16, 'bandpass', 1800, 0.16);
    if (pos % 2 === 0) hiss(t, pos % 4 === 2 ? 0.05 : 0.025, 'highpass', 7500, 0.05);
    if (!intro && BASSPAT[pos] != null) tone(t, hz(BASS[bar] + BASSPAT[pos] - 12), 'triangle', 0.2, 0.005, S16 * 1.8, out, 600);
    if (pos % 2 === 0) tone(t, hz(ch[ARP[(pos / 2) % 8]] + 12), 'square', intro ? 0.02 : 0.03, 0.003, 0.18, fx, 2600);
  }
  /* draw 2 intro bars + 8 bars once; bars 6-10 loop forever (bar 6 already carries the echo of bar 5, so the seam is clean) */
  function record(done){
    if (song) return done(song);
    var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OC) return;
    var sr = 44100, oc = new OC(2, Math.ceil((T0 + BAR * 10 + 0.5) * sr), sr);
    cx = oc; noise = makeNoise(oc); out = oc.createGain(); out.connect(oc.destination);
    var dl = oc.createDelay(1), fb = oc.createGain(), wet = oc.createGain(); fx = oc.createGain();
    dl.delayTime.value = S16 * 3; fb.gain.value = 0.32; wet.gain.value = 0.35;
    fx.connect(out); fx.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(out);
    for (var n = 0; n < 160; n++) play(n, T0 + n * S16);
    var p = oc.startRendering(); var fin = function(b){ song = b; done(b); };
    if (p && p.then) p.then(fin); else oc.oncomplete = function(e){ fin(e.renderedBuffer); };
  }
  function begin(b){
    if (!ac || src || !want) return;
    src = ac.createBufferSource(); src.buffer = b; src.loop = true; src.loopStart = T0 + BAR * 6; src.loopEnd = T0 + BAR * 10;
    src.connect(mus); src.start(ac.currentTime + 0.03);
  }
  function level(){ return muted ? 0.0001 : 0.5; }
  /* ---- sound effects, made on the spot on the live sound card ---- */
  var FX = {
    swoosh: function(t, back){ hiss(t, 0.11, 'bandpass', back ? 2600 : 380, 0.34, sfxBus, back ? 380 : 2600); },
    tick: function(t){ tone(t, 2100, 'sine', 0.045, 0.001, 0.03, sfxBus); },
    ding: function(t){ tone(t, hz(84), 'sine', 0.13, 0.004, 0.9, sfxBus); tone(t + 0.07, hz(91), 'sine', 0.09, 0.004, 1.1, sfxBus); tone(t, hz(96), 'triangle', 0.025, 0.003, 0.5, sfxBus); },
    pluck: function(t, k){ tone(t, hz([72, 76, 79, 84, 88][k % 5]), 'triangle', 0.08, 0.003, 0.28, sfxBus, 3200); },
    blip: function(t, k){ tone(t, hz(67 + k * 4), 'sine', 0.06, 0.003, 0.22, sfxBus, 0, hz(79 + k * 4)); },
    roll: function(t){ for (var j = 0; j < 14; j++){ var at = t + 0.55 * (1 - Math.pow(1 - j / 14, 1.6)); hiss(at, 0.03 + j * 0.008, 'bandpass', 1900, 0.07, sfxBus); } },
    reveal: function(t){ // cymbal swell, then a bright chord and a bell as the name lands
      hiss(t, 0.09, 'highpass', 5000, 1.6, sfxBus);
      [65, 69, 72, 76, 81].forEach(function(m, i){ tone(t, hz(m), i % 2 ? 'triangle' : 'sawtooth', 0.035, 0.01, 1.4, sfxBus, 2400); });
      tone(t + 0.04, hz(93), 'sine', 0.1, 0.004, 1.6, sfxBus); tone(t, hz(41), 'sine', 0.22, 0.01, 0.9, sfxBus);
    },
    chime: function(t){ [72, 76, 79, 84].forEach(function(m, i){ tone(t + i * 0.09, hz(m + 12), 'sine', 0.08, 0.004, 0.9, sfxBus); }); }
  };
  return {
    start: function(){
      want = true;
      if (!ac){
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        try {
          ac = new AC(); cx = ac; ours = false;
          var comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
          master = ac.createGain(); master.gain.value = 0.0001; master.connect(comp);
          mus = ac.createGain(); mus.gain.value = 1; mus.connect(master);
          sfxBus = ac.createGain(); sfxBus.gain.value = 1; sfxBus.connect(master);
          master.gain.setTargetAtTime(level(), ac.currentTime, 0.6);
          // a phone may pause the sound by itself (a call, the lock screen): pick it back up
          ac.onstatechange = function(){ if (ac && !ours && ac.state !== 'running' && ac.state !== 'closed' && !document.hidden) ac.resume(); };
          if (ac.state === 'suspended') ac.resume();
        } catch(e){ ac = null; return; }
      }
      var live = ac; record(function(b){ if (ac !== live) return; cx = ac; noise = makeNoise(ac); begin(b); });
    },
    stop: function(){
      want = false; if (!ac) return; var a = ac, m = master; ac = null; src = null;
      try { m.gain.setTargetAtTime(0.0001, a.currentTime, 0.12); } catch(e){}
      setTimeout(function(){ try { a.close(); } catch(e){} }, 700);
    },
    mute: function(m){ muted = m; if (ac) master.gain.setTargetAtTime(level(), ac.currentTime, 0.15); },
    wake: function(){ ours = false; if (ac && ac.state !== 'running') ac.resume(); },
    sleep: function(){ ours = true; if (ac && ac.state === 'running') ac.suspend(); },
    /* play a sound effect now (or `at` seconds from now); quiet while muted */
    sfx: function(name, at, k){
      if (!ac || muted || ac.state !== 'running' || !FX[name] || !noise) return;
      cx = ac; try { FX[name](ac.currentTime + (at || 0) + 0.01, k || 0); } catch(e){}
    },
    /* let the music step back for a big moment */
    duck: function(sec){ if (!ac) return; var t = ac.currentTime; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(0.3, t, 0.08); mus.gain.setTargetAtTime(1, t + (sec || 1.5), 0.4); }
  };
})();

function wrapPosterIn(el, d){
  var b = el.querySelector('.wrap-poster img'); if (!b) return;
  if (!d.persona) d.persona = wrapPersona(d);
  wrapShareBlob(d).then(function(blob){
    var url = URL.createObjectURL(blob);
    b.onload = function(){ b.parentNode.classList.add('is-in'); URL.revokeObjectURL(url); };
    b.onerror = function(){ URL.revokeObjectURL(url); };
    b.src = url;
  }).catch(function(){ b.parentNode.hidden = true; });
}
function wrapSounds(s, dir){
  if (dir) WrapMusic.sfx('swoosh', 0, dir === 'prev' ? 1 : 0);   // a rising swoosh forward, a falling one back
  if (s.persona){ WrapMusic.duck(2.6); WrapMusic.sfx('roll', 0.1); WrapMusic.sfx('reveal', 0.75); }
  else if (s.list) s.list.slice(0, 5).forEach(function(r, k){ WrapMusic.sfx('pluck', 0.1 + k * 0.09, k); });
  else if (s.why && s.why.alt) s.why.alt.forEach(function(r, k){ WrapMusic.sfx('blip', 0.35 + k * 0.12, k); });
  else if (s.f === 'card'){ WrapMusic.duck(1.2); WrapMusic.sfx('chime', 0.2); }
  else if (s.f === 'seal' && !dir) WrapMusic.sfx('chime', 0.5);
}
var WRAP_CLOSE = null;   // closes the recap that is open, so two can never run (and stop each other's music)
function wrapOpen(p){
  if (WRAP_CLOSE) WRAP_CLOSE(true);
  p = String(p || wrapYear() || wrapLastMonth()); WRAP_ALL = {};
  var d = wrapData(S.me.username, p), slides = wrapSlides(d), i = 0, nm = wrapName(p);
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var muted = lGet('pio_wrap_mute') === '1', held = false, paused = still, downAt = 0, ox = '50%', oy = '50%';
  var o = document.createElement('div'); o.className = 'wrap-o' + (paused ? ' is-paused' : ''); o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Your ' + nm + ' at PIO');
  document.body.appendChild(o); document.body.classList.add('locked');
  var appEl = document.getElementById('app'); if (appEl) appEl.inert = true;
  var back = document.activeElement;
  WrapMusic.mute(muted); WrapMusic.start();
  var gone = false;
  function close(swap){ if (gone) return; gone = true; WRAP_CLOSE = null; if (!swap) WrapMusic.stop(); o.remove(); document.body.classList.remove('locked'); if (appEl) appEl.inert = false; document.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', vis); lSet('pio_wrap_seen_' + p, '1'); render(); if (back && back.focus) back.focus(); }
  function dur(s){ return s.f === 'card' ? 0 : s.list || s.why || s.week ? 9 : s.persona ? 8 : 6.5; }
  function sync(){
    o.classList.toggle('is-paused', paused || held);
    [].forEach.call(o.querySelectorAll('.wrap-pp'), function(pp){ pp.innerHTML = ic(paused ? 'play' : 'pause'); pp.setAttribute('aria-label', paused ? 'Play' : 'Pause'); });
    [].forEach.call(o.querySelectorAll('.wrap-snd'), function(sn){ sn.innerHTML = ic(muted ? 'mute' : 'sound'); sn.setAttribute('aria-label', muted ? 'Turn music on' : 'Turn music off'); });
  }
  function draw(dir){ var s = slides[i], num = typeof s.n === 'number', t = dur(s);
    var el = document.createElement('div');
    el.className = 'wrap-s wv-' + s.c + ' wf-' + s.f + (dir ? ' is-' + dir : ' is-first');
    el.style.setProperty('--ox', ox); el.style.setProperty('--oy', oy);
    el.innerHTML = '<div class="wrap-deco" aria-hidden="true">' + (WRAP_DECO[s.f] || '') + (s.i && s.f !== 'seal' && s.f !== 'persona' && s.f !== 'why' ? '<span class="wd-ic">' + ic(s.i) + '</span>' : '') + '</div>' +
      '<div class="wrap-bars">' + slides.map(function(x, k){ return k < i ? '<i class="on"></i>' : k === i ? '<i class="now"' + (t ? ' style="--dur:' + t + 's"' : '') + '><b></b></i>' : '<i></i>'; }).join('') + '</div>' +
      '<div class="wrap-top"><div class="wrap-brand"><img src="pio-logo.webp" alt="">PIO Overwatch</div>' +
      (still || !t ? '' : '<button type="button" class="wrap-ib wrap-pp"></button>') + '<button type="button" class="wrap-ib wrap-snd"></button>' +
      '<button type="button" class="wrap-ib wrap-x" aria-label="Close">' + ic('x') + '</button></div>' +
      '<div class="wrap-c" aria-live="polite">' + (s.f === 'card' ? wrapCard(s.d) :
        (s.k ? '<span class="wrap-k">' + (s.i ? ic(s.i) : '') + s.k + '</span>' : '') + (s.av ? '<div class="wrap-avs">' + s.av + '</div>' : '') +
        (s.list ? wrapList(s.list) : s.week ? wrapWeek(s.week, s.wi) : s.persona ? wrapPersonaHtml(s.persona) : s.why ? wrapWhyHtml(s.why) : '') +
        (s.n != null ? '<div class="wrap-n' + (num ? '' : ' is-w') + '">' + (num ? (s.frac ? frac(s.n) : s.n) : s.n) + '</div>' : '') + (s.h ? '<h2>' + s.h + '</h2>' : '') + (s.t ? '<p>' + s.t + '</p>' : '')) + '</div>' +
      '<div class="wrap-nav"><button type="button" class="wrap-prev"' + (i ? '' : ' disabled') + ' aria-label="Back">' + ic('left') + '</button><span>' + (i + 1) + ' of ' + slides.length + '</span><button type="button" class="wrap-next">' + (i === slides.length - 1 ? 'Done' : 'Next') + ic('right') + '</button></div>';
    // the old page stays underneath while the new colour sweeps in over it
    [].slice.call(o.querySelectorAll('.wrap-s')).forEach(function(x){ if (x.classList.contains('is-out')) x.remove(); else { x.classList.add('is-out'); x.setAttribute('aria-hidden', 'true'); setTimeout(function(){ x.remove(); }, 700); } });
    o.appendChild(el); sync();
    var c = el.querySelector('.wrap-c');
    if (!still && s.f !== 'card') wrapSplit(c.querySelector('h2'), s.n != null || s.list || s.week ? 0.42 : 0.2);
    wrapFit(c);
    if (num) wrapCount(c.querySelector('.wrap-n'), s.n, s.frac);
    wrapSounds(s, dir);
    if (s.f === 'card') wrapPosterIn(el, d);
    var bar = el.querySelector('.wrap-bars .now b'); if (bar && t) bar.addEventListener('animationend', function(){ if (slides[i] === s && !paused){ ox = '50%'; oy = '50%'; go(i + 1, 'next'); } });
    el.querySelector('.wrap-next').focus({ preventScroll: true }); }
  function go(k, dir){ if (k >= slides.length) return close(); if (k < 0) return; var was = i; i = k; if (i !== was || !dir) draw(dir || 'next'); else draw('again'); }
  function key(e){ ox = '50%'; oy = '50%'; if (e.key === 'Escape') close(); else if (e.key === 'Tab'){ var f = [].filter.call(o.querySelectorAll('button:not([disabled])'), function(x){ return x.offsetParent !== null; }); if (f.length){ var first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); } } } else if (e.key === 'ArrowRight') go(i + 1, 'next'); else if (e.key === 'ArrowLeft' && i) go(i - 1, 'prev'); else if (e.key === ' ' && !still && !(e.target.closest && e.target.closest('button'))){ e.preventDefault(); paused = !paused; sync(); } }
  function vis(){ if (document.hidden){ WrapMusic.sleep(); held = true; } else { WrapMusic.wake(); held = false; } sync(); }
  // press and hold anywhere to pause, like a story; a quick tap moves on (left third goes back)
  o.addEventListener('pointerdown', function(e){ WrapMusic.wake(); if (e.target.closest('button')) return; downAt = Date.now(); held = true; sync(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function(n){ o.addEventListener(n, function(){ if (held && !document.hidden){ held = false; sync(); } }); });
  o.addEventListener('click', function(e){
    var sb = o.querySelector('.wrap-s:not(.is-out)'), b = sb ? sb.getBoundingClientRect() : o.getBoundingClientRect();
    ox = Math.round(e.clientX - b.left) + 'px'; oy = Math.round(e.clientY - b.top) + 'px';
    if (e.target.closest('.wrap-x')) return close();
    if (e.target.closest('.wrap-snd')){ muted = !muted; lSet('pio_wrap_mute', muted ? '1' : ''); WrapMusic.mute(muted); if (!muted) WrapMusic.start(); return sync(); }
    if (e.target.closest('.wrap-pp')){ paused = !paused; return sync(); }
    if (e.target.closest('.wrap-prev')) return go(i - 1, 'prev');
    if (e.target.closest('.wrap-next')) return go(i + 1, 'next');
    if (e.target.closest('button, a')) return;
    if (downAt && Date.now() - downAt > 350) return;   // that was a hold, not a tap
    var r = o.getBoundingClientRect();
    if (e.clientX < r.left + r.width / 3) go(i - 1, 'prev'); else go(i + 1, 'next');
  });
  document.addEventListener('keydown', key); document.addEventListener('visibilitychange', vis); WRAP_CLOSE = close; draw();
}
(function(){
  var VD = viewDashboard;
  viewDashboard = function(){
    var r = VD(); if (!S.me) return r;
    var y = wrapYear(), lm = wrapLastMonth(), foot = [], card = '';
    var dy = y ? wrapData(S.me.username, y) : null, dm = wrapData(S.me.username, lm);
    var mk = function(p, d, what){ return '<button type="button" class="span-12 wrap-card' + (p.length === 4 ? '' : ' is-m') + '" data-act="wrapOpen" data-p="' + p + '"><img src="pio-logo.webp" alt="" class="wrap-card-seal"><span class="wrap-k">' + what + '</span><b>Your ' + wrapName(p) + ' at PIO</b><span>' +
      [d.trips ? d.trips + (d.trips === 1 ? ' trip' : ' trips') : '', d.events ? d.events + (d.events === 1 ? ' event' : ' events') : ''].filter(Boolean).join(' · ') + (d.trips || d.events ? ' and more. ' : '') + 'Tap to look back.</span>' + ic('right') + '</button>'; };
    if (dy && wrapHas(dy)){ if (!lGet('pio_wrap_seen_' + y)) card = mk(String(y), dy, y + ' in review'); foot.push([String(y), 'Your ' + y + ' at PIO']); }
    if (wrapHas(dm)){ if (!card && +today().slice(8) <= 10 && !lGet('pio_wrap_seen_' + lm)) card = mk(lm, dm, 'Last month'); foot.push([lm, 'Your ' + wrapName(lm)]); }
    if (card) r.body = r.body.replace('<div class="grid dash">', '<div class="grid dash">' + card);
    if (foot.length) r.body = r.body.replace('<div class="dash-foot">', '<div class="dash-foot">' + foot.map(function(f){ return '<button class="btn btn-sm btn-ghost" data-act="wrapOpen" data-p="' + f[0] + '">' + ic('star') + f[1] + '</button>'; }).join(''));
    return r;
  };
})();
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="wrapOpen"]'); if (t) wrapOpen(t.dataset.p); });

/* =====================================================================
   v131: share your recap, travel order tracker, Ctrl+K search, leave-by,
   on this day, offset nudge, and filters that stay between visits.
   ===================================================================== */

/* ---------- share your recap: the summary card drawn as a picture (1080 × 1920) ---------- */
/* the share picture: a story-sized poster (1080 × 1920) with the persona, the numbers, the towns and the months */
var WRAP_TOWN_SHORT = { 'Jose Panganiban': 'J. Panganiban', 'San Lorenzo Ruiz': 'San Lorenzo Ruiz', 'Santa Elena': 'Sta. Elena' };
function wrapShareBlob(d){
  var W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
  var F = 'Montserrat, sans-serif', B = '"Public Sans", sans-serif';
  var LIME = '#C6F432', PINK = '#FF4FD8', SUN = '#FFE066', SKY = '#4CC9F0', INK = '#160A22';
  var path = function(x, y, w, h, r){ r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  var rr = function(x, y, w, h, r, fill){ path(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
  var font = function(sz, wt, fam){ g.font = (wt || 800) + ' ' + sz + 'px ' + (fam || F); };
  var fit = function(t, max, size, wt, fam){ var sz = size; do { font(sz, wt, fam); sz -= 2; } while (g.measureText(t).width > max && sz > 16); };
  var text = function(t, x, y, col, al){ g.fillStyle = col; g.textAlign = al || 'left'; g.fillText(t, x, y); };
  var wrapLines = function(t, max){ var w = String(t).split(' '), out = [], cur = ''; w.forEach(function(x){ var n = cur ? cur + ' ' + x : x; if (g.measureText(n).width > max && cur){ out.push(cur); cur = x; } else cur = n; }); if (cur) out.push(cur); return out; };
  var img = function(src){ var im = new Image(); return new Promise(function(r){ im.onload = function(){ r(im); }; im.onerror = function(){ r(null); }; im.src = src; }); };
  var icon = function(n, col){ return img('data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" fill="none" stroke="' + col + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[n] || ICONS.star) + '</svg>')); };
  var ps = d.persona, yr = d.p.length === 4;
  return Promise.all([document.fonts ? document.fonts.load('900 80px Montserrat') : 0, document.fonts ? document.fonts.load('800 40px Montserrat') : 0, document.fonts ? document.fonts.load('600 30px "Public Sans"') : 0,
    img('pio-logo.webp'), icon(ps ? ps.i : 'star', INK)]).then(function(r){
    var seal = r[3], pic = r[4];
    /* ---- background: deep green into violet, glowing blobs, a faint grid, confetti ---- */
    var bg = g.createLinearGradient(0, 0, W * 0.4, H); bg.addColorStop(0, '#04170B'); bg.addColorStop(.5, '#0B3D20'); bg.addColorStop(1, '#1E0F4D'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    [[W - 60, 260, 420, '#1DB954', .5], [80, 1180, 380, '#7C3AED', .45], [W - 120, 1700, 360, PINK, .28], [200, 120, 260, LIME, .18]].forEach(function(b){
      var rg = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]); rg.addColorStop(0, b[3]); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = b[4]; g.fillStyle = rg; g.fillRect(b[0] - b[2], b[1] - b[2], b[2] * 2, b[2] * 2); });
    g.globalAlpha = .05; g.strokeStyle = '#fff'; g.lineWidth = 2; for (var gx = 0; gx <= W; gx += 90){ g.beginPath(); g.moveTo(gx, 0); g.lineTo(gx, H); g.stroke(); } for (var gy = 0; gy <= H; gy += 90){ g.beginPath(); g.moveTo(0, gy); g.lineTo(W, gy); g.stroke(); }
    g.globalAlpha = .75; var cols = [SUN, PINK, SKY, LIME];
    // confetti only along the edges and around the title, never over the cards
    for (var k = 0; k < 40; k++){ var side = k % 4, cy = (k * 389 + 70) % H, cx = side === 0 ? 18 + (k * 7) % 34 : side === 1 ? W - 18 - (k * 11) % 34 : side === 2 ? 640 + (k * 53) % 380 : 700 + (k * 37) % 330; if (side > 1) cy = 190 + (k * 97) % 330; g.save(); g.translate(cx, cy); g.rotate(k); g.fillStyle = cols[k % 4]; if (k % 3) g.fillRect(-9, -3, 18, 6); else { g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); } g.restore(); }
    g.globalAlpha = 1;

    /* ---- header ---- */
    if (seal){ g.fillStyle = '#fff'; g.beginPath(); g.arc(112, 112, 46, 0, 7); g.fill(); g.drawImage(seal, 70, 70, 84, 84); }
    font(30, 800); text('PIO OVERWATCH', 178, 104, '#fff'); font(24, 600, B); text('Provincial Information Office', 178, 138, 'rgba(255,255,255,.7)');
    var tag = yr ? d.p + ' RECAP' : 'MONTHLY RECAP'; font(26, 900); var tw = g.measureText(tag).width + 48; rr(W - 70 - tw, 80, tw, 60, 30, LIME); text(tag, W - 70 - tw / 2, 120, INK, 'center');

    /* ---- title ---- */
    fit(d.me.name || d.name, W - 140, 64, 800); text(d.me.name || d.name, 70, 262, '#fff');
    var big = yr ? d.p : wrapName(d.p).split(' ')[0].toUpperCase(); fit(big, W - 140, yr ? 250 : 170, 900);
    var tg = g.createLinearGradient(70, 0, 70 + g.measureText(big).width, 0); tg.addColorStop(0, SUN); tg.addColorStop(.55, PINK); tg.addColorStop(1, SKY);
    text(big, 64, yr ? 470 : 440, tg);
    font(40, 800); text(yr ? 'MY YEAR AT PIO' : 'MY ' + d.p.slice(0, 4) + ' MONTH AT PIO', 72, 515, '#fff');

    /* ---- persona card ---- */
    var py = 550, ph = 280;
    var pg = g.createLinearGradient(70, py, W - 70, py + ph); pg.addColorStop(0, SUN); pg.addColorStop(1, PINK); rr(70, py, W - 140, ph, 44, pg);
    g.save(); path(70, py, W - 140, ph, 44); g.clip(); g.globalAlpha = .18; g.fillStyle = '#fff'; for (var sx = -200; sx < W; sx += 70){ g.beginPath(); g.moveTo(sx, py + ph); g.lineTo(sx + 160, py); g.lineTo(sx + 190, py); g.lineTo(sx + 30, py + ph); g.fill(); } g.restore(); g.globalAlpha = 1;
    rr(110, py + 40, 150, 150, 40, 'rgba(255,255,255,.55)'); if (pic) g.drawImage(pic, 137, py + 67, 96, 96);
    font(26, 900); text('MY PERSONA', 296, py + 72, 'rgba(22,10,34,.7)');
    fit(ps ? ps.name : 'The Steady One', W - 140 - 260, 66, 900); text(ps ? ps.name : 'The Steady One', 294, py + 142, INK);
    if (ps && ps.rank){ font(24, 900); var rt = ps.rank.toUpperCase(), rw = g.measureText(rt).width + 40; rr(296, py + 164, rw, 44, 22, INK); text(rt, 296 + rw / 2, py + 195, SUN, 'center'); }
    if (ps && ps.line){ fit(ps.line, W - 140 - 80, 30, 600, B); text(ps.line, 110, py + 246, INK); }

    /* ---- the big three ---- */
    var ny = 860, nums = [[String(d.trips), d.trips === 1 ? 'trip' : 'trips', SKY], [String(d.events), d.events === 1 ? 'event covered' : 'events covered', PINK], [frac(d.earned), 'offset days', LIME]];
    nums.forEach(function(n, i){ var x = 70 + i * 320; rr(x, ny, 300, 170, 36, 'rgba(255,255,255,.08)'); rr(x + 30, ny + 140, 60, 8, 4, n[2]);
      fit(n[0], 250, 96, 900); text(n[0], x + 28, ny + 96, '#fff'); font(26, 700, B); text(n[1], x + 30, ny + 128, 'rgba(255,255,255,.75)'); });

    /* ---- quick facts ---- */
    var facts = [];
    if (d.pal) facts.push(['Top partner', d.pal.name.split(' ')[0]]);
    if (d.trips + d.events >= 2) facts.push(['Busiest day', ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'][d.wk.indexOf(Math.max.apply(null, d.wk))]]);
    if (d.longest > 1 && d.longTo) facts.push(['Longest trip', d.longest + ' days']);
    else if (d.bigDay && d.bigDayN > 1) facts.push(['Biggest day', fDate(d.bigDay, { month: 'short', day: 'numeric' })]);
    var fy = 1055, fw = facts.length ? (W - 140 - (facts.length - 1) * 20) / facts.length : 0;
    facts.slice(0, 3).forEach(function(f, i){ var x = 70 + i * (fw + 20); rr(x, fy, fw, 100, 30, 'rgba(255,255,255,.95)');
      font(20, 800); text(f[0].toUpperCase(), x + 26, fy + 36, '#6B5A7A'); fit(f[1], fw - 52, 36, 900); text(f[1], x + 26, fy + 80, INK); });
    var cy0 = facts.length ? 1180 : 1055;

    /* ---- top towns + the months ---- */
    var cw = (W - 160) / 2, ch = 330;
    rr(70, cy0, cw, ch, 36, 'rgba(255,255,255,.08)');
    font(24, 900); text(d.top.every(function(x){ return wrapIsTown(x[0]); }) ? 'TOP TOWNS' : 'TOP PLACES', 100, cy0 + 52, LIME);
    var top = d.top.slice(0, 3), mx = top.length ? top[0][1] : 1;
    if (!top.length){ font(28, 600, B); text('No trips this time', 100, cy0 + 110, 'rgba(255,255,255,.7)'); }
    top.forEach(function(t, i){ var y = cy0 + 82 + i * 72, bw = Math.max(90, (cw - 60) * t[1] / mx);
      rr(100, y, bw, 58, 18, i ? 'rgba(255,255,255,.14)' : LIME);
      font(26, 900); text(String(i + 1), 120, y + 39, i ? '#fff' : INK); fit(t[0], cw - 170, 28, 800); text(t[0], 152, y + 39, i ? '#fff' : INK);
      font(24, 800); text(String(t[1]), 100 + cw - 60 - 16, y + 39, i ? 'rgba(255,255,255,.8)' : (bw > cw - 120 ? INK : '#fff'), 'right'); });

    var mx0 = 90 + cw; rr(mx0, cy0, cw, ch, 36, 'rgba(255,255,255,.08)');
    var bars, lbl;
    if (yr){ bars = []; for (var m = 1; m <= 12; m++) bars.push(d.byMonth[d.p + '-' + (m < 10 ? '0' : '') + m] || 0); lbl = 'JFMAMJJASOND'.split(''); }
    else { bars = d.wk.slice(); lbl = 'MTWTFSS'.split(''); }
    var bmax = Math.max.apply(null, bars) || 1, bi = bars.indexOf(bmax);
    font(24, 900); text(yr ? 'MONTH BY MONTH' : 'DAY BY DAY', mx0 + 30, cy0 + 52, SKY);
    var bw2 = (cw - 60) / bars.length;
    bars.forEach(function(v, i){ var hgt = v ? Math.max(14, 170 * v / bmax) : 6, x = mx0 + 30 + i * bw2;
      rr(x + 3, cy0 + 270 - hgt, bw2 - 6, hgt, Math.min(10, (bw2 - 6) / 2), i === bi && v ? SKY : 'rgba(255,255,255,.25)');
      font(20, 800); text(lbl[i], x + bw2 / 2, cy0 + 306, i === bi && v ? SKY : 'rgba(255,255,255,.6)', 'center'); });
    if (bars.some(Boolean)){ font(24, 700, B); text(yr ? 'Busiest: ' + wrapName(d.best || '').split(' ')[0] : '', mx0 + 30, cy0 + 86, 'rgba(255,255,255,.75)'); }

    /* ---- the 12 towns, the ones you reached lit up ---- */
    var ty = cy0 + ch + 25, all = WRAP_TOWNS.map(function(t){ return t[0]; }).sort(), got = d.townList || [];
    rr(70, ty, W - 140, 270, 36, 'rgba(255,255,255,.08)');
    font(24, 900); text('THE 12 TOWNS OF CAMARINES NORTE', 100, ty + 52, SUN);
    font(24, 900); text(got.length + ' / 12', W - 100, ty + 52, '#fff', 'right');
    var pw = (W - 200 - 3 * 14) / 4;
    all.forEach(function(t, i){ var x = 100 + (i % 4) * (pw + 14), y = ty + 76 + Math.floor(i / 4) * 62, on = got.indexOf(t) >= 0;
      rr(x, y, pw, 52, 26, on ? SUN : 'rgba(255,255,255,.07)'); if (!on){ g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; path(x + 1, y + 1, pw - 2, 50, 25); g.stroke(); }
      fit(WRAP_TOWN_SHORT[t] || t, pw - 30, 24, on ? 900 : 700); text(WRAP_TOWN_SHORT[t] || t, x + pw / 2, y + 34, on ? INK : 'rgba(255,255,255,.55)', 'center'); });

    /* ---- sign-off ---- */
    var fy2 = ty + 270;
    font(60, 900); text('Salamat!', W / 2, fy2 + 56, '#fff', 'center');
    font(22, 700, B); text('Provincial Information Office · Camarines Norte', W / 2, fy2 + 90, 'rgba(255,255,255,.7)', 'center');
    return new Promise(function(r){ c.toBlob(r, 'image/png'); });
  });
}
function wrapShare(d, btn){
  btn.disabled = true; var old = btn.innerHTML; btn.innerHTML = 'Making your picture…';
  var name = 'pio-' + d.p + '-recap.png';
  wrapShareBlob(d).then(function(blob){
    var file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: 'My ' + wrapName(d.p) + ' at PIO' }).catch(function(){});
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000); toast('Picture saved to your downloads');
  }).catch(function(){ toast('Could not make the picture on this device.'); }).then(function(){ btn.disabled = false; btn.innerHTML = old; });
}
(function(){
  var WC = wrapCard;
  wrapCard = function(d){ return WC(d).replace('</button><h2 class="wrap-bye">', '</button>' + '<button type="button" class="wrap-share">' + ic('upload') + (navigator.canShare ? 'Share my recap' : 'Save as picture') + '</button><h2 class="wrap-bye">'); };
  // the share button sits on the last page; hand it the period's numbers
  var WO = wrapOpen;
  wrapOpen = function(p){
    WO(p); var o = document.querySelector('.wrap-o'); if (!o) return;
    var per = String(p || wrapYear() || wrapLastMonth());
    o.addEventListener('click', function(e){ var b = e.target.closest('.wrap-share, .wrap-share-pic'); if (!b) return; e.stopPropagation(); if (b.classList.contains('wrap-share-pic')) b = o.querySelector('.wrap-s:not(.is-out) .wrap-share') || b;
      var d = wrapData(S.me.username, per); d.persona = wrapPersona(d); wrapShare(d, b); }, true);
  };
})();

/* ---------- travel order tracker: where your TO is, like a delivery ---------- */
function toTrack(t){
  if (t.status === 'Cancelled') return '<div class="trk trk-x" role="img" aria-label="Cancelled">' + ic('x') + '<span>This travel order was cancelled.</span></div>';
  var td = today(), end = t.dateTo || t.dateFrom, prep = t.status === 'Prepared';
  var sd = function(d){ return d ? fDate(String(d).slice(0, 10), { month: 'short', day: 'numeric' }) : ''; };
  var steps = [['Filed', 'edit', true, sd(t.createdAt)], ['Prepared', 'check', prep, ''], ['Printed', 'print', prep && !!t.printedAt, sd(t.printedAt)], ['On the trip', 'route', t.dateFrom <= td, sd(t.dateFrom)], ['Done', 'tick', end < td, '']];
  if (isOffsetTO(t)) steps.splice(3, 1, ['Day off', 'plane', t.dateFrom <= td, sd(t.dateFrom)]);
  var at = 0; steps.forEach(function(s, k){ if (s[2]) at = k; });
  var next = ['Waiting to be prepared by the admin office.', t.toNo ? 'Prepared as ' + esc(t.toNo) + '. Next: printing and signing.' : 'Prepared. Next: printing and signing.', 'Printed and ready. Have a safe trip.', 'Happening now.', 'All done.'][at];
  return '<div class="trk" role="img" aria-label="Step ' + (at + 1) + ' of ' + steps.length + ': ' + steps[at][0] + '"><ol>' + steps.map(function(s, k){
    return '<li class="' + (k === at ? 'now' : k < at ? (s[2] ? 'done' : 'trk-skip') : '') + '"' + (k < at && !s[2] ? ' title="Not marked as ' + s[0].toLowerCase() + '"' : '') + '><i>' + ic(s[2] || k > at ? s[1] : 'minus') + '</i><span>' + s[0] + (s[3] ? '<small>' + s[3] + '</small>' : '') + '</span></li>'; }).join('') + '</ol><p>' + next + '</p></div>';
}
(function(){
  var TV = toView;
  toView = function(id){ TV(id); var t = toOf(id), sb = document.querySelector('#modal .sumbox'); if (t && sb) sb.insertAdjacentHTML('afterend', toTrack(t)); };
  // a slim bar under each of your travel orders on Home
  var TW = tosWidget;
  tosWidget = function(n, mine){
    var h = TW(n, mine); if (!mine) return h;
    return h.replace(/(<li class="row tap[^"]*" data-act="toView" data-id="([^"]+)"[^>]*>)([\s\S]*?)(<\/li>)/g, function(all, open, id, mid, close){
      var t = toOf(id); if (!t || t.status === 'Cancelled') return all;
      return open + mid + trkMini(t) + close;
    });
  };
})();

/* ---------- Ctrl+K (or ⌘K) opens search, like Linear and Slack ---------- */
document.addEventListener('keydown', function(ev){
  if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && (ev.key === 'k' || ev.key === 'K') && S.me){ ev.preventDefault(); if (!document.getElementById('sq')) searchModal(); else document.getElementById('sq').focus(); }
});

/* ---------- leave by: how far each town is from the Capitol in Daet, in minutes (about) ---------- */
var TOWN_MIN = [['daet', 10], ['mercedes', 20], ['talisay', 20], ['basud', 25], ['vinzons', 25], ['san vicente', 25], ['san lorenzo', 35], ['labo', 35], ['paracale', 60], ['jose panganiban', 60], ['panganiban', 60], ['capalonga', 100], ['santa elena', 100], ['sta. elena', 100]];
function townMinutes(place){ var p = String(place || '').toLowerCase(); for (var k = 0; k < TOWN_MIN.length; k++) if (p.indexOf(TOWN_MIN[k][0]) >= 0) return [TOWN_MIN[k][1], TOWN_MIN[k][0]]; return [30, '']; }
function leaveBy(){
  if (!S.me) return null; var u = S.me.username, td = today(), tm = addDays(td, 1), now = new Date(), hm = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
  var list = (S.events || []).filter(function(e){ return e.status !== 'Cancelled' && e.time && (e.date === td || e.date === tm) && evMine(e, u, e.date) && !(e.date === td && e.time <= hm); })
    .sort(function(a, b){ return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
  var e = list[0]; if (!e) return null;
  var tw = townMinutes(e.venue), p = e.time.split(':'), m = +p[0] * 60 + +p[1] - tw[0] - 15;   // there 15 minutes early
  if (m < 0) m = 0; var lv = ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2);
  return { e: e, at: lv, min: tw[0], town: tw[1], when: e.date === td ? 'Today' : 'Tomorrow' };
}
/* ---------- on this day: what you covered on this date in past years ---------- */
function onThisDay(){
  if (!S.me) return null; var u = S.me.username, td = today(), md = td.slice(5), y = +td.slice(0, 4), out = [];
  (S.events || []).forEach(function(e){ if (e.status === 'Cancelled' || (e.date || '').slice(5) !== md || +e.date.slice(0, 4) >= y) return; if (evMine(e, u, e.date)) out.push({ y: +e.date.slice(0, 4), t: e.title, v: e.venue, id: e.id, k: 'ev' }); });
  (S.travelOrders || []).forEach(function(t){ if (t.status === 'Cancelled' || isOffsetTO(t) || (t.dateFrom || '').slice(5) !== md || +t.dateFrom.slice(0, 4) >= y || (t.usernames || []).indexOf(u) < 0) return;
    if (!out.some(function(o){ return o.t === t.event; })) out.push({ y: +t.dateFrom.slice(0, 4), t: t.event, v: t.destination, id: t.id, k: 'to' }); });
  return out.sort(function(a, b){ return b.y - a.y; })[0] || null;
}
/* ---------- weekend and holiday work in the last 2 weeks with no offset logged ---------- */
function unloggedDays(){
  if (!S.me || isAdmin()) return []; var u = S.me.username, td = today(), from = addDays(td, -14), seen = {};
  var skip = JSON.parse(lGet('pio_nudge_skip_' + u) || '{}'), logged = {}; Object.keys(skip).forEach(function(d){ logged[d] = 1; }); S.entries.forEach(function(e){ if (e.username === u && e.type === 'EARN' && e.status !== 'Rejected' && !e._del) logged[e.date] = 1; });
  var off = function(d){ var w = pd(d).getDay(); return w === 0 || w === 6 || !!holidayOn(d); };
  var add = function(d, what){ if (d >= from && d < td && off(d) && !logged[d] && !seen[d]) seen[d] = what; };
  (S.events || []).forEach(function(e){ if (e.status === 'Cancelled') return; evDays(e).forEach(function(d){ if (evMine(e, u, d)) add(d, e.title); }); });
  (S.travelOrders || []).forEach(function(t){ if (t.status === 'Cancelled' || isOffsetTO(t) || (t.usernames || []).indexOf(u) < 0) return; for (var d = t.dateFrom; d <= (t.dateTo || t.dateFrom); d = addDays(d, 1)) add(d, t.event); });
  return Object.keys(seen).sort().map(function(d){ return [d, seen[d]]; });
}
(function(){
  var VD = viewDashboard;
  viewDashboard = function(){
    var r = VD(); if (!S.me) return r;
    var bits = [], lb = leaveBy(), ot = onThisDay(), dis = JSON.parse(lGet('pio_heads_off') || '{}'), td = today();
    if (lb){
      var nowM = new Date().getHours() * 60 + new Date().getMinutes(), lbP = lb.at.split(':'), left = +lbP[0] * 60 + +lbP[1] - nowM, late = lb.when === 'Today' && left <= 0;
      var head = late ? 'Leave now' : lb.when + ': leave by ' + evTime(lb.at) + (lb.when === 'Today' && left < 180 ? ' <em class="hd-in">in ' + (left >= 60 ? Math.floor(left / 60) + ' h ' : '') + (left % 60) + ' min</em>' : '');
      bits.push('<div class="hd hd-go' + (late ? ' is-late' : '') + '">' + ic('route') + '<div><b>' + head + '</b><span>' + esc(lb.e.title) + ' at ' + evTime(lb.e.time) + ' · ' + esc(lb.e.venue || '') +
        (lb.town ? '. ' + lb.town.replace(/\b\w/g, function(c){ return c.toUpperCase(); }) + ' is about ' + lb.min + ' min from the Capitol' : '. About ' + lb.min + ' min away') + (late ? '.' : ', and this gets you there 15 minutes early.') + '</span>' +
        '<p class="hd-acts">' + (lb.e.venue ? '<a class="btn btn-sm btn-primary" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(lb.e.venue + (/camarines/i.test(lb.e.venue) ? '' : ', Camarines Norte')) + '">' + ic('route') + 'Directions</a>' : '') +
        '<button type="button" class="btn btn-sm btn-ghost" data-act="evPick" data-id="' + esc(lb.e.id) + '">' + ic('cal') + 'Details</button></p></div></div>');
    }
    if (ot && dis.otd !== td) bits.push('<div class="hd hd-mem">' + ic('history') + '<div class="hd-tap" role="button" tabindex="0" data-act="' + (ot.k === 'ev' ? 'evPick' : 'toView') + '" data-id="' + esc(ot.id) + '"><b>' + (+td.slice(0, 4) - ot.y === 1 ? 'A year ago today' : (+td.slice(0, 4) - ot.y) + ' years ago today') + '</b><span>You were at ' + esc(ot.t) + (ot.v ? ' in ' + esc(String(ot.v).split(',')[0]) : '') + '.</span></div>' +
      '<button type="button" class="hd-x" data-act="hdOff" data-k="otd" aria-label="Hide this for today">' + ic('x') + '</button></div>');
    if (bits.length) r.body = r.body.replace('<div class="grid dash">', '<div class="heads">' + bits.join('') + '</div><div class="grid dash">');
    return r;
  };
  // the offset card: remind about weekend or holiday work not logged yet
  var WW = walletWidget;
  walletWidget = function(n){
    var h = WW(n), un = unloggedDays(); if (!un.length) return h;
    var note = '<div class="wl-nudge">' + ic('bell') + '<div><b>' + un.length + (un.length === 1 ? ' day' : ' days') + ' of weekend or holiday work with no offset logged</b><span class="sr-only">' +
      '</span><ul class="wl-nd">' + un.slice(0, 3).map(function(x){ return '<li><span>' + fDate(x[0], { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + esc(x[1]) + '</span><button type="button" class="linkish" data-act="nudgeSkip" data-date="' + x[0] + '" aria-label="Not for offset: ' + fDate(x[0], { month: 'long', day: 'numeric' }) + '">Not for offset</button></li>'; }).join('') + '</ul>' +
      '<button type="button" class="btn btn-sm btn-primary" data-act="logOn" data-date="' + un[0][0] + '">' + ic('plus') + 'Log ' + fDate(un[0][0], { month: 'short', day: 'numeric' }) + '</button></div></div>';
    var at = h.search(/<ul class="list wl-list">|<p class="hint wl-empty">/);
    return at < 0 ? h : h.slice(0, at) + note + h.slice(at);
  };
})();
document.addEventListener('click', function(ev){ var b = ev.target.closest('[data-act="hdOff"]'); if (!b) return; var dis = JSON.parse(lGet('pio_heads_off') || '{}'); dis[b.dataset.k] = today(); lSet('pio_heads_off', JSON.stringify(dis)); var c = b.closest('.hd'); if (c) c.remove(); });

/* ---------- filters that stay: travel order and calendar choices are remembered per person ---------- */
var KEEP_F = ['toFilter', 'toPer', 'toType', 'toMine', 'toSort', 'calScope', 'calMine'];
(function(){
  var R = render;
  render = function(){
    if (S.me && S._fFor !== S.me.username){ S._fFor = S.me.username; try { var o = JSON.parse(lGet('pio_f_' + S.me.username) || '{}'); KEEP_F.forEach(function(k){ if (k in o && S[k] === undefined) S[k] = o[k]; }); } catch(e){} }
    var out = R.apply(this, arguments);
    if (S.me){ var o2 = {}; KEEP_F.forEach(function(k){ if (S[k] !== undefined && S[k] !== null) o2[k] = S[k]; }); lSet('pio_f_' + S.me.username, JSON.stringify(o2)); }
    return out;
  };
})();
/* hide a day from the offset reminder (work that does not count, or logged some other way) */
document.addEventListener('click', function(ev){
  var b = ev.target.closest('[data-act="nudgeSkip"]'); if (!b || !S.me) return;
  var k = 'pio_nudge_skip_' + S.me.username, o = JSON.parse(lGet(k) || '{}'); o[b.dataset.date] = 1;
  Object.keys(o).forEach(function(d){ if (d < addDays(today(), -30)) delete o[d]; }); lSet(k, JSON.stringify(o)); render(); toast('Hidden from the reminder');
});
document.addEventListener('keydown', function(ev){ if (ev.key === 'Enter' && ev.target.classList && ev.target.classList.contains('hd-tap')){ ev.preventDefault(); ev.target.click(); } });

/* the 5-dot bar with words, for lists */
function trkStep(t){ var td = today(); return (t.dateTo || t.dateFrom) < td ? 4 : t.dateFrom <= td ? 3 : t.printedAt && t.status === 'Prepared' ? 2 : t.status === 'Prepared' ? 1 : 0; }
var TRK_WORDS = ['To prepare', 'Prepared', 'Printed', 'On the trip', 'Done'];
function trkMini(t, words){
  var k = trkStep(t), w = isOffsetTO(t) && k === 3 ? 'Day off' : TRK_WORDS[k];
  return '<span class="trk-mini' + (words ? ' has-w' : '') + '" role="img" aria-label="Step ' + (k + 1) + ' of 5: ' + w + '" title="' + w + '">' + [0, 1, 2, 3, 4].map(function(i){ return '<i' + (i <= k ? ' class="on"' : '') + '></i>'; }).join('') + (words ? '<em>' + w + '</em>' : '') + '</span>';
}
(function(){
  var TR = toRow;
  toRow = function(t){ var h = TR(t); if (t.status === 'Cancelled') return h; return h.replace(/<span class="to-sum"><span class="pill [^"]*">[^<]*<\/span>/, '<span class="to-sum">' + trkMini(t, true)); };
})();

/* ---------- every recap, any time: past years, this year so far, and past months ---------- */
function wrapPeriods(u){
  var first = '9999';
  S.entries.forEach(function(e){ if (e.username === u && e.date < first) first = e.date; });
  (S.travelOrders || []).forEach(function(t){ if ((t.usernames || []).indexOf(u) >= 0 && t.dateFrom && t.dateFrom < first) first = t.dateFrom; });
  (S.events || []).forEach(function(e){ if (e.date && e.date < first && evDays(e).some(function(d){ return evMine(e, u, d); })) first = e.date; });
  if (first === '9999') return { years: [], months: [] };
  var td = today(), cy = +td.slice(0, 4), fy = Math.max(+first.slice(0, 4), cy - 5), years = [], months = [];
  for (var y = cy; y >= fy; y--) years.push(String(y));
  var p = wrapLastMonth(), stop = first.slice(0, 7), n = 0;
  while (p >= stop && n < 24){ months.push(p); var yy = +p.slice(0, 4), mm = +p.slice(5, 7) - 1; if (!mm){ yy--; mm = 12; } p = yy + '-' + (mm < 10 ? '0' : '') + mm; n++; }
  return { years: years, months: months };
}
function wrapListModal(){
  var u = S.me.username, per = wrapPeriods(u), cy = today().slice(0, 4);
  var row = function(p){
    var d = wrapData(u, p); if (!wrapHas(d)) return '';
    var yr = p.length === 4, cur = yr && p === cy && !wrapYear();
    var t = yr ? (cur ? p + ' so far' : 'Your ' + p + ' at PIO') : wrapName(p) + ' ' + p.slice(0, 4);
    var m = [d.trips ? d.trips + (d.trips === 1 ? ' trip' : ' trips') : '', d.events ? d.events + (d.events === 1 ? ' event' : ' events') : '', d.earned ? frac(d.earned) + ' offset earned' : ''].filter(Boolean).join(' · ') || 'Days off and offsets';
    var seen = lGet('pio_wrap_seen_' + p);
    return '<li class="row tap wr-li" data-act="wrapOpen" data-p="' + p + '" role="button" tabindex="0"><span class="wr-ic' + (yr ? ' is-y' : '') + '">' + (yr ? '<img src="pio-logo.webp" alt="">' : '<b>' + wrapName(p).slice(0, 3) + '</b>') + '</span>' +
      '<div class="body"><div class="t">' + esc(t) + (!seen ? ' <span class="wr-new">New</span>' : '') + '</div><div class="m">' + m + '</div></div>' + ic('right') + '</li>';
  };
  var ys = per.years.map(row).join(''), ms = per.months.map(row).join('');
  modal('Your recaps', (ys || ms) ?
    (ys ? '<div class="label">Years</div><ul class="list boxed wr-list">' + ys + '</ul>' : '') +
    (ms ? '<div class="label" style="margin-top:14px">Months</div><ul class="list boxed wr-list">' + ms + '</ul>' : '') +
    '<p class="hint" style="margin:12px 0 0">Each one has your trips, places, partner, persona and a picture you can share.</p>'
    : '<p class="hint" style="margin:0">Your recaps show up here after your first trip, event or offset.</p>',
    '<button type="button" class="btn btn-primary" data-act="close">Close</button>');
}
document.addEventListener('click', function(ev){
  if (ev.target.closest('[data-act="wrapList"]')){ wrapListModal(); return; }
  // opening one from the list: close the list first
  var t = ev.target.closest('.wr-li[data-act="wrapOpen"]'); if (t) closeModal();
}, true);
document.addEventListener('keydown', function(ev){ if (ev.key === 'Enter' && ev.target.classList && ev.target.classList.contains('wr-li')){ ev.preventDefault(); ev.target.click(); } });
(function(){
  // Home: one "All your recaps" button beside the year and month ones
  var VD = viewDashboard;
  viewDashboard = function(){
    var r = VD(); if (!S.me || r.body.indexOf('<div class="dash-foot">') < 0) return r;
    r.body = r.body.replace('<div class="dash-foot">', '<div class="dash-foot"><button class="btn btn-sm btn-ghost" data-act="wrapList">' + ic('history') + 'All your recaps</button>');
    return r;
  };
  // search: "recap", "review", "wrapped", "year" find it
  var SR = searchRun;
  searchRun = function(q){
    SR(q); var box = document.getElementById('sres'), w = sNorm(q).trim(); if (!box || !w) return;
    if (!/^(rec|rev|wrap|year|month|persona|look ?back)/.test(w) && !/recap|review|wrapped/.test(w)) return;
    var li = '<div class="label" style="margin-top:12px">Recaps</div><ul class="list sres"><li class="row tap" data-act="wrapList" role="button" tabindex="0"><span class="mark act">' + ic('star') + '</span><div class="body"><div class="t">Your recaps</div><div class="m">Every year and month at PIO</div></div></li></ul>';
    var nf = box.querySelector('p.hint'); if (nf) box.innerHTML = li; else box.insertAdjacentHTML('afterbegin', li);
  };
})();
