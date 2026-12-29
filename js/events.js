/* PIO Overwatch · events.js · loaded in order by index.html (core, views, events, documents, data, app). */
/* ---------- events ---------- */
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-go],[data-act],[data-day],[data-d],[data-rec],[data-entry],[data-person],[data-reason],[data-calday],[data-div]');
  if (!t) return;
  if (t.dataset.go){ closeModal(); var toV = t.dataset.go, goV = function(){ S.view = toV; S.selDay = null; render(); window.scrollTo(0,0); };
    // a smooth hand-over between pages where the browser can do it; otherwise the short fade-in
    if (document.startViewTransition && !lessMotion() && toV !== S.view){ document.documentElement.classList.add('vt-page'); var vt = document.startViewTransition(goV);
      setTimeout(function(){ document.documentElement.classList.remove('vt-page'); }, 1500); vt.finished.finally(function(){ document.documentElement.classList.remove('vt-page'); var m = document.querySelector('main'); if (m) try { m.focus({ preventScroll: true }); } catch(e){} }); }
    else { goV(); pgIn(); }
    return; }
  if (t.dataset.rec){ var kv = t.dataset.rec.split(':'), o = {}; o[kv[0]] = kv[1]; goRecords(o); return; }
  if (t.dataset.calday){ var cd = pd(t.dataset.calday); S.cal = { y: cd.getFullYear(), m: cd.getMonth() }; S.selDay = t.dataset.calday; S.view = 'calendar'; render(); window.scrollTo(0,0); return; }
  if (t.dataset.div && !t.dataset.act){ S.dashDiv = t.dataset.div; render(); return; }
  if (t.dataset.day){ S.selDay = S.selDay === t.dataset.day ? null : t.dataset.day; render(); var dp = document.getElementById('daypanel'); if (dp && S.selDay) dp.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
  if (t.dataset.reason){ var rn = document.getElementById('rn'); if (rn) rn.value = t.dataset.reason; return; }
  if (t.dataset.d && !t.dataset.act){ var md = document.getElementById('md'); if (md) md.value = t.dataset.d; return; }
  if (t.dataset.entry && !t.dataset.act) return entryModal(t.dataset.entry);
  if (t.dataset.person && !t.dataset.act) return personModal(t.dataset.person);
  var a = t.dataset.act;
  if (a === 'closeScrim'){ if (ev.target === t) closeModal(); return; }
  if (a === 'close') return closeModal();
  if (a === 'showPin'){ var pi = document.getElementById('lp'), on = pi.type === 'password'; pi.type = on ? 'text' : 'password'; t.setAttribute('aria-pressed', String(on)); t.setAttribute('aria-label', on ? 'Hide PIN' : 'Show PIN'); return; }
  if (a === 'refresh'){ busy(t, refresh(true).then(function(){ toast('Up to date'); })); return; }
  if (a === 'logout'){ if (typeof pushOff === 'function' && typeof pushOnHere === 'function' && pushOnHere()) pushOff().catch(function(){}); if (typeof pushReset === 'function') pushReset(); if (typeof Q !== 'undefined'){ Q.loaded = false; Q.offline = false; Q.wait = 0; clearTimeout(Q.timer); }
    var bye = call('logout').catch(function(){}); clearSession(); S.token = null; S.me = null; S.view = 'dashboard'; S.authManual = false; S.authUser = null; S.authDiv = null;
    if ((S.profiles || []).length) render(); else document.getElementById('app').innerHTML = '<div class="loading"><img src="pio-logo.webp" alt="Signing out"></div>';
    bye.then(function(){ return loadSignIn(); }).catch(function(){ if (!S.me) render(); }); return; }
  if (a === 'drawer'){ var on3 = !document.body.classList.contains('drawer-open'); document.body.classList.toggle('drawer-open', on3); document.querySelectorAll('[data-act=drawer]').forEach(function(b){ b.setAttribute('aria-expanded', String(on3)); }); var sh = document.querySelector('.main'); if (sh) sh.inert = on3; if (on3){ var f3 = document.querySelector('.side .nav button'); if (f3) f3.focus(); } return; }
  if (a === 'drawerClose'){ document.body.classList.remove('drawer-open'); document.querySelectorAll('[data-act=drawer]').forEach(function(b){ b.setAttribute('aria-expanded', 'false'); }); var sh2 = document.querySelector('.main'); if (sh2) sh2.inert = false; var db2 = document.querySelector('.topbar [data-act=drawer]'); if (db2) db2.focus(); return; }
  if (a === 'moreNav'){ var rest = isAdmin() ? navItems().slice(4) : navItems().slice(0).filter(function(n, i, all){ var tabs = all.filter(navMain).slice(0, 4); return tabs.indexOf(n) < 0; }); return modal('More', '<div class="wlist">' + rest.map(function(n){ return '<button type="button" class="btn btn-ghost btn-lg" style="justify-content:flex-start" data-go="' + n[0] + '">' + ic(n[1]) + n[2] + '</button>'; }).join('') + '</div>'); }
  if (a === 'calPrev' || a === 'calNext'){ var n = new Date(S.cal.y, S.cal.m + (a === 'calNext' ? 1 : -1), 1); S.cal = { y: n.getFullYear(), m: n.getMonth() }; S.selDay = null; render(); return; }
  if (a === 'calToday'){ S.cal = null; S.selDay = today(); render(); return; }
  if (a === 'monPrev' || a === 'monNext'){ S.mon = shiftMonth(S.mon || curMonth(), a === 'monNext' ? 1 : -1); if (S.mon > curMonth()) S.mon = curMonth(); render(); return; }
  if (a === 'recTab'){ S.recTab = t.dataset.t; render(); return; }
  if (a === 'openActivity'){ S.recTab = 'activity'; S.view = 'records'; render(); window.scrollTo(0,0); return; }
  if (a === 'clearFilters'){ goRecords({}); return; }
  if (a === 'logOn'){ S.prefill = {}; S.view = 'log'; render(); var fd = document.getElementById('fd'); if (fd){ fd.value = t.dataset.date; checkEarnForm(document, true); } window.scrollTo(0,0); return; }
  if (a === 'focusAdd') return addStaffModal();
  if (a === 'print'){ window.print(); return; }
  if (a === 'exportMonth'){
    var mm = S.mon || curMonth();
    if (isAdmin()) download('offsets-' + mm + (S.dashDiv !== 'all' ? '-' + S.dashDiv : '') + '.csv', csv([['Employee','Username','Division','Carried over','Forfeited','Earned','Used','Balance on ' + nextMonthStart(mm),'Pending']].concat(monthRows(mm).map(function(r){ var d = divOf(r.u.division); return [r.u.name, r.u.username, d ? d.name : '', r.s.open, r.s.forfeit, r.s.earned, r.s.used, r.s.close, r.s.pending]; }))), 'text/csv');
    else download('my-offsets-' + mm + '.csv', entriesCsv(S.entries.filter(function(e){ return e.date.slice(0,7) === mm; })), 'text/csv');
    return toast('Report downloaded');
  }
  if (a === 'exportRecords'){ var rk = S.rf.kind || 'all'; download((rk === 'offsets' ? 'offset-records-' : 'records-') + today() + '.csv', rk === 'offsets' ? entriesCsv(filteredRecords()) : recCsv(recItems()), 'text/csv'); return toast('Records downloaded'); }
  if (a === 'recAcc'){ var w = typeof accWeekStart === 'function' ? accWeekStart(t.dataset.d) : t.dataset.d; S.acc = { mode: 'week', u: isAdmin() ? t.dataset.u : S.me.username, w: w, m: w.slice(0, 7) }; S.view = 'accomp'; render(); window.scrollTo(0, 0); return; }
  if (a === 'exportActivity'){ download('activity-log-' + today() + '.csv', csv([['When','By','Action','About','Details']].concat(S.activity.map(function(x){ return [x.at, userName(x.actor), x.action, userOf(x.target) ? userName(x.target) : x.target, x.details]; }))), 'text/csv'); return toast('Activity log downloaded'); }
  if (a === 'exportAllCsv'){ busy(t, call('exportAll').then(function(d){ download('all-offset-entries-' + today() + '.csv', entriesCsv(d.entries), 'text/csv'); toast('All entries downloaded'); })); return; }
  if (a === 'exportJson'){ busy(t, call('exportAll').then(function(d){ download('pio-offsets-backup-' + today() + '.json', JSON.stringify(d, null, 2), 'application/json'); toast('Backup downloaded'); })); return; }
  if (a === 'backupDrive'){ busy(t, call('backupToDrive').then(function(r){ modal('Backup saved', '<p style="margin:0">A copy named <b>' + esc(r.name) + '</b> was saved to the admin’s Google Drive.</p><a class="btn btn-ghost" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + ic('drive') + 'Open in Google Drive</a>', '<button type="button" class="btn btn-primary" data-act="close">Done</button>'); render(); })); return; }
  if (a === 'customize'){ document.body.classList.remove('drawer-open'); return customizeModal(); }
  if (a === 'wUp' || a === 'wDown'){ var i = +t.dataset.i, j = a === 'wUp' ? i - 1 : i + 1, tmp = M.order[i]; M.order[i] = M.order[j]; M.order[j] = tmp; M.draw(); return; }
  if (a === 'wFold'){ var fl = wFolded(), fw = t.dataset.w, fi = fl.indexOf(fw), opening = fi >= 0; if (fi < 0) fl.push(fw); else fl.splice(fi, 1); lSet('pio_fold_' + wRole(), JSON.stringify(fl));
    var sec0 = document.querySelector('[data-w="' + fw + '"]'), fh0 = sec0 ? sec0.getBoundingClientRect().height : 0;
    render(); var fb = document.getElementById('wf-' + fw); if (fb) fb.focus({ preventScroll: true });
    // the section grows or shrinks to its new size, and its content fades in when it opens
    var sec1 = document.querySelector('[data-w="' + fw + '"]');
    if (sec1 && fh0 && !lessMotion() && sec1.animate){ var fh1 = sec1.getBoundingClientRect().height; sec1.style.overflow = 'hidden';
      var fa = sec1.animate([{ height: fh0 + 'px' }, { height: fh1 + 'px' }], { duration: opening ? MOTION.inMs : MOTION.outMs, easing: opening ? MOTION.easeOut : MOTION.easeIn });
      fa.oncancel = function(){ sec1.style.overflow = ''; }; settle(fa, opening ? MOTION.inMs : MOTION.outMs, function(){ sec1.style.overflow = ''; });
      if (opening) staggerIn(Array.prototype.filter.call(sec1.children, function(c){ return !c.classList.contains('panel-h'); })); }
    return; }
  if (a === 'wReset'){ lSet('pio_w_' + M.role, null); lSet('pio_fold_' + M.role, null); closeModal(); render(); toast('Dashboard reset'); return; }
  if (a === 'wSave'){ M.hidden = []; document.querySelectorAll('#wl input[data-w]').forEach(function(x){ if (!x.checked) M.hidden.push(x.dataset.w); }); lSet('pio_w_' + M.role, JSON.stringify({ order: M.order, hidden: M.hidden })); closeModal(); render(); toast('Layout saved'); return; }
  if (a === 'useModal') return useModal(t.dataset.u, t.dataset.date);
  if (a === 'requestModal') return requestModal(t.dataset.date);
  if (a === 'rejectModal') return rejectModal(t.dataset.id);
  if (a === 'editEntry') return editModal(t.dataset.id);
  if (a === 'moveUse') return moveModal(t.dataset.id);
  if (a === 'personRecords'){ closeModal(); goRecords({ user: t.dataset.u }); return; }
  if (a === 'personAdd'){ closeModal(); S.prefill = { username: t.dataset.u }; S.view = 'log'; render(); window.scrollTo(0,0); return; }
  if (a === 'divModal') return divModal(t.dataset.id);
  if (a === 'divColor'){ M.color = t.dataset.c; document.getElementById('dcol').value = M.color; divPreview(); return; }
  if (a === 'divIcon'){ M.icon = t.dataset.n; divPreview(); return; }
  if (a === 'divNoLogo'){ M.logo = ''; divPreview(); return; }
  if (a === 'divDelete'){ if (!sure(t, 'Tap again to delete')) return; busy(t, act('deleteDivision', { id: M.id }, 'Division deleted').then(closeModal), 'merr'); return; }
  if (a === 'delHoliday'){ busy(t, act('deleteHoliday', { date: t.dataset.date }, 'Holiday deleted')); return; }
  if (a === 'changePin') return modal('Change your PIN', '<div class="field"><label for="op">Current PIN</label><input class="input pin" id="op" name="oldPin" type="password" inputmode="numeric" maxlength="6" required></div><div class="field"><label for="np">New PIN</label><input class="input pin" id="np" name="newPin" type="password" inputmode="numeric" maxlength="4" required><span class="hint">4 digits. Other devices will be signed out.</span></div>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Save PIN</button>', 'changePin');
  if (a === 'pinModal') return modal('Reset PIN for ' + esc(userName(t.dataset.u)), '<input type="hidden" name="username" value="' + esc(t.dataset.u) + '"><div class="field"><label for="rp">New PIN</label><input class="input pin" id="rp" name="pin" inputmode="numeric" maxlength="4" required><span class="hint">They will be signed out on all devices. Tell them the new PIN in person.</span></div>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Reset PIN</button>', 'resetPin');
  if (a === 'del'){ if (!sure(t, t.dataset.ask || 'Tap again to remove')) return; busy(t, act('deleteEntry', { id: t.dataset.id }, t.dataset.msg || 'Entry removed').then(closeModal), 'merr'); return; }
  if (a === 'startEntryTO'){ busy(t, act('startEntryTO', { id: t.dataset.id }, 'Travel order started. Prepare it in Travel orders.').then(closeModal), 'merr'); return; }
  if (a === 'review'){ var d = t.dataset.d, ovr = t.dataset.override === '1';
    if (ovr && t.dataset.sure !== '1'){ t.dataset.sure = '1'; t.innerHTML = ic('check') + 'Tap again to approve'; return; }   // a second tap confirms the override
    var rvE = S.entries.filter(function(x){ return x.id === t.dataset.id; })[0];
    busy(t, act('review', { id: t.dataset.id, decision: d, override: ovr ? '1' : '' }, d === 'Confirmed' ? (ovr ? 'Approved (override)' : 'Approved') : 'Rejected').then(function(){ closeModal(); if (rvE && rvE.type === 'USE' && d === 'Confirmed') offsetPromptFor(rvE.username, rvE.date); }), document.querySelector('#modal .scrim') ? 'merr' : null); return; }
  if (a === 'confirmAll'){ if (t.dataset.sure !== '1'){ t.dataset.sure = '1'; t.innerHTML = ic('check') + 'Tap again to approve all'; return; }
    var cands = pending(t.dataset.k).filter(canReview), runBal = {}, okIds = [], skipN = 0;
    cands.forEach(function(e){
      if (e.type !== 'USE'){ okIds.push(e.id); return; }
      var u = userOf(e.username);
      if (isCOS(u)){ okIds.push(e.id); return; }
      if (runBal[e.username] == null) runBal[e.username] = stats(e.username).avail;
      if (runBal[e.username] < (e.days || 1) - 1e-9){ skipN++; return; }
      runBal[e.username] -= (e.days || 1); okIds.push(e.id);
    });
    if (!okIds.length) return toast('All pending day-off requests are short on offset and need individual approval.');
    busy(t, act('reviewMany', { ids: okIds, decision: 'Confirmed' }, function(n){ return n + ' approved' + (skipN ? ' (' + skipN + ' short-balance skipped)' : ''); })); return; }
  if (a === 'toggleActive'){ var on2 = t.dataset.a === '1', tu = t.dataset.u; busy(t, act('setActive', { username: tu, active: on2 }, on2 ? 'Account activated' : 'Account deactivated').then(function(){ personModal(tu); }), 'merr'); return; }
  if (a === 'setRole'){ var tu2 = t.dataset.u, r = t.dataset.r; busy(t, act('setRole', { username: tu2, role: r }, firstName(tu2) + ' is now ' + (r === 'admin' ? 'an admin' : r === 'scheduler' ? 'a division leader' : 'an employee')).then(function(){ personModal(tu2); }), 'merr'); return; }
  if (a === 'removeUser'){ if (!sure(t, 'Tap again to remove ' + esc(firstName(t.dataset.u)))) return; var nm2 = userName(t.dataset.u); busy(t, act('removeUser', { username: t.dataset.u }, nm2 + ' was removed').then(closeModal), 'merr'); return; }
});
document.addEventListener('keydown', function(ev){
  if (ev.key === 'Escape' && document.querySelector('#modal .scrim')) closeModal();
  if (ev.key === 'Escape' && document.body.classList.contains('drawer-open')){ document.body.classList.remove('drawer-open'); document.querySelectorAll('[data-act=drawer]').forEach(function(b){ b.setAttribute('aria-expanded', 'false'); }); var sh3 = document.querySelector('.main'); if (sh3) sh3.inert = false; var dbtn = document.querySelector('.topbar [data-act=drawer]'); if (dbtn) dbtn.focus(); }
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('.tap[tabindex]')){ ev.preventDefault(); ev.target.click(); }
  if (ev.key === 'Tab' && document.querySelector('#modal .scrim')){
    var f = Array.prototype.filter.call(document.querySelectorAll('#modal button, #modal a[href], #modal input:not([type=hidden]):not(.sr), #modal select, #modal textarea, #modal summary, #modal label[for=dlogo], #modal [tabindex]:not([tabindex="-1"])'), function(x){ return !x.disabled && x.offsetParent !== null; });
    if (f.length){ var first = f[0], last = f[f.length - 1], idx = f.indexOf(document.activeElement);
      if (idx < 0){ ev.preventDefault(); (ev.shiftKey ? last : first).focus(); }
      else if (ev.shiftKey && document.activeElement === first){ ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last){ ev.preventDefault(); first.focus(); } }
  }
});
/* Required or badly filled fields: instead of the browser's own bubble, show a message in the app's
   style under the field, mark it for screen readers, and move to the first one that needs fixing.
   Nothing is sent while a field is invalid; the browser still blocks the form. */
var fieldErrFirst = null;
function fieldName(el){
  var l = el.labels && el.labels[0], g = el.closest('fieldset'), lg = g && g.querySelector('legend');
  var t = (el.type === 'radio' && lg ? lg.textContent : l ? l.textContent : el.getAttribute('aria-label') || '') || '';
  return t.replace(/\*/g, '').replace(/\(.*?\)/g, '').trim();
}
function fieldErrMsg(el){
  var v = el.validity, n = fieldName(el);
  if (v.valueMissing) return el.type === 'radio' ? 'Pick one.' : el.type === 'checkbox' ? 'Tick this to continue.' : el.tagName === 'SELECT' ? 'Choose an option.' : (n ? n + ' is required.' : 'This is required.');
  if (v.rangeUnderflow) return 'Must be at least ' + el.min + '.';
  if (v.rangeOverflow) return 'Must be at most ' + el.max + '.';
  if (v.tooShort) return 'Use at least ' + el.minLength + ' characters.';
  return el.validationMessage || 'Check this field.';
}
function fieldErrBox(el){ return (el.type === 'radio' || el.type === 'checkbox') && el.closest('fieldset, [role=radiogroup], .field') || el.closest('.field') || el.parentElement; }
function clearFieldErr(el){
  var box = fieldErrBox(el), p = box && box.querySelector(':scope > .ferr'); if (p) p.remove();
  (box || document).querySelectorAll('[aria-invalid="true"]').forEach(function(x){ if (x.name === el.name || x === el){ x.removeAttribute('aria-invalid'); var d = (x.getAttribute('aria-describedby') || '').split(' ').filter(function(s){ return s && s.indexOf('ferr-') !== 0; }).join(' '); if (d) x.setAttribute('aria-describedby', d); else x.removeAttribute('aria-describedby'); } });
}
document.addEventListener('invalid', function(ev){
  var el = ev.target; if (!el.form) return;
  ev.preventDefault();
  var box = fieldErrBox(el), id = 'ferr-' + (el.id || el.name || Math.random().toString(36).slice(2));
  var p = box.querySelector(':scope > .ferr');
  if (!p){ p = document.createElement('p'); p.className = 'ferr'; p.id = id; box.appendChild(p); }
  p.textContent = fieldErrMsg(el);
  el.setAttribute('aria-invalid', 'true');
  if ((el.getAttribute('aria-describedby') || '').indexOf(p.id) < 0) el.setAttribute('aria-describedby', ((el.getAttribute('aria-describedby') || '') + ' ' + p.id).trim());
  if (!fieldErrFirst){ fieldErrFirst = el; setTimeout(function(){ var f = fieldErrFirst; fieldErrFirst = null; if (f && document.body.contains(f)){ var pn = f.closest && f.closest('.to-pane[hidden]'); if (pn && pn.dataset.step){ var fm = f.form && f.form.dataset.form; if (fm === 'saveEvent' && typeof evStepGo === 'function') evStepGo(+pn.dataset.step, true); else if (fm === 'saveTO' && typeof toStepGo === 'function') toStepGo(+pn.dataset.step, true); } f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, 0); }
}, true);
function fieldFixed(ev){ var el = ev.target; if (el.getAttribute && el.getAttribute('aria-invalid') === 'true' && el.checkValidity()) clearFieldErr(el); }
document.addEventListener('input', fieldFixed, true);
document.addEventListener('change', fieldFixed, true);
/* Records search: filters as you type (after a short pause, so typing stays smooth). */
document.addEventListener('input', function(ev){
  if (ev.target.id !== 'rfQ') return;
  var v = ev.target.value; clearTimeout(rfQTimer);
  rfQTimer = setTimeout(function(){ S.rf.q = v; S.recLimit = 0; render(); }, 180);
});
var rfQTimer = null;
document.addEventListener('change', function(ev){
  var el = ev.target, id = el.id;
  if (id === 'mu'){ var mo = document.getElementById('muOpts'); if (mo) mo.innerHTML = useOpts(el.value); }
  if (id === 'calUser'){ S.calUser = el.value; render(); }
  if (id === 'dashDiv'){ S.dashDiv = el.value; render(); }
  if (id === 'holYear'){ S.holYear = el.value; render(); }
  if (id === 'rfUser' || id === 'rfType' || id === 'rfStatus' || id === 'rfDiv' || id === 'rfKind'){ S.rf[{ rfUser:'user', rfType:'type', rfStatus:'status', rfDiv:'div', rfKind:'kind' }[id]] = el.value; if (id === 'rfKind' && el.value !== 'offsets'){ S.rf.type = 'all'; S.rf.status = 'all'; } S.recLimit = 0; render(); }
  if (el.name === 'category' || id === 'fd' || id === 'ft' || id === 'fu' || id === 'fto'){ checkEarnForm(el.closest('form') || document, id === 'fd'); }
  if (id === 'dcol'){ M.color = el.value.toUpperCase(); divPreview(); }
  if (id === 'dlogo' && el.files[0]){ readLogo(el.files[0]).then(function(u){ M.logo = u; divPreview(); }).catch(function(e){ document.getElementById('merr').textContent = e.message; }); }
  if (el.dataset.setdiv){ el.disabled = true; act('setDivision', { username: el.dataset.setdiv, division: el.value }, 'Division updated').then(function(){ if (document.getElementById('pdiv')) personModal(el.dataset.setdiv); }).catch(function(e){ toast(e.message); el.disabled = false; }); }
});
document.addEventListener('input', function(ev){ if (ev.target.id === 'ft') checkEarnForm(ev.target.closest('form') || document); });
document.addEventListener('click', function(ev){ if (ev.target.closest('[data-setdiv],[data-setemp],#calUser,#dashDiv')) ev.stopPropagation(); }, true);

function busy(btn, p, errId){
  btn.disabled = true; btn.classList.add('is-busy');
  // Big buttons say what is happening, so nobody taps twice.
  var label = btn.innerHTML, big = btn.type === 'submit' || btn.classList.contains('btn-primary');
  if (big) btn.innerHTML = '<span class="spin" aria-hidden="true"></span>Saving…';
  p = p.then(function(r){ if (big && document.body.contains(btn)) btn.innerHTML = label; return r; }, function(e){ if (big && document.body.contains(btn)) btn.innerHTML = label; throw e; });
  return p.catch(function(e){ var el = errId && document.getElementById(errId); if (el) el.textContent = e.message; else toast(e.message); })
    .then(function(){ if (document.body.contains(btn)){ btn.disabled = false; btn.classList.remove('is-busy'); } });
}
document.addEventListener('submit', function(ev){
  var f = ev.target.closest('form[data-form]'); if (!f) return;
  ev.preventDefault();
  var d = {}; new FormData(f).forEach(function(v, k){ if (typeof v === 'string') d[k] = v; });
  var kind = f.dataset.form, btn = (ev.submitter && ev.submitter.type === 'submit' ? ev.submitter : null) || f.querySelector('[type=submit]'), again = !!(ev.submitter && ev.submitter.dataset.again), inModal = !!f.closest('#modal'), errId = kind === 'holiday' ? 'herr' : (inModal ? 'merr' : 'err');
  var err = document.getElementById(errId); if (err) err.textContent = '';
  var p;
  if (kind === 'login' || kind === 'setup'){
    if (kind === 'setup' && d.pin !== d.pin2){ err.textContent = 'The two PINs do not match.'; return; }
    var remember = !!d.remember; d.remember = remember;
    if (d.division) lSet('pio_div', d.division);
    p = call(kind, d).then(function(r){ S.needsSetup = false; S.token = r.token; saveSession(r.token, remember); S.view = 'dashboard'; S.welcome = true; if (!S.me) return refresh().then(function(){ window.scrollTo(0,0); }); if (remember) lSet('pio_cache', JSON.stringify({ me:S.me, users:S.users, entries:S.entries, divisions:S.divisions, holidays:S.holidays, settings:S.settings, activity:S.activity })); render(); window.scrollTo(0,0); });
  }
  else if (kind === 'earn'){ d.noTravelOrder = !!d.noTravelOrder; d.notInPayroll = !!d.notInPayroll; var selfLog = !isAdmin() || !d.username || d.username === S.me.username;
    p = act('logEarn', d, isAdmin() && !(selfLog && otherAdmins()) ? 'Offset saved and confirmed' : 'Sent for confirmation').then(function(){ S.view = 'dashboard'; render(); window.scrollTo(0,0); }); }
  else if (kind === 'editEntry'){ d.id = M.id; d.noTravelOrder = d.noTravelOrder !== undefined || !f.querySelector('input[name=noTravelOrder]'); d.notInPayroll = d.notInPayroll !== undefined; p = act('editEntry', d, 'Changes saved').then(closeModal); }
  else if (kind === 'requestUse') p = act('requestUse', d, isAdmin() && !otherAdmins() ? 'Day off recorded' : 'Request sent').then(closeModal);
  else if (kind === 'recordUse') p = act('recordUse', d, 'Offset use recorded').then(function(){ closeModal(); offsetPromptFor(d.username, d.date); });
  else if (kind === 'offsetTO' && (d.ev === '__new' && String(d.newTitle || '').trim().length < 3)){ var ofErr = document.getElementById('merr'); if (ofErr) ofErr.textContent = 'Write the new event’s name.'; var ofT = document.getElementById('ofT'); if (ofT) ofT.focus(); return; }
  else if (kind === 'offsetTO'){ var ofe = M.offsetEntry, pick = d.ev || '';
    p = act('offsetTO', { id: ofe, eventId: pick.indexOf('__') === 0 ? '' : pick, newTitle: pick === '__new' ? d.newTitle : '', newVenue: pick === '__new' ? d.newVenue : '' }, 'Travel order ready. Prepare it now.')
      .then(function(r){ closeModal(); var tid = r && (r.id || (r.data && r.data.id)); if (tid) setTimeout(function(){ if (S.travelOrders.some(function(t){ return t.id === tid; })) toManageModal(tid); }, 200); }); }
  else if (kind === 'evRemove'){ var rmId = M.id, back = function(){ if (S.pop) dayPop(S.pop); else closeModal(); };
    if (d.why === 'resched'){ if (!d.date){ err.textContent = 'Pick the new date.'; return; } p = act('rescheduleEvent', { id: rmId, date: d.date, dateTo: d.dateTo, note: d.note }, 'Event moved to ' + fDate(d.date)).then(back); }
    else if (d.why === 'cancel') p = act('setEventStatus', { id: rmId, status: 'Cancelled', note: d.note, allSeries: d.allSeries ? '1' : '' }, function(r){ return r && r.count > 1 ? 'Cancelled ' + r.count + ' recurring events' : 'Event cancelled'; }).then(back);
    else if (d.why === 'dup') p = act('mergeEvent', { id: rmId, into: d.into === '__none' ? '' : d.into, note: d.note }, 'Duplicate removed').then(back);
    else { err.textContent = 'Pick a reason.'; return; } }
  else if (kind === 'moveUse'){ d.id = M.id; p = act('moveUse', d, 'Day off rescheduled').then(closeModal); }
  else if (kind === 'saveEvent'){ d.needs = [].map.call(f.querySelectorAll('input[name=need]:checked'), function(x){ return x.value; }); var wasNew = !d.id, saveOnly = !!M.evSaveOnly; M.evSaveOnly = false;
    p = act('saveEvent', d, function(r){ return r && r.count > 1 ? 'Added ' + r.count + ' recurring events' : (wasNew ? 'Event added' : 'Event saved'); }).then(function(r){ closeModal(); var ne = S.events.filter(function(x){ return x.id === (r && r.id); })[0];
      if (ne){ var dd = pd(ne.date); S.cal = { y: dd.getFullYear(), m: dd.getMonth() }; S.selDay = ''; S.pop = ''; render(); if (wasNew) setTimeout(function(){ if (!(r && r.count > 1) && evKind(ne) === 'travel' && canFileTO() && !saveOnly) evDispatch(ne, true); else evPrompt(ne, r && r.count); }, 250); } }); }
  else if (kind === 'assignEvent'){ d.users = [].map.call(f.querySelectorAll('input[name=user]:checked'), function(x){ return x.value; }); d.id = M.id; var jbS = {}; d.users.forEach(function(u){ var j = (window.JOBSEL || {})[u]; if (j) jbS[u] = j; }); d.jobs = JSON.stringify(jbS);
    // multi-day: the days each person goes (only sent for people not going every day)
    var adEv = S.events.filter(function(x){ return x.id === M.id; })[0], adAll = adEv ? evDays(adEv) : [], adMap = {};
    if (adAll.length > 1 && f.querySelector('#asDays')){ var noDay = '';
      d.users.forEach(function(u){ var ds = [].map.call(f.querySelectorAll('input[data-ad="' + u + '"]:checked'), function(x){ return x.value; });
        if (!ds.length){ noDay = noDay || u; return; } if (ds.length < adAll.length) adMap[u] = ds; });
      if (noDay){ var adErr = document.getElementById('merr'); if (adErr) adErr.textContent = 'Pick at least one day for ' + firstName(noDay) + ', or untick them.'; return; }
      d.days = JSON.stringify(adMap); } p = act('assignEvent', d, (S.events.filter(function(x){ return x.id === M.id; })[0] && evKind(S.events.filter(function(x){ return x.id === M.id; })[0]) !== 'tasking') ? 'People assigned' : 'Dispatch order saved').then(function(){ closeModal(); }); }
  else if (kind === 'saveItem'){ if (d.category) lSet('pio_inv_cat', d.category);
    p = act('saveItem', d, d.id ? 'Equipment saved' : d.name + ' added').then(function(){ if (again && !d.id) invNext(f); else closeModal(); }); }
  else if (kind === 'checkoutItem') p = act('checkoutItem', d, 'Checked out').then(closeModal);
  else if (kind === 'reject') p = act('review', { id: M.id, decision: 'Rejected', note: d.note }, 'Rejected').then(closeModal);
  else if (kind === 'addUser') p = act('addUser', d, d.name + ' can now sign in');
  else if (kind === 'resetPin') p = act('resetPin', d, 'PIN reset').then(closeModal);
  else if (kind === 'changePin') p = act('changePin', d, 'Your PIN was changed').then(closeModal);
  else if (kind === 'settings') p = act('saveSettings', d, 'Rules saved');
  else if (kind === 'holiday') p = act('saveHoliday', d, 'Holiday saved');
  else if (kind === 'saveDivision'){ d.id = M.id; d.color = M.color; d.icon = M.icon; d.logo = M.logo || ''; p = act('saveDivision', d, 'Division saved').then(closeModal); }
  if (p) busy(btn, p, errId);
});
document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'visible' && S.me && !document.querySelector('#modal .scrim') && Date.now() - S.loadedAt > 60000) refresh().catch(function(){}); });
window.addEventListener('afterprint', function(){});

/* =====================================================================
   PIO Overwatch: travel orders, leaves and availability
   ===================================================================== */
var LEAVE_TYPES = {
  VL: { name: 'Vacation Leave', pool: 'VL' }, FL: { name: 'Mandatory/Forced Leave', pool: 'VL', year: 5 }, SL: { name: 'Sick Leave', pool: 'SL' },
  SPL: { name: 'Special Privilege Leave', year: 3 }, WL: { name: 'Wellness Leave', year: 5 }, SOLO: { name: 'Solo Parent Leave', year: 7 },
  SEL: { name: 'Special Emergency (Calamity) Leave', year: 5 }, ML: { name: 'Maternity Leave', once: 105, calendar: true }, PL: { name: 'Paternity Leave', once: 7 },
  VAWC: { name: '10-Day VAWC Leave', once: 10 }, SLBW: { name: 'Special Leave Benefits for Women', once: 60 }, RL: { name: 'Rehabilitation Privilege' },
  STL: { name: 'Study Leave' }, AL: { name: 'Adoption Leave', once: 60 }, LWOP: { name: 'Leave Without Pay' }
};
function leaveName(t){ return t === 'ADJ-VL' ? 'VL adjustment' : t === 'ADJ-SL' ? 'SL adjustment' : (LEAVE_TYPES[t] || { name: t || 'Leave' }).name; }
function hasLeaves(u){ u = u || S.me; return u && (u.empType === 'Regular' || u.empType === 'Casual'); }
/* CSC MC No. 1, s. 2026: job order and contract of service workers also get the yearly wellness leave. */
function wlOnly(u){ u = u || S.me; return !!u && !hasLeaves(u) && (u.empType === 'JO' || u.empType === 'COS' || !u.empType); }
function canLeave(u){ return hasLeaves(u) || wlOnly(u); }
function wellCap(){ return S.settings.wellnessDays == null ? 5 : S.settings.wellnessDays; }

/* Vacation and sick leave balances: same calculation as leaveBal_ in Code.gs. */
function leaveBal(u, year){
  year = year || today().slice(0,4);
  var c = S.credits.filter(function(x){ return x.username === u; })[0], cur = curMonth(), months = 0;
  if (c && c.asOf){ var m = shiftMonth(c.asOf, 1); while (m < cur){ months++; m = shiftMonth(m, 1); } }
  var o = { set: !!c, asOf: c ? c.asOf : '', vl: (c ? c.vl : 0) + 1.25 * months, sl: (c ? c.sl : 0) + 1.25 * months, used: {}, accrued: 1.25 * months };
  S.leaves.forEach(function(l){
    if (l.username !== u) return;
    if (l.type === 'ADJ-VL') o.vl += l.days; else if (l.type === 'ADJ-SL') o.sl += l.days;
    else { var after = !c || !c.asOf || l.dateFrom.slice(0,7) > c.asOf, r = LEAVE_TYPES[l.type] || {};
      if (after && r.pool === 'VL') o.vl -= l.days; if (after && r.pool === 'SL') o.sl -= l.days;
      if (l.dateFrom.slice(0,4) === year) o.used[l.type] = (o.used[l.type] || 0) + l.days; }
  });
  o.left = function(t){ var cap = t === 'WL' ? wellCap() : (LEAVE_TYPES[t] || {}).year; return cap == null ? null : Math.max(cap - (o.used[t] || 0), 0); };
  return o;
}
function workdaysBetween(a, b, calendar){
  if (!a) return 0; b = b || a; var n = 0;
  for (var d = a; d <= b; d = addDays(d, 1)){ if (calendar || (!isWeekend(d) && !holidayOn(d))) n++; if (n > 400) break; }
  return n;
}
function fRange(a, b, opt){
  opt = opt || { month:'long', day:'numeric', year:'numeric' };
  if (!b || a === b) return fDate(a, opt);
  var A = pd(a), B = pd(b);
  if (A.getFullYear() === B.getFullYear() && A.getMonth() === B.getMonth()) return fDate(a, { month: opt.month }) + ' ' + A.getDate() + '–' + B.getDate() + ', ' + A.getFullYear();
  return fDate(a, opt) + ' – ' + fDate(b, opt);
}
function activeTOs(){ return S.travelOrders.filter(function(t){ return t.status !== 'Cancelled'; }); }
function toOn(u, d){ return activeTOs().filter(function(t){ return t.usernames.indexOf(u) >= 0 && t.dateFrom <= d && t.dateTo >= d; })[0]; }
/* What a person is doing on a date: travel order, leave, day off (offset), or nothing. */
function statusOn(u, d){
  // a travel order made only for an offset or day off is not travel: the day off below shows instead
  var t = activeTOs().filter(function(x){ return !isOffsetTO(x) && (x.usernames || []).indexOf(u) >= 0 && x.dateFrom <= d && x.dateTo >= d; })[0]; if (t) return { kind: 'to', label: t.event, ref: t };
  var adm = isAdmin() || u === S.me.username;
  var l = (adm ? S.leaves : []).filter(function(x){ return x.username === u && !/^ADJ/.test(x.type) && x.dateFrom <= d && x.dateTo >= d; })[0];
  if (l) return { kind: 'leave', label: leaveName(l.type), ref: l };
  var b = S.board.filter(function(x){ return x.username === u && x.from <= d && x.to >= d; })[0];
  if (b && !adm) return { kind: b.kind, label: b.kind === 'leave' ? 'On leave' : 'Day off' };
  if (b && b.kind === 'leave' && !l) return { kind: 'leave', label: b.label ? leaveName(b.label) : 'On leave' };
  var o = typeof dayOffOn === 'function' ? dayOffOn(u, d) : S.entries.filter(function(e){ return e.username === u && e.type === 'USE' && e.status === 'Confirmed' && e.date === d; })[0];
  if (o && o.status === 'Confirmed') return { kind: 'off', label: 'Day off (offset)', ref: o };
  // a day-off travel order not prepared yet: the days off are planned but not recorded yet
  var dt = activeTOs().filter(function(x){ return isOffsetTO(x) && !x.offsetDone && !x.useEntryId && (x.usernames || []).indexOf(u) >= 0 && x.dateFrom <= d && x.dateTo >= d; })[0];
  if (dt) return { kind: 'off', label: 'Day off (planned)', ref: dt };
  return null;
}
var KIND = { to: ['Travel order', 'route', 'to'], leave: ['On leave', 'plane', 'lv'], off: ['Day off', 'sun', 'off'] };
/* Puts a division heading above each group of rows marked with data-div (tables and lists). */
/* Tab strips wider than the screen fade at whichever edge has more tabs, so people know to swipe. */
function tabFade(el){
  var max = el.scrollWidth - el.clientWidth;
  el.classList.toggle('fade-l', max > 1 && el.scrollLeft > 1);
  el.classList.toggle('fade-r', max > 1 && el.scrollLeft < max - 1);
}
function tabFades(root){ (root || document).querySelectorAll('.tabs').forEach(tabFade); fitNums(root); }
/* big numbers in tiles (like ₱247,900.00) shrink just enough to fit on one line instead of breaking */
function fitNums(root){
  (root || document).querySelectorAll('.tile .v').forEach(function(v){
    v.style.fontSize = ''; if (v.scrollWidth <= v.clientWidth + 1) return;
    var fs = parseFloat(getComputedStyle(v).fontSize), n = 0;
    while (v.scrollWidth > v.clientWidth + 1 && fs > 14 && n++ < 14){ fs -= 1; v.style.fontSize = fs + 'px'; }
  });
}
/* segmented tabs: the highlight glides from the old choice to the new one instead of jumping.
   Runs before the page redraws (capture), measures again on the next frame, and animates a stand-in. */
document.addEventListener('click', function(ev){
  var b = ev.target.closest('.tabs button'); if (!b || lessMotion() || b.getAttribute('aria-pressed') === 'true') return;
  var tabs = b.parentElement, old = tabs.querySelector('button[aria-pressed="true"]'); if (!old) return;
  var x0 = old.offsetLeft, w0 = old.offsetWidth, label = tabs.getAttribute('aria-label') || '';
  requestAnimationFrame(function(){
    var t2 = document.body.contains(tabs) ? tabs : (label ? document.querySelector('.tabs[aria-label="' + label.replace(/"/g, '') + '"]') : null);
    var nb = t2 && t2.querySelector('button[aria-pressed="true"]'); if (!nb || !nb.offsetWidth) return;
    var x1 = nb.offsetLeft, w1 = nb.offsetWidth; if (Math.abs(x1 - x0) < 1) return;
    var g = document.createElement('span'); g.className = 'tab-ghost'; g.setAttribute('aria-hidden', 'true');
    g.style.cssText = 'left:' + x1 + 'px;top:' + nb.offsetTop + 'px;width:' + w1 + 'px;height:' + nb.offsetHeight + 'px';
    t2.appendChild(g); nb.classList.add('tab-gliding');
    settle(g.animate([{ transform: 'translateX(' + (x0 - x1) + 'px) scaleX(' + (w0 / w1) + ')' }, { transform: 'none' }], { duration: 280, easing: MOTION.easeOut }), 280,
      function(){ g.remove(); nb.classList.remove('tab-gliding'); });
  });
}, true);
document.addEventListener('scroll', function(ev){ var el = ev.target; if (el && el.classList && el.classList.contains('tabs')) tabFade(el); }, true);
window.addEventListener('resize', function(){ tabFades(); });
/* the calendar fits more events per day on phones: redraw it when the screen crosses phone size (rotating, resizing) */
var calNarrow = window.innerWidth <= 640;
window.addEventListener('resize', function(){ var n = window.innerWidth <= 640; if (n !== calNarrow){ calNarrow = n; if (S.me && S.view === 'calendar') render(); } });
/* Wide tables marked "cards" turn each row into a small card on phones.
   Each cell is given its column name, which the phone styles show as a label. */
function cardLabels(root){
  (root || document).querySelectorAll('table.cards').forEach(function(t){
    var heads = Array.prototype.map.call(t.querySelectorAll('thead th'), function(th){ return th.dataset.label || th.textContent.trim(); });
    t.querySelectorAll('tbody tr:not(.grp)').forEach(function(tr){
      Array.prototype.forEach.call(tr.children, function(td, i){ if (heads[i]) td.setAttribute('data-label', heads[i]); else td.removeAttribute('data-label'); });
    });
  });
}
function groupify(root){
  var seen = [];
  (root || document).querySelectorAll('[data-grp]').forEach(function(el){ if (seen.indexOf(el.parentElement) < 0) seen.push(el.parentElement); });
  seen.forEach(function(box){
    if (box.dataset.grouped) return; box.dataset.grouped = '1';
    var last = null, rows = Array.prototype.slice.call(box.children).filter(function(c){ return c.hasAttribute('data-grp'); });
    if (rows.length < 2 && S.dashDiv !== 'all') return;
    rows.forEach(function(el){
      var dv = el.getAttribute('data-grp'); if (dv === last) return; last = dv;
      var d = divOf(dv), label = d ? '<span class="dchip" style="--dc:' + esc(d.color) + '"><i></i>' + esc(d.name) + '</span>' : '<span class="dchip hint">No division</span>', h;
      if (el.tagName === 'TR'){ h = document.createElement('tr'); h.className = 'grp'; h.innerHTML = '<td colspan="' + el.children.length + '">' + label + '</td>'; }
      else { h = document.createElement('li'); h.className = 'grp'; h.innerHTML = label; }
      box.insertBefore(h, el);
    });
  });
}
function statusPill(s){ return s ? '<span class="pill st-' + KIND[s.kind][2] + '" title="' + esc(s.kind === 'to' ? 'In the field · ' + s.label : s.label) + '">' + esc(s.kind === 'to' ? 'In the field' : s.label) + '</span>' : '<span class="pill Confirmed">Available</span>'; }

/* ----- availability ----- */
function toWhen(t){
  var o = { month:'long', day:'numeric', year:'numeric' }, a = t.dateFrom, b = t.dateTo;
  if (!b || b === a) return 'on ' + fDate(a, o);
  if (a.slice(0, 7) === b.slice(0, 7)) return 'from ' + fDate(a, { month:'long', day:'numeric' }) + ' to ' + pd(b).getDate() + ', ' + a.slice(0, 4);
  if (a.slice(0, 4) === b.slice(0, 4)) return 'from ' + fDate(a, { month:'long', day:'numeric' }) + ' to ' + fDate(b, o);
  return 'from ' + fDate(a, o) + ' to ' + fDate(b, o);
}
function toText(t){
  var p = String(t.event || '').trim().replace(/[.\s]+$/, '');
  return [fDate(t.dateFrom, { month:'long', day:'numeric', year:'numeric' }), p + (t.destination ? ' in ' + t.destination : '') + ' ' + toWhen(t), ''].concat(sortNames(t.names)).join('\n');
}
/* names are kept in capitals for the printed forms; on screen they read normally */
function dispName(n){ var u = S.users.filter(function(x){ return sameName(x.name, n); })[0]; return u ? u.name : sentenceName(n); }
/* dashboard version: a summary that opens the Travel orders page; only "Prepare" stays as a shortcut */
function toMini(t){
  var prep = isAdmin() && t.status === 'Filed' && !t._saving;
  var tks = typeof tasksAll === 'function' ? tasksAll().filter(function(tk){ return tk.toId === t.id || (t.eventId && tk.eventId === t.eventId); }) : [];
  var tkOpen = tks.filter(function(tk){ return tk.status !== 'Done'; }).length;
  var tkTxt = tks.length ? ' · ' + tks.length + ' task' + (tks.length === 1 ? '' : 's') + (tkOpen ? ' (' + tkOpen + ' open)' : ' done') : '';
  return '<li class="row tap to-mini" data-act="toView" data-id="' + t.id + '" role="button" tabindex="0"><div class="to-date"><b>' + fDate(t.dateFrom, { month:'short' }).toUpperCase() + '</b><span class="num">' + pd(t.dateFrom).getDate() + (t.dateTo !== t.dateFrom ? '–' + pd(t.dateTo).getDate() : '') + '</span></div>' +
    '<div class="body"><div class="t">' + esc(t.event) + '</div><div class="m">' + (t.destination ? esc(t.destination) + ' · ' : '') + esc(sortNames(t.names).map(dispName).join(', ')) + esc(tkTxt) + '</div></div>' +
    (prep ? '<button class="btn btn-sm btn-primary" data-act="toManage" data-id="' + t.id + '">' + ic('shield') + 'Prepare</button>' : '<span class="pill ' + (t.status === 'Prepared' ? 'Confirmed' : t.status === 'Cancelled' ? 'Rejected' : 'Pending') + '">' + t.status + '</span>') + '</li>';
}
/* ---------- links between records ----------
   Anything that names another record opens it: a travel order, an offset or day off, an event, a person (admins). */
function nameToUser(n){ var u = S.users.filter(function(x){ return sameName(x.name, n); })[0]; return u ? u.username : ''; }
function fullNamesOn(){ return lGet('pio_names') === 'full'; }
function shortName(u){
  u = typeof u === 'string' ? userOf(u) : u; if (!u || !u.name) return '';
  if (fullNamesOn()) return u.name;
  var parts = String(u.name).trim().split(/\s+/), f = parts[0];
  var dup = S.users.some(function(x){ return x.active && x.username !== u.username && String(x.name || '').trim().split(/\s+/)[0].toLowerCase() === f.toLowerCase(); });
  return dup && parts.length > 1 ? f + ' ' + parts[parts.length - 1].charAt(0) + '.' : f;
}
/* a person as a picture bubble: photo (or initials), short name, optional status; full name on hover and for screen readers */
function personBubble(username, fallbackName, opts){
  opts = opts || {}; var u = userOf(username) || { username: username || fallbackName, name: fallbackName || username };
  var lbl = shortName(u) || fallbackName || username, full = u.name || fallbackName || username;
  var name = isAdmin() && u.username && userOf(u.username) ? '<button type="button" class="lnk" data-person="' + esc(u.username) + '" aria-label="' + esc(full) + '">' + esc(lbl) + '</button>' : '<span aria-label="' + esc(full) + '">' + esc(lbl) + '</span>';
  return '<span class="pbub ' + (opts.cls || '') + '" data-tip="' + esc(full + (opts.tip ? '\n' + opts.tip : '')) + '">' + (opts.avAct ? '<button type="button" class="pbub-av" ' + opts.avAct + ' aria-label="' + esc(opts.avLab || full) + '" title="' + esc(opts.avLab || full) + '">' + avatarHtml(u, opts.size || 28) + '</button>' : avatarHtml(u, opts.size || 28)) + '<span class="pbub-t">' + name + (opts.sub ? '<small>' + opts.sub + '</small>' : '') + '</span></span>';
}
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="nameMode"]'); if (!t) return;
  lSet('pio_names', fullNamesOn() ? null : 'full'); render(); if (S.pop && document.querySelector('#modal .dcard, #modal .dsec')) dayPop(S.pop, true); });
function nameToggle(){ return '<button type="button" class="chip name-tog" data-act="nameMode" aria-pressed="' + fullNamesOn() + '">' + ic('users') + 'Full names</button>'; }
function linkPerson(u, label){ return isAdmin() && u ? '<button type="button" class="lnk" data-person="' + esc(u) + '">' + esc(label) + '</button>' : esc(label); }
function linkTO(t, label){ return t ? '<button type="button" class="lnk" data-act="toView" data-id="' + esc(t.id) + '">' + esc(label || t.event) + '</button>' : ''; }
function toStatusPill(t){ return '<span class="pill ' + (t.status === 'Prepared' ? 'Confirmed' : t.status === 'Cancelled' ? 'Rejected' : 'Pending') + '">' + (t.status === 'Filed' ? 'To prepare' : t.status) + '</span>'; }
/* the offsets and days off a travel order makes valid */
/* which days of a day-off travel order use offset, per person. Days they asked for are ticked; if they asked for
   none in this range, every weekday is ticked. Days already recorded as a day off are not taken twice. */
function toDaysModal(t){
  var hol = function(d){ return typeof holidayOn === 'function' && holidayOn(d); };
  var days = []; for (var d = t.dateFrom; d <= (t.dateTo || t.dateFrom); d = addDays(d, 1)){ days.push(d); if (days.length > 31) break; }
  var people = (t.names || []).map(function(n, i){ var u = S.users.filter(function(x){ return sameName(x.name, n); })[0]; return u || null; }).filter(Boolean);
  var body = '<p class="hint" style="margin:0 0 10px">Preparing this day-off travel order takes offset days. Tick only the days each person is really off.</p>';
  var total = 0;
  people.forEach(function(u){
    if (isCOS(u)){
      body += '<div class="field"><span class="label">' + esc(u.name) + ' <span class="hint">· COS (no offset deducted)</span></span></div>';
      return;
    }
    var mine = S.entries.filter(function(e){ return e.username === u.username && e.type === 'USE' && e.status !== 'Rejected' && !e._del && e.date >= t.dateFrom && e.date <= (t.dateTo || t.dateFrom); });
    var asked = mine.filter(function(e){ return e.status === 'Pending'; }).map(function(e){ return e.date; }), done = mine.filter(function(e){ return e.status === 'Confirmed'; }).map(function(e){ return e.date; });
    body += '<fieldset class="field tod-p" style="border:0;padding:0;margin:0 0 12px"><legend class="label" style="margin-bottom:6px">' + esc(u.name) + ' <span class="hint">· ' + fD(Math.max(bal2(u.username), 0)) + ' available</span></legend>' +
      days.map(function(d){
        var wk = [0, 6].indexOf(pd(d).getDay()) >= 0, h = hol(d), isDone = done.indexOf(d) >= 0, isAsked = asked.indexOf(d) >= 0;
        var on = !isDone && (asked.length || done.length ? isAsked : !wk && !h);
        if (on) total++;
        var tag = isDone ? 'already recorded as a day off' : isAsked ? 'requested' : wk ? 'weekend' : h ? esc(h.name) : '';
        return '<label class="check opt"><input type="checkbox" name="pick" value="' + esc(u.username + '|' + d) + '"' + (on ? ' checked' : '') + (isDone ? ' disabled' : '') + '><span><b>' + esc(fDate(d, { weekday: 'short', month: 'short', day: 'numeric' })) + '</b>' + (tag ? '<small>' + tag + '</small>' : '') + '</span></label>';
      }).join('') + '</fieldset>';
  });
  M.id = t.id;
  modal('Which days use offset?', body + '<label class="check" style="margin-top:4px"><input type="checkbox" name="override">Allow even if someone does not have enough offset</label>',
    '<button type="button" class="btn btn-ghost" data-act="close">Back</button><button class="btn btn-primary" type="submit" id="todGo">' + todLabel(total) + '</button>', 'toDays');
}
function bal2(u){ try { return stats(u).avail || 0; } catch(e){ return 0; } }
function todLabel(n){ return n ? 'Prepare · use ' + n + ' day' + (n > 1 ? 's' : '') : 'Prepare · no offset used'; }
document.addEventListener('change', function(ev){ var f = ev.target.closest && ev.target.closest('form[data-form="toDays"]'); if (!f) return;
  var b = document.getElementById('todGo'); if (b) b.textContent = todLabel(f.querySelectorAll('input[name=pick]:checked').length); });
function toEntries(t){ var seen = {}; return S.entries.filter(function(e){ var hit = e.autoToId === t.id || e.toId === t.id || e.id === t.entryId || e.id === t.useEntryId; if (hit && !seen[e.id]){ seen[e.id] = 1; return true; } return false; }); }
/* a person's travel orders from the last month on, newest first, each opening its quick view */
function personTOs(u){
  var from = addDays(today(), -30), ts = S.travelOrders.filter(function(t){ return t.status !== 'Cancelled' && (t.usernames || []).indexOf(u) >= 0 && t.dateTo >= from; }).sort(function(a, b){ return a.dateFrom < b.dateFrom ? 1 : -1; }).slice(0, 5);
  if (!ts.length) return '';
  return '<div class="label" style="margin-top:12px">Travel orders</div><ul class="list boxed">' + ts.map(function(t){
    return '<li class="row tap" data-act="toView" data-id="' + t.id + '" role="button" tabindex="0"><span class="mark ' + (isOffsetTO(t) ? 'use' : 'earn') + '">' + ic(isOffsetTO(t) ? 'plane' : 'route') + '</span><div class="body"><div class="t">' + esc(t.event) + '</div><div class="m">' + fRange(t.dateFrom, t.dateTo, { month:'short', day:'numeric' }) + (t.destination ? ' · ' + esc(t.destination) : '') + '</div></div>' + toStatusPill(t) + '</li>'; }).join('') + '</ul>';
}
/* one travel order with everything around it, each part tappable */
function toView(id){
  var t = S.travelOrders.filter(function(x){ return x.id === id; })[0]; if (!t) return toast('That travel order was not found.');
  var adm = isAdmin(), mine = t.createdBy === S.me.username, canEdit = adm || (mine && t.status === 'Filed' && !isLeader());
  var ev = t.eventId && S.events.filter(function(x){ return x.id === t.eventId; })[0], cl = toDayOffClash(t).map(function(c){ return c.name; }), ents = toEntries(t);
  var muni = typeof muniOf === 'function' ? muniOf(t) : (t.municipality || ''), req = typeof reqLabel === 'function' ? reqLabel(t) : '';
  var tks = typeof tasksAll === 'function' ? tasksAll().filter(function(tk){ return tk.toId === t.id || (t.eventId && tk.eventId === t.eventId); }) : [];
  var row = function(k, v){ return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; };
  var body = '<div class="sumbox"><b>' + esc(t.event) + '</b><span>' + fRange(t.dateFrom, t.dateTo, { weekday:'short', month:'short', day:'numeric', year:'numeric' }) + (t.destination ? ' · ' + esc(t.destination) : '') + '</span></div>' +
    (isOffsetTO(t) ? '<div class="info-note">' + ic('plane') + '<span>Made for an offset or day off. The people on it are not dispatched' + (ev ? ' to the event' : '') + '.</span></div>' : '') + clashNote(t) +
    '<dl class="kvs tov">' + row('Status', toStatusPill(t) + (t.printedAt ? ' <span class="pill Confirmed">Printed ' + fDate(String(t.printedAt).slice(0, 10), { month:'short', day:'numeric' }) + '</span>' : '')) +
      row('Type', t.toType === 'dayoff' ? 'Day off (uses offset)' : 'Regular') + (t.toNo ? row('TO No.', esc(t.toNo)) : '') +
      (muni ? row('Municipality', esc(muni)) : '') + (req ? row('Requested by', esc(req)) : '') +
      (ev ? row('Event', '<button type="button" class="lnk" data-act="evPick" data-id="' + esc(ev.id) + '">' + esc(ev.title) + '</button>') : '') +
      (adm || t.tev ? row('TEV', esc(t.tev || 'Not set')) : '') + row('Filed by', linkPerson(t.createdBy, userName(t.createdBy)) + ' · ' + ago(t.createdAt)) + '</dl>' +
    '<div class="dsec">People</div><div class="to-names">' + sortNames(t.names).map(function(n){ var ns = noShowDays(t, n); if (ns.length) return nsChip(n, ns); var nw = nsWaiting('to', t, n); if (nw.length) return nsChip(n, nw, true); var u = nameToUser(n), lab = dispName(n) + (cl.indexOf(n) >= 0 ? ' · day off' : '');
      return '<span' + (cl.indexOf(n) >= 0 ? ' class="dayoff"' : '') + '>' + linkPerson(u, lab) + '</span>'; }).join('') + '</div>' +
    (tks.length ? '<div class="dsec">Linked tasks</div><div class="to-tks">' + tks.map(function(tk){ return '<button type="button" class="pill ' + (tk.status === 'Done' ? 'Confirmed' : 'Pending') + '" data-act="taskOpen" data-id="' + esc(tk.id) + '">' + ic('tick') + esc(tk.title) + '</button>'; }).join(' ') + '</div>' : '') +
    (ents.length ? '<div class="dsec">' + (ents.some(function(e){ return e.type === 'USE'; }) ? 'Makes these valid' : 'Offset it covers') + '</div><ul class="list">' + ents.map(function(e){ return entryRow(e, { showName: true }); }).join('') + '</ul>' : '');
  modal('Travel order', body,
    '<button type="button" class="btn btn-ghost" data-act="toCopy" data-id="' + t.id + '">' + ic('list') + 'Copy</button>' +
    (typeof taskModal === 'function' && t.status !== 'Cancelled' && !isOffsetTO(t) ? '<button type="button" class="btn btn-ghost" data-act="toNewTask" data-id="' + t.id + '">' + ic('plus') + 'Add task</button>' : '') +
    (canEdit ? '<button type="button" class="btn btn-ghost" data-act="toEdit" data-id="' + t.id + '">' + ic('edit') + 'Edit</button>' : '') + nsBtn('to', t, '') +
    (adm ? '<button type="button" class="btn ' + (t.status === 'Filed' ? 'btn-primary' : 'btn-ghost') + '" data-act="toManage" data-id="' + t.id + '">' + ic('shield') + (t.status === 'Filed' ? 'Prepare' : 'Update') + '</button>' : '') +
    '<button type="button" class="btn ' + (adm && t.status === 'Filed' ? 'btn-ghost' : 'btn-primary') + '" data-act="close">Close</button>');
}
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act]'); if (t && t.dataset.act === 'toView'){ ev.stopPropagation(); toView(t.dataset.id); } }, true);
/* Records: 100 more rows per tap; the new rows fade in */
document.addEventListener('click', function(ev){ var a = ev.target.closest('[data-act="recMore"]'); if (!a) return;
  var had = document.querySelectorAll('main tbody tr').length; S.recLimit = (S.recLimit || 100) + 100; render();
  staggerIn(Array.prototype.slice.call(document.querySelectorAll('main tbody tr'), had, had + 12)); });
document.addEventListener('click', function(ev){ var a = ev.target.closest('[data-act="needAll"]'); if (a){ S.needAll = !S.needAll; render(); if (S.needAll) staggerIn(Array.prototype.slice.call(document.querySelectorAll('main .nday'), 4)); } });
/* dashboard sections: a tap anywhere on the title bar (not on its buttons or menus) folds or unfolds it */
document.addEventListener('click', function(ev){
  var h = ev.target.closest('.grid.dash > section.panel[data-w] > .panel-h'); if (!h || !rowTap(ev)) return;
  var b = h.querySelector('.fold-t'); if (b) b.click();
});
/* TEV groups: tap a travel order's header to show or hide its people */
document.addEventListener('click', function(ev){
  var a = ev.target.closest('[data-act]'); if (!a) return;
  if (a.dataset.act === 'tevAllOpen'){ S.tevAllOpen = !S.tevAllOpen; S.tevOpen = {}; render(); return; }
  if (a.dataset.act !== 'tevGrp') return;
  var id = a.dataset.id, on = !a.classList.contains('open'), rows = document.querySelectorAll('li.tevmem[data-g="' + id + '"]');
  a.classList.toggle('open', on); a.setAttribute('aria-expanded', String(on)); S.tevOpen[id] = on;
  if (on){ rows.forEach(function(r){ r.classList.remove('shut'); }); staggerIn(rows); return; }
  // closing: the people fade out quickly, then hide
  if (lessMotion()){ rows.forEach(function(r){ r.classList.add('shut'); }); return; }
  var left = rows.length; rows.forEach(function(r){ var an = r.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-4px)' }], { duration: MOTION.outMs, easing: MOTION.easeIn });
    settle(an, MOTION.outMs, function(){ if (!a.classList.contains('open')) r.classList.add('shut'); }); });
});
/* ---------- motion ----------
   Same rhythm as the pop-ups: things arrive in 0.24s easing out, leave in 0.17s easing in. JavaScript
   animations check "reduce motion" themselves (the CSS rule only stops CSS animations). */
var MOTION = { inMs: 240, outMs: 170, easeOut: 'cubic-bezier(.22,1,.36,1)', easeIn: 'cubic-bezier(.55,0,1,.45)' };
function lessMotion(){ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
/* open or close a block smoothly: its height follows, and what appears fades in one after another.
   setOpen(bool) applies the real state; a new tap cancels a running animation, so it never gets stuck. */
function smoothToggle(el, setOpen, open, reveal){
  if (lessMotion() || !el.animate){ setOpen(open); return; }
  if (el._anim){ el._anim.cancel(); }
  var h0 = el.getBoundingClientRect().height;
  setOpen(open); var h1 = el.getBoundingClientRect().height;
  if (!open) setOpen(true);                       // keep the content visible while it closes
  el.style.overflow = 'hidden';
  var a = el._anim = el.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: open ? MOTION.inMs : MOTION.outMs, easing: open ? MOTION.easeOut : MOTION.easeIn });
  var done = function(){ if (el._anim !== a) return; el._anim = null; el.style.overflow = ''; if (!open) setOpen(false); };
  a.oncancel = function(){ if (el._anim === a){ el._anim = null; el.style.overflow = ''; } };
  settle(a, open ? MOTION.inMs : MOTION.outMs, done);
  if (open && reveal) Array.prototype.forEach.call(el.querySelectorAll(reveal), function(c, i){
    settle(c.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: MOTION.inMs, delay: Math.min(i, 6) * 35, easing: MOTION.easeOut, fill: 'backwards' }), MOTION.inMs + 210); });
}
/* safety net: if the page stops drawing (app in the background), jump the animation to its end so nothing stays half-open or invisible */
/* settle(an, ms, then): `then` runs exactly once, when the animation ends, or from the timer if the page never draws the end */
function settle(an, ms, then){
  var ran = false, go = function(){ if (ran) return; ran = true; if (then) then(); };
  an.addEventListener('finish', go);
  setTimeout(function(){ try { if (an.playState !== 'finished' && an.playState !== 'idle') an.finish(); } catch(e){} go(); }, ms + 200);
  return an;
}
/* fade rows in one after another (a list that just appeared) */
function staggerIn(nodes){ if (lessMotion()) return; Array.prototype.forEach.call(nodes, function(c, i){ if (c.animate) settle(c.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: MOTION.inMs, delay: Math.min(i, 8) * 30, easing: MOTION.easeOut, fill: 'backwards' }), MOTION.inMs + Math.min(i, 8) * 30); }); }
/* a tap on the row itself, not on a link, button or field inside it, and not while selecting text */
function rowTap(ev){ var c = ev.target.closest('a,button,input,select,textarea,label,[data-person],[data-entry],[data-act]:not(.to-head):not(.tev-grp)'); if (c) return false; var s = window.getSelection && String(window.getSelection()); return !s; }

/* travel order rows start compact (one summary line); tap anywhere on the row to open the names, tags and buttons */
S.toOpen = S.toOpen || {};
function toSetOpen(li, on){ li.classList.toggle('open', on); var h = li.querySelector('.to-head'); if (h) h.setAttribute('aria-expanded', String(on)); S.toOpen[li.dataset.to] = on; }
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="toAll"]');
  if (t){ S.toAllOpen = !S.toAllOpen; S.toOpen = {}; render(); if (S.toAllOpen) staggerIn(document.querySelectorAll('main .to-card')); return; }
  var head = ev.target.closest('.to-head'), li = ev.target.closest('.to-card'); if (!li) return;
  if (!head && !rowTap(ev)) return;
  // follow the last tap, not the in-between state of a row that is still closing
  var cur = li._want != null ? li._want : li.classList.contains('open'), on = !cur; li._want = on;
  smoothToggle(li, function(b){ toSetOpen(li, b); }, on, '.to-names,.to-body>.row-btns,.to-body>.clash,.to-acts');
});
function toSummary(t){
  var names = sortNames(t.names), q = (S.toQ || '').toLowerCase(), hit = q ? names.filter(function(n){ return n.toLowerCase().indexOf(q) >= 0; }) : [];
  var show = hit.concat(names.filter(function(n){ return hit.indexOf(n) < 0; })).slice(0, 2).map(dispName), more = names.length - show.length, clash = toDayOffClash(t).length;
  return '<span class="to-sum">' + toStatusPill(t) + (t.toType === 'dayoff' ? '<span class="pill off">Day off</span>' : '') + (clash ? '<span class="pill Pending" title="Someone on it has a day off">' + ic('plane') + clash + ' day off</span>' : '') + (nsCount(t) ? '<span class="pill ns-pill">' + ic('noshow') + nsCount(t) + ' did not report</span>' : '') +
    '<span class="to-who">' + ic('users') + esc(show.join(', ')) + (more > 0 ? ' +' + more : '') + '</span></span>';
}
function toRow(t){
  var adm = isAdmin(), mine = t.createdBy === S.me.username, canEdit = adm || (mine && t.status === 'Filed' && !isLeader()), open = !!(S.toOpen[t.id] || S.toAllOpen);
  return '<li class="to-card' + (open ? ' open' : '') + '" data-to="' + t.id + '"><div class="to-date"><b>' + fDate(t.dateFrom, { month:'short' }).toUpperCase() + '</b><span class="num">' + pd(t.dateFrom).getDate() + (t.dateTo !== t.dateFrom ? '–' + pd(t.dateTo).getDate() : '') + '</span></div>' +
    '<div class="to-body"><button type="button" class="to-head" data-act="toToggle" data-id="' + t.id + '" aria-expanded="' + open + '"><span class="t">' + esc(t.event) + '</span><span class="to-chev" aria-hidden="true">' + ic('right') + '</span></button>' +
      '<div class="m">' + fRange(t.dateFrom, t.dateTo, { weekday:'short', month:'short', day:'numeric', year:'numeric' }) + (t.destination ? ' · ' + esc(t.destination) : '') + (t.toNo ? ' · TO No. ' + esc(t.toNo) : '') + '</div>' + toSummary(t) +
      '<div class="to-names">' + (function(){ var cl = toDayOffClash(t).map(function(c){ return c.name; });
        return sortNames(t.names).map(function(n){ var ns = noShowDays(t, n); if (ns.length) return nsChip(n, ns); var nw = nsWaiting('to', t, n); if (nw.length) return nsChip(n, nw, true); var lab = dispName(n) + (cl.indexOf(n) >= 0 ? ' · day off' : ''); return '<span' + (cl.indexOf(n) >= 0 ? ' class="dayoff" title="Has a day off on these dates"' : '') + '>' + linkPerson(nameToUser(n), lab) + '</span>'; }).join(''); })() + '</div>' +
      clashNote(t) +
      '<div class="row-btns"><span class="pill ' + (t.status === 'Prepared' ? 'Confirmed' : t.status === 'Cancelled' ? 'Rejected' : 'Pending') + '">' + t.status + '</span>' + (adm || t.tev ? '<span class="pill ' + (t.tev === 'Yes' ? 'hol' : 'off') + '">TEV: ' + (t.tev || 'not set') + '</span>' : '') + (t._saving ? '<span class="pill off">Saving…</span>' : '') + evChip(t) + (t.auto ? '<span class="pill off">From an approved offset</span>' : '') + (t.toType === 'dayoff' ? '<span class="pill off">Day off · uses offset</span>' : '') + nsPill(t) + (adm && t.status === 'Prepared' && !t.printedAt ? '<span class="pill Pending">Not printed</span>' : '') + (t.printedAt ? '<span class="pill Confirmed">Printed ' + fDate(String(t.printedAt).slice(0, 10), { month:'short', day:'numeric' }) + '</span>' : '') + '<span class="hint">Filed by ' + esc(userName(t.createdBy)) + ' · ' + ago(t.createdAt) + '</span></div></div>' +
    '<div class="to-acts' + (t._saving ? ' is-saving' : '') + '">' + (adm ? '<button class="btn btn-sm ' + (t.status === 'Filed' ? 'btn-primary' : 'btn-ghost') + '" data-act="toManage" data-id="' + t.id + '">' + ic('shield') + (t.status === 'Filed' ? 'Prepare' : 'Update') + '</button>' : '') +
      '<button class="btn btn-sm btn-ghost" data-act="toView" data-id="' + t.id + '">' + ic('right') + 'Details</button>' +
      '<div class="to-icons"><button class="btn btn-sm btn-ghost" data-act="toCopy" data-id="' + t.id + '" title="Copy the text for the document">' + ic('list') + 'Copy</button>' + (adm && t.status === 'Prepared' && !t.printedAt ? '<button class="btn btn-sm btn-ghost" data-act="toMarkPrinted" data-id="' + t.id + '">' + ic('check') + 'Mark printed</button>' : '') + nsBtn('to', t, 'btn-sm') + (canEdit ? '<button class="btn btn-sm btn-ghost" data-act="toEdit" data-id="' + t.id + '">' + ic('edit') + 'Edit</button>' : '') + '</div></div>' + '</li>';
}
function moveModal(id){
  var e = S.entries.filter(function(x){ return x.id === id; })[0]; if (!e) return;
  M = { id: id };
  modal('Reschedule day off', '<div class="sumbox"><b>' + esc(userName(e.username)) + '</b><span>Now on ' + fDate(e.date, { weekday:'short', month:'short', day:'numeric', year:'numeric' }) + ' · ' + fD(e.days) + '</span></div>' +
    '<div class="field"><label for="mvd">New date</label><input class="input" id="mvd" name="date" type="date" min="' + today() + '" required><span class="hint">The approval stays and the offset balance does not change.</span></div>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Reschedule</button>', 'moveUse');
}
function prepPrompt(t, tev, pr){
  if (!tev && !pr) return;
  var n = (t.names || []).length;
  modal('Travel order prepared', '<p style="margin:0">' + (pr ? 'Print <b>' + esc(t.event) + '</b> now so it is ready to sign. ' : '') + (tev ? 'A TEV was started for each of the ' + n + ' ' + (n === 1 ? 'person' : 'people') + '. Fill in the amounts now or later from <b>TEVs</b> under Field work.' : '') + '</p>',
    '<button type="button" class="btn btn-ghost" data-act="close">Later</button>' + (tev ? '<button type="button" class="btn ' + (pr ? 'btn-ghost' : 'btn-primary') + '" data-act="tevGo" data-id="' + t.id + '">' + ic('peso') + 'Make TEVs</button>' : '') + (pr ? '<button type="button" class="btn btn-primary" data-act="toPrint" data-id="' + t.id + '">' + ic('print') + 'Print now</button>' : ''));
}
/* ----- Events, dispatch orders and the shared calendar ----- */
var EV_NEEDS = ['Photo Documentation', 'Video Documentation', 'Livestreaming', 'News and Write-up', 'Emcee or Hosting', 'Other'];
var EV_LABEL = { need: 'Incomplete', wait: 'Waiting for TO', ok: 'Ready', off: 'Cancelled', dayoff: 'Day off only' };
/* An event is incomplete until it has a place and the people who will cover it. It can be saved incomplete. */
function evMissing(e){ var m = []; if (!String(e.venue || '').trim()) m.push('place'); if (!evPeople(e).length) m.push('people'); else if (evKind(e) === 'tasking' && e.crewOpen) m.push('more people'); return m; }
function inProd(){ if (!S.me) return false; if (isAdmin()) return true; var d = divOf(S.me.division); return !!(d && /production/i.test(d.name)); }
function dayDiff(a, b){ return Math.round((pd(a) - pd(b)) / 864e5); }
function evKind(e){ return e.kind === 'tasking' ? 'tasking' : 'travel'; }
/* Travel orders made only to make an offset or day off valid (day-off travel orders and the ones started for
   offsets) can name an event, but the people on them were NOT dispatched to it. They never count as dispatch. */
function isOffsetTO(t){ return t.toType === 'dayoff' || !!t.forOffset || !!t.entryId || !!t.useEntryId; }
function evLinked(e){ return S.travelOrders.filter(function(t){ return t.eventId === e.id && t.status !== 'Cancelled' && !isOffsetTO(t); }); }
function evOffsetTOs(e){ return S.travelOrders.filter(function(t){ return t.eventId === e.id && t.status !== 'Cancelled' && isOffsetTO(t); }); }
/* someone on a dispatch travel order who has a day off on the event date is not really dispatched either */
function evOffAll(u, t, e){ if (!u) return false; var a = t.dateFrom > e.date ? t.dateFrom : e.date, b = t.dateTo < (e.dateTo || e.date) ? t.dateTo : (e.dateTo || e.date);
  for (var d = a; d <= b; d = addDays(d, 1)){ if (!dayOffOn(u, d, true)) return false; } return true; }
function evOnDayOff(u, e){ if (!u) return false; for (var d = e.date; d <= (e.dateTo || e.date); d = addDays(d, 1)){ if (dayOffOn(u, d)) return true; } return false; }
/* An event added only to carry someone's day-off travel order: nobody is dispatched to it and nobody needs to be,
   so it is not "incomplete". Marked offsetOnly when added from the day-off flow; older ones are recognised by
   being added in the same step as their day-off travel order. Once real travel orders or assignments exist,
   it is an ordinary event again. */
function evDayOffOnly(e){
  if (evKind(e) === 'tasking' || (e.assigned || []).length || evLinked(e).length) return false;
  var offs = evOffsetTOs(e); if (!offs.length) return false;
  if (e.offsetOnly) return true;
  return !e.requester && !(e.needs || []).length && offs.some(function(t){ return e.createdAt && (t.updatedAt === e.createdAt || t.createdAt === e.createdAt); });
}
function evState(e){
  if (e.status === 'Cancelled') return 'off';
  if (evDayOffOnly(e)) return 'dayoff';
  if (!String(e.venue || '').trim()) return 'need';
  if (evKind(e) === 'tasking') return (e.assigned || []).length && !e.crewOpen ? 'ok' : 'need';
  var real = evPeople(e).filter(function(p){ return p.st === 'Prepared' || p.st === 'To prepare'; });
  if (!real.length) return evUnfiled(e).length ? 'wait' : 'need';
  return real.some(function(p){ return p.st === 'Prepared'; }) && !evUnfiled(e).length ? 'ok' : 'wait';
}
/* people a division leader assigned to a travel event who are not on a travel order for it yet */
function assignedOn(e, u, d){
  if ((e.assigned || []).indexOf(u) < 0) return false;
  var ad = e.assignDays && e.assignDays[u];
  return !d || !ad || !ad.length || ad.indexOf(d) >= 0;
}
/* "Nov 24 only" / "Nov 23–24 only" for someone assigned on some days of a multi-day event */
function assignPart(e, u){
  var ad = e.assignDays && e.assignDays[u]; if (!ad || !ad.length) return '';
  var f = function(d){ return fDate(d, { month: 'short', day: 'numeric' }); }, x = ad.slice().sort();
  return x.length === 1 ? f(x[0]) + ' only' : x.map(f).join(', ') + ' only';
}
function evDays(e){ var out = []; for (var d = e.date; d <= (e.dateTo || e.date) && out.length < 62; d = addDays(d, 1)) out.push(d); return out; }
function evUnfiled(e, day){
  if (evKind(e) === 'tasking') return [];
  var onTO = {}; evLinked(e).forEach(function(t){ (t.usernames || []).forEach(function(u){ onTO[u] = 1; }); (t.names || []).forEach(function(n){ onTO['#' + n] = 1; }); });
  return (e.assigned || []).filter(function(u){ var x = userOf(u); return !onTO[u] && !(x && onTO['#' + x.name.toUpperCase()]) && (!day || assignedOn(e, u, day)); });
}
/* the day an event card is drawn for (inside a day pop-up), so people show only on the days their travel order covers */
var EV_DAY = '';
function evDayFor(e){ return EV_DAY && e.date <= EV_DAY && (e.dateTo || e.date) >= EV_DAY ? EV_DAY : ''; }
/* a travel order that covers only part of a multi-day event: which days, e.g. "Nov 19 only" */
function toPartOf(t, e){
  var a = t.dateFrom > e.date ? t.dateFrom : e.date, b = t.dateTo < (e.dateTo || e.date) ? t.dateTo : (e.dateTo || e.date);
  if (a === e.date && b === (e.dateTo || e.date)) return '';
  var f = function(d){ return fDate(d, { month: 'short', day: 'numeric' }); };
  return a === b ? f(a) + ' only' : f(a) + '–' + f(b) + ' only';
}
function evPeople(e, day){
  if (evKind(e) === 'tasking') return (e.assigned || []).filter(function(u){ return !day || assignedOn(e, u, day); }).filter(function(u){ return !(day && dayOffOn(u, day, true)); })
    .map(function(u){ var x = userOf(u); return { name: x ? x.name : u, u: u, st: '', part: day ? '' : assignPart(e, u) }; });
  var out = [], seen = {}, e2 = e.dateTo || e.date;
  evLinked(e).forEach(function(t){
    if (day && !(t.dateFrom <= day && t.dateTo >= day)) return;          // their travel order does not cover this day
    if (t.dateTo < e.date || t.dateFrom > e2) return;                     // or any day of the event
    (t.names || []).forEach(function(n, i){ if (seen[n]) return;
    var u = (t.usernames || [])[i] || ((S.users.filter(function(x){ return sameName(x.name, n); })[0]) || {}).username || '';
    // on a day off on that day (or on every day their order covers): not dispatched
    if (day ? (u && dayOffOn(u, day, true)) : evOffAll(u, t, e)) return;
    seen[n] = 1;
    out.push({ name: dispName(n), u: u, st: t.status === 'Prepared' ? 'Prepared' : 'To prepare', part: day ? '' : toPartOf(t, e) }); }); });
  evUnfiled(e, day).forEach(function(u){ var x = userOf(u); out.push({ name: x ? x.name : u, u: u, st: 'Assigned', part: day ? '' : assignPart(e, u) }); });
  return out;
}
function evMine(e, u, d){ return evKind(e) === 'tasking' ? assignedOn(e, u, d) && !(d && dayOffOn(u, d, true)) : evPeople(e, d).some(function(p){ return p.u === u; }); }
function evTime(h){ var p = String(h).split(':'), n = Number(p[0]); return (n % 12 || 12) + ':' + p[1] + ' ' + (n < 12 ? 'AM' : 'PM'); }
function evTimes(e){ return e.time ? evTime(e.time) + (e.timeEnd ? ' to ' + evTime(e.timeEnd) : '') : (e.timeEnd ? 'Until ' + evTime(e.timeEnd) : ''); }
function evDates(e){
  var o = { weekday:'long', month:'long', day:'numeric', year:'numeric' };
  if (!e.dateTo || e.dateTo === e.date) return fDate(e.date, o);
  return fDate(e.date, { weekday:'short', month:'short', day:'numeric' }) + ' to ' + fDate(e.dateTo, { weekday:'short', month:'short', day:'numeric', year:'numeric' }) + ' (' + (dayDiff(e.dateTo, e.date) + 1) + ' days)';
}
function evShort(e){ return e.dateTo && e.dateTo !== e.date ? fRange(e.date, e.dateTo, { month:'short', day:'numeric' }) : fDate(e.date, { weekday:'short', month:'short', day:'numeric' }); }
function evRelText(e){ var td = today(); if (e.dateTo < td) return 'past'; if (e.date <= td) return e.date === td ? 'today' : 'happening now'; var n = dayDiff(e.date, td); return n === 1 ? 'tomorrow' : n < 14 ? 'in ' + n + ' days' : 'in ' + Math.round(n / 7) + ' weeks'; }
function evSort(a, b){ return a.date !== b.date ? (a.date < b.date ? -1 : 1) : (a.time || '') !== (b.time || '') ? ((a.time || '') < (b.time || '') ? -1 : 1) : (a.title < b.title ? -1 : 1); }
function evNeedsText(e){ return (e.needs || []).map(function(n){ return n === 'Other' && e.needOther ? 'Other: ' + e.needOther : n; }); }
function evLinkHtml(t){
  if (!t.eventId) return '';
  var e = S.events.filter(function(x){ return x.id === t.eventId; })[0];
  return '<input type="hidden" name="eventId" value="' + esc(t.eventId) + '">' + (e ? '<div class="info-note">' + ic('megaphone') + '<span>For the event <b>' + esc(e.title) + '</b> · ' + esc(e.venue) + ' · ' + esc(evDates(e)) + (evNeedsText(e).length ? '<br>Needed: ' + esc(evNeedsText(e).join(', ')) : '') + '</span></div>' : '');
}
function evChip(t){ var e = t.eventId && S.events.filter(function(x){ return x.id === t.eventId; })[0]; return e ? '<button type="button" class="pill off evlink" data-act="evPick" data-id="' + esc(e.id) + '" title="Open this event">' + ic('megaphone') + esc(e.title) + '</button>' : ''; }
/* "Cancel this event?" in the app's own pop-up (it replaces the day pop-up; Keep event goes back to it). */
function evCancelAsk(id){
  var e = S.events.filter(function(x){ return x.id === id; })[0]; if (!e) return;
  modal('Cancel this event?', '<p style="margin:0"><b>' + esc(e.title) + '</b> · ' + fDate(e.date) + '</p><p class="hint" style="margin:8px 0 0">Travel orders already filed for it stay as they are.</p>',
    '<button type="button" class="btn btn-ghost" data-act="evBack">Keep event</button><button type="button" class="btn btn-danger" data-act="evCancelYes" data-id="' + esc(e.id) + '">' + ic('x') + 'Cancel event</button>');
}
/* ---------- duplicate events ----------
   Two events are likely the same when their names share most of their meaningful words (common words, years
   and "to cover / to document" are ignored; short forms like PB or SP are expanded) and their dates overlap or
   are a day or two apart. A matching place and time make it more likely. Pairs marked "not the same" are left alone. */
var DUP_STOP = {};
('the a an of and or to for in on at by with from into ng sa mga at ang para kay ni ng event events activity activities ' +
 'cover covering coverage document documentation documenting livestream livestreaming emcee hosting serve photo video ' +
 'pio camarines norte camnorte daet capitol province provincial office').split(' ').forEach(function(w){ DUP_STOP[w] = 1; });
var DUP_SYN = { pb: 'board', sp: 'sangguniang panlalawigan', sb: 'sangguniang bayan', gov: 'governor', vgov: 'vice governor', vg: 'vice governor',
  mtg: 'meeting', mtng: 'meeting', conf: 'conference', sem: 'seminar', orient: 'orientation', ceremony: 'ceremony', ceremonies: 'ceremony',
  '1st': 'first', '2nd': 'second', '3rd': 'third', '4th': 'fourth', '5th': 'fifth', bday: 'birthday', anniv: 'anniversary', dept: 'department',
  doj: 'department justice', dilg: 'interior local government', deped: 'education', dswd: 'social welfare development', doh: 'health',
  dti: 'trade industry', da: 'agriculture', denr: 'environment natural resource', dict: 'information communication technology',
  pnp: 'police', bfp: 'fire protection', lgu: 'local government', ched: 'higher education', tesda: 'technical skill' };
function dupWords(str){
  var out = {}, n = 0;
  String(str || '').toLowerCase().replace(/[^a-z0-9ñ]+/g, ' ').split(' ').forEach(function(w){
    (DUP_SYN[w] || w).split(' ').forEach(function(x){
      if (x.length < 2 || DUP_STOP[x] || /^(19|20)\d\d$/.test(x)) return;
      if (x.length > 4 && /s$/.test(x) && !/ss$/.test(x)) x = x.slice(0, -1);
      if (!out[x]){ out[x] = 1; n++; } }); });
  out._n = n; return out;
}
function dupSim(a, b){
  var A = dupWords(a), B = dupWords(b); if (!A._n || !B._n) return 0;
  var inter = 0; for (var k in A) if (k !== '_n' && B[k]) inter++;
  var jac = inter / (A._n + B._n - inter), cont = inter / Math.min(A._n, B._n);
  return Math.max(jac, cont * (Math.min(A._n, B._n) >= 2 ? 0.9 : 0.7));   // "Media Appreciation Day" inside a longer name still counts
}
function dupDateSim(a, b){
  var a2 = a.dateTo || a.date, b2 = b.dateTo || b.date, gap = a.date > b2 ? dayDiff(a.date, b2) : b.date > a2 ? dayDiff(b.date, a2) : 0;
  return gap <= 0 ? 1 : gap === 1 ? 0.6 : gap === 2 ? 0.3 : 0;
}
function evDupScore(a, b){
  if (!a.date || !b.date) return 0;
  var d = dupDateSim(a, b); if (!d) return 0;
  var t = dupSim(a.title, b.title); if (t < 0.34) return 0;
  var v = a.venue && b.venue ? dupSim(a.venue, b.venue) : 0.5, sc = t * 0.6 + d * 0.25 + v * 0.15;
  if (a.time && b.time && Math.abs(parseInt(a.time) * 60 + parseInt(a.time.slice(3)) - parseInt(b.time) * 60 - parseInt(b.time.slice(3))) > 180) sc *= 0.85;
  return Math.round(sc * 100) / 100;
}
function notDupPair(a, b){ return (a.notDup || []).indexOf(b.id) >= 0 || (b.notDup || []).indexOf(a.id) >= 0; }
/* events that look like e (e may be an unsaved form), best match first */
function evDupes(e, min){
  return S.events.filter(function(x){ return x.id !== e.id && x.status !== 'Cancelled' && !notDupPair(e, x); })
    .map(function(x){ return { e: x, s: evDupScore(e, x) }; }).filter(function(m){ return m.s >= (min || 0.55); })
    .sort(function(a, b){ return b.s - a.s; });
}
function dupLikely(sc){ return sc >= 0.75 ? 'Very likely the same' : 'Possibly the same'; }
/* pairs among recent and upcoming events (from two weeks ago on) */
function dupPairs(){
  var from = addDays(today(), -14), evs = S.events.filter(function(e){ return e.status !== 'Cancelled' && (e.dateTo || e.date) >= from; }).sort(evSort), out = [];
  for (var i = 0; i < evs.length; i++) for (var j = i + 1; j < evs.length; j++){
    if (notDupPair(evs[i], evs[j])) continue; var sc = evDupScore(evs[i], evs[j]); if (sc >= 0.55) out.push({ a: evs[i], b: evs[j], s: sc }); }
  return out.sort(function(x, y){ return y.s - x.s; });
}
function dupMini(e){
  var tos = evLinked(e).length + evOffsetTOs(e).length, ppl = evPeople(e).length;
  return '<div class="dup-ev"><b>' + esc(e.title) + '</b><span>' + esc(evDates(e)) + (evTimes(e) ? ' · ' + esc(evTimes(e)) : '') + '</span>' +
    '<span>' + (e.venue ? esc(e.venue) : '<i>No place yet</i>') + '</span>' +
    '<span class="hint">' + (ppl ? ppl + ' ' + (ppl === 1 ? 'person' : 'people') : 'Nobody dispatched') + (tos ? ' · ' + tos + ' travel order' + (tos > 1 ? 's' : '') : '') + ' · added by ' + esc(firstName(e.createdBy) || e.createdBy || '—') + '</span></div>';
}
/* review all likely duplicates: keep one of each pair (the other is merged into it) or mark them as different */
function dupReview(){
  var pairs = dupPairs();
  if (!pairs.length){ if (document.querySelector('#modal .dup-pair, #modal [data-form=evRemove]')) closeModal(); toast('No likely duplicates left'); return; }
  modal('Possible duplicate events',
    '<p class="hint" style="margin:0 0 4px">Keep the right one: the other is removed, and its people and travel orders move to the one you keep.</p>' +
    pairs.map(function(x){
      return '<div class="dup-pair"><div class="dup-top"><span class="pill ' + (x.s >= 0.75 ? 'e-need' : 'e-wait') + '">' + dupLikely(x.s) + ' · ' + Math.round(x.s * 100) + '%</span>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-act="dupNot" data-a="' + esc(x.a.id) + '" data-b="' + esc(x.b.id) + '">Not the same</button></div>' +
        '<div class="dup-two">' + [[x.a, x.b], [x.b, x.a]].map(function(k){ return '<div class="dup-col">' + dupMini(k[0]) +
          '<button type="button" class="btn btn-sm btn-primary" data-act="dupKeep" data-keep="' + esc(k[0].id) + '" data-drop="' + esc(k[1].id) + '">' + ic('check') + 'Keep this one</button></div>'; }).join('') + '</div></div>';
    }).join(''),
    '<button type="button" class="btn btn-ghost" data-act="close">Done</button>');
}
var RM_WHY = [
  ['resched', 'Rescheduled', 'It is moving to another date. The event stays, with its people.'],
  ['cancel', 'Cancelled', 'It will not happen. It stays on the calendar, crossed out.'],
  ['dup', 'Duplicate entry', 'It was added twice. Pick the copy to keep; this one is removed.']];
/* remove an event, always with a reason */
function evRemoveAsk(id, pre){
  var e = S.events.filter(function(x){ return x.id === id; })[0]; if (!e) return;
  var why = RM_WHY.filter(function(r){ return !(r[0] === 'cancel' && e.status === 'Cancelled'); });
  pre = pre && why.some(function(r){ return r[0] === pre; }) ? pre : '';
  var cands = evDupes(e, 0.3).slice(0, 5), near = cands.length ? [] : S.events.filter(function(x){ return x.id !== e.id && x.status !== 'Cancelled' && Math.abs(dayDiff(x.date, e.date)) <= 3; }).sort(evSort).slice(0, 6);
  var pick = function(x, i, sc){ return '<label class="check opt"><input type="radio" name="into" value="' + esc(x.id) + '"' + (i === 0 && sc >= 0.55 ? ' checked' : '') + '><span><b>' + esc(x.title) + '</b><small>' + esc(evShort(x)) + (x.venue ? ' · ' + esc(x.venue) : '') + (sc ? ' · ' + dupLikely(sc).toLowerCase() + ' (' + Math.round(sc * 100) + '%)' : '') + '</small></span></label>'; };
  M = { id: e.id };
  modal('Remove this event?',
    '<div class="sumbox"><b>' + esc(e.title) + '</b><span>' + esc([evDates(e), e.venue].filter(Boolean).join(' · ')) + '</span></div>' +
    '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="label" style="margin-bottom:6px">Why?</legend>' +
      why.map(function(r){ return '<label class="check opt"><input type="radio" name="why" value="' + r[0] + '"' + (pre === r[0] ? ' checked' : '') + ' required><span><b>' + r[1] + '</b><small>' + r[2] + '</small></span></label>'; }).join('') + '</fieldset>' +
    '<div class="rm-part" data-for="resched"' + (pre === 'resched' ? '' : ' hidden') + '><div class="two"><div class="field"><label for="rmD1">New date</label><input class="input" id="rmD1" name="date" type="date" value="' + esc(e.date) + '"></div>' +
      '<div class="field"><label for="rmD2">Until <span class="hint">(if more than one day)</span></label><input class="input" id="rmD2" name="dateTo" type="date" value="' + (e.dateTo && e.dateTo !== e.date ? esc(e.dateTo) : '') + '"></div></div>' +
      '<p class="hint" style="margin:0 0 8px">Travel orders already made for it keep their dates. Update them if they need to change.</p></div>' +
    '<div class="rm-part" data-for="dup"' + (pre === 'dup' ? '' : ' hidden') + '><fieldset class="field" style="border:0;padding:0;margin:0"><legend class="label" style="margin-bottom:6px">Keep which event?</legend>' +
      (cands.length ? cands.map(function(m, i){ return pick(m.e, i, m.s); }).join('') : near.map(function(x, i){ return pick(x, i, 0); }).join('') + (near.length ? '' : '<p class="hint" style="margin:0 0 6px">No similar events found nearby.</p>')) +
      '<label class="check opt"><input type="radio" name="into" value="__none"' + (cands.length && cands[0].s >= 0.55 ? '' : ' checked') + '><span><b>None of these</b><small>Just remove this entry.</small></span></label>' +
      ((evLinked(e).length + evOffsetTOs(e).length + (e.assigned || []).length) ? '<p class="hint" style="margin:6px 0 0">Its people and travel orders move to the event you keep.</p>' : '') + '</fieldset></div>' +
    (function(){ var laterN = e.seriesId ? S.events.filter(function(x){ return x.seriesId === e.seriesId && x.id !== e.id && x.status !== 'Cancelled' && x.date >= e.date; }).length : 0;
      return laterN ? '<label class="check rm-part" data-for="cancel"' + (pre === 'cancel' ? '' : ' hidden') + '><input type="checkbox" name="allSeries" value="1"><span>Also cancel the ' + laterN + ' following recurring date' + (laterN === 1 ? '' : 's') + '</span></label>' : ''; })() +
    '<div class="field rm-part" data-for="resched cancel dup"' + (pre ? '' : ' hidden') + '><label for="rmN">Note <span class="hint">(optional)</span></label><input class="input" id="rmN" name="note" maxlength="200" placeholder="e.g. moved by the organizer, per letter"></div>',
    '<button type="button" class="btn btn-ghost" data-act="evBack">Keep event</button><button class="btn btn-danger" type="submit" id="rmGo">' + rmLabel(pre) + '</button>', 'evRemove');
}
function rmLabel(w){ return w === 'resched' ? ic('month') + 'Move event' : w === 'dup' ? ic('trash') + 'Remove duplicate' : w === 'cancel' ? ic('x') + 'Cancel event' : 'Remove event'; }
document.addEventListener('change', function(ev){
  var f = ev.target.closest && ev.target.closest('form[data-form="evRemove"]'); if (!f || ev.target.name !== 'why') return;
  var w = ev.target.value;
  f.querySelectorAll('.rm-part').forEach(function(x){ x.hidden = x.dataset.for.split(' ').indexOf(w) < 0; });
  var go = document.getElementById('rmGo'); if (go){ go.innerHTML = rmLabel(w); go.className = 'btn ' + (w === 'resched' ? 'btn-primary' : 'btn-danger'); }
});
/* the event form warns while you type when the event looks like one already on the calendar */
var dupT = null;
document.addEventListener('input', function(ev){
  var f = ev.target.closest && ev.target.closest('form[data-form="saveEvent"]'); if (!f || ['title', 'venue', 'date', 'dateTo', 'time'].indexOf(ev.target.name) < 0) return;
  clearTimeout(dupT); dupT = setTimeout(function(){ evFormDupes(f); }, 250);
});
function evFormDupes(f){
  var box = f.querySelector('#evDup'); if (!box) return;
  var g = function(n){ var x = f.querySelector('[name="' + n + '"]'); return x ? x.value : ''; };
  var cand = { id: g('id'), title: g('title'), venue: g('venue'), date: g('date'), dateTo: g('dateTo') || g('date'), time: g('time') };
  var cur = S.events.filter(function(x){ return x.id === cand.id; })[0]; if (cur) cand.notDup = cur.notDup;
  var m = String(cand.title).trim().length >= 3 ? evDupes(cand, 0.55).slice(0, 3) : [];
  var was = box.dataset.ids || '', ids = m.map(function(x){ return x.e.id; }).join(',');
  if (ids === was) return;
  box.dataset.ids = ids; box.hidden = !m.length;
  var strong = !cand.id && m.some(function(x){ return x.s >= 0.75; });
  box.innerHTML = m.length ? '<div class="dup-h">' + ic('flag') + '<b>Is this already on the calendar?</b></div>' +
    m.map(function(x){ return '<div class="dup-row"><span><b>' + esc(x.e.title) + '</b><small>' + esc(evShort(x.e)) + (x.e.venue ? ' · ' + esc(x.e.venue) : '') + ' · ' + dupLikely(x.s).toLowerCase() + ' (' + Math.round(x.s * 100) + '%)</small></span>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-act="dupOpen" data-id="' + esc(x.e.id) + '">Open it</button></div>'; }).join('') +
    '<input type="hidden" name="notDupIds" value="' + esc(ids) + '">' +
    (strong ? '<label class="check" style="margin-top:8px"><input type="checkbox" name="notDupOk" required>It’s a different event. Add it anyway.</label>' : '') : '';
  if (m.length && !lessMotion()) settle(box.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: MOTION.inMs, easing: MOTION.easeOut }), MOTION.inMs);
}
function evBackToDay(){ if (S.pop) dayPop(S.pop); else closeModal(); }
function evDispatch(e, fromEvent){
  var n0 = (e.needs || [])[0] || '', pre = /^Photo|^Video/.test(n0) ? 'To document ' : n0 === 'Livestreaming' ? 'To livestream ' : n0 === 'Emcee or Hosting' ? 'To serve as emcee for ' : 'To cover ';
  // people the division leader assigned are filled in, so the admin only prepares the paper
  var un = evUnfiled(e), names = un.map(function(u){ var x = userOf(u); return x ? x.name.toUpperCase() : ''; }).filter(Boolean);
  // people going only some days: the travel order covers just those days
  var dd = []; un.forEach(function(u){ evDays(e).forEach(function(d){ if (assignedOn(e, u, d) && dd.indexOf(d) < 0) dd.push(d); }); }); dd.sort();
  var d1 = dd[0] || e.date, d2 = dd[dd.length - 1] || e.dateTo || e.date;
  toModal('', { event: pre + e.title, destination: e.venue, municipality: e.municipality || (typeof muniOf === 'function' ? muniOf(e) : ''), dateFrom: d1, dateTo: d2 !== d1 ? d2 : '', eventId: e.id, names: names, fromEvent: !!fromEvent });
}
function evPrompt(e, count){
  var tasking = evKind(e) === 'tasking', multi = count && count > 1;
  modal(multi ? 'Recurring events added' : 'Event added', '<div class="sumbox"><b>' + esc(e.title) + '</b><span>' + esc(e.venue) + ' · ' + esc(evDates(e)) + '</span></div>' +
    '<div class="field"><span class="label">What is needed</span><div>' + esc(evNeedsText(e).join(', ') || 'Not specified yet') + '</div></div>' +
    '<p style="margin:0">' + (multi ? 'Created ' + count + ' recurring dates. Assign people for the first date below, or open any other date on the calendar.' : 'Nobody is dispatched yet. ' + (tasking ? 'Assign the people who will cover it so it shows on their dashboards.' : 'Prepare the travel order now so the event is covered.') + (e.status === 'Pending' ? ' An admin still needs to confirm the event.' : '')) + '</p>',
    '<button type="button" class="btn btn-ghost" data-act="close">Later</button>' + (tasking || isLeader() ? (canSched() ? '<button type="button" class="btn btn-primary" data-act="evAssign" data-id="' + e.id + '">' + ic('users') + 'Assign people</button>' : '') : '<button type="button" class="btn btn-primary" data-act="evDispatch" data-id="' + e.id + '">' + ic('route') + 'Prepare travel order</button>'));
}
function evFlowTO(f){
  if (!f || M.evIsEdit || !canFileTO()) return false;
  var rk = f.querySelector('input[name="kind"]:checked'), rep = f.querySelector('#evRep');
  return (!rk || rk.value === 'travel') && !(rep && rep.value);
}
function evModal(id){
  var e = S.events.filter(function(x){ return x.id === id; })[0] || { title: '', venue: '', date: S.selDay || today(), dateTo: '', time: '', timeEnd: '', kind: 'travel', requester: '', contact: '', needs: [], needOther: '', note: '' }, adm = isAdmin();
  var kinds = [['travel', 'Travel order', 'Outside the Capitol'], ['tasking', 'Dispatch order', 'Within the Capitol and office hours']];
  M = { evStep: 1, evIsEdit: !!e.id };
  var evSteps = ['Event & Date', 'Coverage', 'Details'];
  var flow0 = !e.id && canFileTO() && evKind(e) === 'travel';
  var stepper = '<div class="to-steps" role="navigation" aria-label="Event steps"><div class="to-steps-h"><b id="evStepLbl">Step 1 of ' + (flow0 ? 4 : 3) + '</b><small id="evStepSub">' + evSteps[0] + '</small></div><div class="to-prog"><i id="evProgFill" style="width:' + (flow0 ? '25%' : '33.3%') + '"></i></div><div class="to-step-row' + (flow0 ? ' s4' : '') + '">' +
    evSteps.map(function(lb, idx){ var n = idx + 1; return '<button type="button" class="to-step" data-act="evStepJump" data-s="' + n + '"' + (n === 1 ? ' aria-current="step"' : '') + '><span class="to-snum">' + n + '</span><span>' + lb + '</span></button>'; }).join('') +
    '<span class="to-step is-next" id="evStep4" aria-hidden="true"' + (flow0 ? '' : ' hidden') + '><span class="to-snum">4</span><span>Travel Order</span></span>' +
    '</div></div>';
  var evMuni = typeof muniOf === 'function' ? muniOf(e) : (e.municipality || ''), evVenue = String(e.venue || '');
  if (evMuni && evMuni !== 'Outside Camarines Norte'){
    evVenue = evVenue.replace(new RegExp(',?\\s*' + evMuni.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(,?\\s*Camarines Norte)?$', 'i'), '').trim();
    if (evVenue.toLowerCase() === evMuni.toLowerCase()) evVenue = '';
  }
  var evMOpts = '<option value="">Pick municipality…</option>' + (typeof CN_MUNIS !== 'undefined' ? CN_MUNIS : []).map(function(m){ return '<option value="' + esc(m) + '"' + (evMuni === m ? ' selected' : '') + '>' + esc(m === 'Outside Camarines Norte' ? 'Others (Outside Camarines Norte)' : m) + '</option>'; }).join('');
  var s1 = '<div class="to-pane" data-step="1">' +
    '<div class="field"><label for="evt">Event name</label><input class="input" id="evt" name="title" maxlength="160" value="' + esc(e.title) + '" placeholder="e.g. Provincial Board regular session"></div><div class="dupwarn" id="evDup" hidden></div>' +
    '<div class="two"><div class="field"><label for="evmuni">Municipality <span class="hint">(optional)</span></label><select class="input" id="evmuni" name="municipality">' + evMOpts + '</select></div><div class="field"><label for="evv" id="evvLbl">Venue / Barangay <span class="hint">(optional)</span></label><input class="input" id="evv" name="venue" maxlength="160" value="' + esc(evVenue) + '" placeholder="' + (evMuni === 'Outside Camarines Norte' ? 'City, province, or venue outside Camarines Norte' : 'e.g. Capitol Gym or Brgy. Gubat') + '"></div></div>' +
    '<div class="two"><div class="field"><label for="evd1">When</label><input class="input" id="evd1" name="date" type="date" value="' + esc(e.date) + '"></div><div class="field"><label for="evd2">Until when <span class="hint">(if more than one day)</span></label><input class="input" id="evd2" name="dateTo" type="date" value="' + (e.dateTo && e.dateTo !== e.date ? esc(e.dateTo) : '') + '"></div></div>' +
    (!e.id ? '<div class="two"><div class="field"><label for="evRep">Repeat</label><select class="input" id="evRep" name="repeat"><option value="">Does not repeat</option><option value="weekly">Weekly</option><option value="biweekly">Every 2 weeks</option><option value="monthly">Monthly</option></select></div><div class="field" id="evRepNWrap" hidden><label for="evRepN">Times</label><input class="input num" id="evRepN" name="repeatN" type="number" min="2" max="12" value="4"></div></div><p class="hint" id="evRepHint" style="margin:-4px 0 10px" hidden></p>' : '') +
    '<div class="field"><label for="evtm">Time of the event</label><input class="input" id="evtm" name="time" type="time" value="' + esc(e.time || '') + '"><input type="hidden" name="timeEnd" value="' + esc(e.timeEnd || '') + '"></div></div>';
  var s2 = '<div class="to-pane" data-step="2" hidden>' +
    '<fieldset class="field" style="border:0;padding:0;margin:0 0 12px"><legend class="label" style="margin-bottom:6px">How will staff be sent?</legend><div class="seg">' + kinds.map(function(o, i){ return '<input type="radio" name="kind" id="evk' + i + '" value="' + o[0] + '"' + (evKind(e) === o[0] ? ' checked' : '') + '><label for="evk' + i + '"><b>' + o[1] + '</b><small>' + o[2] + '</small></label>'; }).join('') + '</div></fieldset>' +
    '<fieldset class="field" style="border:0;padding:0;margin:0 0 12px"><legend class="label" style="margin-bottom:6px">What is needed?</legend><div style="display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">' + EV_NEEDS.map(function(n){ return '<label class="check" style="padding:10px 12px"><input type="checkbox" name="need" value="' + esc(n) + '"' + ((e.needs || []).indexOf(n) >= 0 ? ' checked' : '') + '><span>' + esc(n) + '</span></label>'; }).join('') + '</div><input class="input" name="needOther" maxlength="120" value="' + esc(e.needOther || '') + '" placeholder="If Other, what is needed?" aria-label="Other, what is needed" style="margin-top:8px"></fieldset></div>';
  var s3 = '<div class="to-pane" data-step="3" hidden>' +
    '<div class="field"><label for="evr">Requested by <span class="hint">(optional)</span></label><input class="input" id="evr" name="requester" maxlength="120" value="' + esc(e.requester || '') + '" placeholder="Office or group on the request letter"></div>' +
    '<div class="field"><label for="evn">Notes <span class="hint">(optional)</span></label><textarea class="input" id="evn" name="note" maxlength="400" rows="2">' + esc(e.note || '') + '</textarea></div>' +
    '<div class="field"><label for="evc">Contact person <span class="hint">(optional)</span></label><input class="input" id="evc" name="contact" maxlength="120" value="' + esc(e.contact || '') + '" placeholder="Name and number"></div>' +
    '<div class="info-note">' + ic('shield') + '<span>' + (adm ? 'Events you add are confirmed right away.' : 'An admin confirms the event. Editing a confirmed event asks for confirmation again.') + '</span></div></div>';
  modal(e.id ? 'Edit event' : 'Add an event',
    '<input type="hidden" name="id" value="' + esc(e.id || '') + '">' + stepper + s1 + s2 + s3,
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button>' +
    '<button type="button" class="btn btn-ghost" data-act="evStepPrev" id="evBtnPrev" hidden>Back</button>' +
    '<button type="button" class="btn btn-ghost" data-act="evSaveOnly" id="evBtnOnly" hidden>Save only</button>' +
    '<button type="button" class="btn btn-primary" data-act="evStepNext" id="evBtnNext">Next</button>' +
    '<button class="btn btn-primary" type="submit" id="evBtnSubmit" hidden>' + (e.id ? 'Save event' : 'Add event') + '</button>', 'saveEvent');
  var ef = document.querySelector('#modal form[data-form="saveEvent"]'); if (ef){ evFormDupes(ef);
    var repSel = ef.querySelector('#evRep'), repN = ef.querySelector('#evRepN'), repW = ef.querySelector('#evRepNWrap'), repH = ef.querySelector('#evRepHint'), d1i = ef.querySelector('#evd1');
    var repSync = function(){
      if (!repSel) return; var r = repSel.value;
      if (repW) repW.hidden = !r;
      evStepGo(M.evStep || 1, true);
      if (!repH) return;
      if (!r || !d1i || !d1i.value){ repH.hidden = true; repH.textContent = ''; return; }
      var n = Math.max(2, Math.min(12, Number(repN && repN.value) || 4)), dates = [];
      for (var i = 0; i < n; i++){
        if (r === 'weekly') dates.push(addDays(d1i.value, i * 7));
        else if (r === 'biweekly') dates.push(addDays(d1i.value, i * 14));
        else { var dt = pd(d1i.value), day = dt.getDate(); dt.setDate(1); dt.setMonth(dt.getMonth() + i); var md = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate(); dt.setDate(Math.min(day, md)); dates.push(ymd(dt)); }
      }
      repH.hidden = false; repH.textContent = 'Creates ' + n + ' events: ' + dates.slice(0, 4).map(function(x){ return fDate(x, { month: 'short', day: 'numeric' }); }).join(', ') + (dates.length > 4 ? ' … ' + fDate(dates[dates.length - 1], { month: 'short', day: 'numeric' }) : '');
    };
    if (repSel){ repSel.addEventListener('change', repSync); if (repN) repN.addEventListener('input', repSync); if (d1i) d1i.addEventListener('change', repSync); }
    var evMuniSel = ef.querySelector('#evmuni'), evVIn = ef.querySelector('#evv');
    if (evMuniSel && evVIn) evMuniSel.addEventListener('change', function(){ evVIn.placeholder = evMuniSel.value === 'Outside Camarines Norte' ? 'City, province, or venue outside Camarines Norte' : 'e.g. Capitol Gym or Brgy. Gubat'; });
    ef.querySelectorAll('input[name="kind"]').forEach(function(rk){ rk.addEventListener('change', function(){ evStepGo(M.evStep || 1, true); }); });
  }
}
function evStepGo(n, force){
  var f = document.querySelector('#modal form[data-form="saveEvent"]'); if (!f) return;
  var err = document.getElementById('merr'); if (err) err.textContent = '';
  if (!force && n > (M.evStep || 1) && n >= 2){
    var tt = ((f.querySelector('#evt') || {}).value || '').trim(), d1 = (f.querySelector('#evd1') || {}).value, d2 = (f.querySelector('#evd2') || {}).value;
    var dupCb = f.querySelector('#evDup input[name=notDupOk]');
    if (tt.length < 3){ evStepGo(1, true); if (err) err.textContent = 'Write the event name.'; var ti = f.querySelector('#evt'); if (ti) ti.focus(); return; }
    if (!d1){ evStepGo(1, true); if (err) err.textContent = 'Pick the event date.'; return; }
    if (d2 && d2 < d1){ evStepGo(1, true); if (err) err.textContent = 'The end date is before the start date.'; return; }
    var evMu = (f.querySelector('#evmuni') || {}).value || '', evVn = ((f.querySelector('#evv') || {}).value || '').trim();
    if (evMu === 'Outside Camarines Norte' && !evVn){ evStepGo(1, true); if (err) err.textContent = 'Enter the city or venue outside Camarines Norte.'; var evVi = f.querySelector('#evv'); if (evVi) evVi.focus(); return; }
    var rep = f.querySelector('#evRep'), repN = f.querySelector('#evRepN');
    if (rep && rep.value && repN){ var rn = Number(repN.value); if (!rn || rn < 2 || rn > 12){ evStepGo(1, true); if (err) err.textContent = 'Repeat times must be between 2 and 12.'; repN.focus(); return; } }
    if (dupCb && !dupCb.checked){ evStepGo(1, true); if (err) err.textContent = 'Tick “It’s a different event” above to continue.'; dupCb.focus(); return; }
  }
  M.evStep = Math.max(1, Math.min(3, n));
  var flow = evFlowTO(f), tot = flow ? 4 : 3;
  f.querySelectorAll('.to-pane').forEach(function(p){ p.hidden = +p.dataset.step !== M.evStep; });
  f.querySelectorAll('.to-step[data-s]').forEach(function(b){ var s = +b.dataset.s; if (s === M.evStep) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('is-done', s < M.evStep); var sn = b.querySelector('.to-snum'); if (sn) sn.textContent = s < M.evStep ? '✓' : String(s); });
  var s4 = document.getElementById('evStep4'), sRow = f.querySelector('.to-step-row');
  if (s4) s4.hidden = !flow; if (sRow) sRow.classList.toggle('s4', flow);
  var lbl = document.getElementById('evStepLbl'), sub = document.getElementById('evStepSub');
  if (lbl) lbl.textContent = 'Step ' + M.evStep + ' of ' + tot;
  if (sub) sub.textContent = ['Event & Date', 'Coverage', 'Details'][M.evStep - 1];
  var fill = document.getElementById('evProgFill'); if (fill) fill.style.width = (M.evStep / tot * 100) + '%';
  var bPrev = document.getElementById('evBtnPrev'), bOnly = document.getElementById('evBtnOnly'), bNext = document.getElementById('evBtnNext'), bSub = document.getElementById('evBtnSubmit');
  if (bPrev) bPrev.hidden = M.evStep === 1;
  if (bOnly) bOnly.hidden = !(M.evStep === 3 && flow);
  if (bNext) bNext.hidden = M.evStep === 3;
  if (bSub){ bSub.hidden = M.evStep !== 3; bSub.textContent = M.evIsEdit ? 'Save event' : (flow ? 'Continue to Travel Order' : 'Add event'); }
}
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="evStepNext"],[data-act="evStepPrev"],[data-act="evStepJump"],[data-act="evSaveOnly"]'); if (!t) return;
  var a = t.dataset.act;
  if (a === 'evStepNext') return evStepGo((M.evStep || 1) + 1);
  if (a === 'evStepPrev') return evStepGo((M.evStep || 1) - 1, true);
  if (a === 'evStepJump') return evStepGo(+t.dataset.s, +t.dataset.s < (M.evStep || 1));
  if (a === 'evSaveOnly'){ var f = document.querySelector('#modal form[data-form="saveEvent"]'); M.evSaveOnly = true; if (f && f.requestSubmit) f.requestSubmit(); else if (f) f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); }
});
document.addEventListener('submit', function(ev){
  var f = ev.target && ev.target.closest && ev.target.closest('form[data-form="saveEvent"]');
  if (!f || (M.evStep || 1) >= 3) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  evStepGo((M.evStep || 1) + 1);
}, true);
function assignModal(id){
  var e = S.events.filter(function(x){ return x.id === id; })[0]; if (!e) return;
  M = { id: id };
  var cur = e.assigned || [], staff = S.users.filter(function(u){ return u.active; }), seen = {};
  var group = function(title, us){ return us.length ? '<div class="dsec">' + esc(title) + '</div><div style="display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">' + us.map(function(u){ var s = statusOn(u.username, e.date); return '<label class="check" style="padding:10px 12px"><input type="checkbox" name="user" value="' + esc(u.username) + '"' + (cur.indexOf(u.username) >= 0 ? ' checked' : '') + '><span>' + esc(u.name) + (s ? ' <small class="hint">' + esc(KIND[s.kind][0]) + '</small>' : '') + '</span></label>'; }).join('') + '</div>' : ''; };
  var body = '<div class="sumbox"><b>' + esc(e.title) + '</b><span>' + esc(evDates(e)) + (evTimes(e) ? ' · ' + esc(evTimes(e)) : '') + ' · ' + esc(e.venue) + '</span></div>' +
    S.divisions.map(function(d){ var us = staff.filter(function(u){ return u.division === d.id; }); us.forEach(function(u){ seen[u.username] = 1; }); return group(d.short || d.name, us); }).join('') + group('Others', staff.filter(function(u){ return !seen[u.username]; })) +
    '<div class="info-note" style="margin-top:12px">' + ic('megaphone') + '<span>People you assign see this on their dashboard and in Notifications.' + (evKind(e) === 'tasking' ? '' : ' An admin prepares the travel order with them filled in.') + '</span></div>';
  var tasking = evKind(e) === 'tasking';
  modal(tasking ? 'Dispatch order' : 'Assign people', body, '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">' + (tasking ? 'Save dispatch order' : 'Save people') + '</button>', 'assignEvent');
}
function evCard(e){
  var st = evState(e), cs = canSched(), adm = isAdmin(), tasking = evKind(e) === 'tasking', ppl = evPeople(e, evDayFor(e)), mine = evMine(e, S.me.username), ts = evLinked(e);
  var row = function(k, v){ return '<dt>' + k + '</dt><dd>' + v + '</dd>'; };
  var people = ppl.length ? '<div class="pp pbubs">' + ppl.map(function(p){ var ns = evNoShow(e, p), nw = ns.length ? [] : evNoShow(e, p, true), nsOn = nsTargets(e).length > 0; return personBubble(p.u, p.name, { avAct: nsOn ? 'data-act="nsEv" data-id="' + esc(e.id) + '" data-who="' + esc(p.u || p.name) + '"' : '', avLab: (isAdmin() ? 'Mark ' : 'Report ') + p.name + ' as not reporting for work', cls: ns.length ? 'noshow' : nw.length ? 'nswait' : p.st === 'To prepare' || p.st === 'Assigned' ? 'wait' : p.st ? 'ok' : '', sub: ns.length ? esc('Did not report · ' + nsDays(ns)) + nsUndoBtns(e, p) : esc(nw.length ? 'Reported absent · waiting' : [p.st, p.part].filter(Boolean).join(' · ')), tip: ns.length ? 'Did not report for work: ' + nsDays(ns) : nw.length ? 'Reported as not reporting for work (' + nsDays(nw) + '). An admin has not confirmed it yet.' : [p.st, p.part].filter(Boolean).join(' · ') }); }).join('') + '</div>' : (e.status === 'Cancelled' ? '<span class="hint">None</span>' : st === 'dayoff' ? '<span class="hint">No one needed: this event only carries a day-off travel order</span>' : '<span class="hint">No one yet</span>');
  // people whose day-off travel order names this event: shown apart, never as dispatched
  var offN = []; evOffsetTOs(e).forEach(function(t){ (t.names || []).forEach(function(n){ if (offN.indexOf(n) < 0) offN.push(n); }); });
  if (offN.length) people += '<div class="hint" style="margin-top:6px">' + ic('plane') + ' Day off only, not dispatched: ' + offN.map(function(n){ return linkPerson(nameToUser(n), dispName(n)); }).join(', ') + '</div>';
  var gear = inProd() ? S.inventory.filter(function(i){ return i.eventId === e.id && i.status === 'Out'; }) : [];
  var acts = '';
  if (e.status !== 'Cancelled'){
    if (tasking){ if (cs) acts += '<button type="button" class="btn btn-sm ' + (st === 'need' ? 'btn-primary' : 'btn-ghost') + '" data-act="evAssign" data-id="' + e.id + '">' + ic('users') + (ppl.length ? 'Change dispatch order' : 'Assign people') + '</button>'; }
    // travel events: leaders assign the people; admins (and staff for themselves) prepare the travel order with them filled in
    else if (isLeader()) acts += '<button type="button" class="btn btn-sm ' + (st === 'need' ? 'btn-primary' : 'btn-ghost') + '" data-act="evAssign" data-id="' + e.id + '">' + ic('users') + ((e.assigned || []).length ? 'Change people' : 'Assign people') + '</button>';
    else acts += '<button type="button" class="btn btn-sm ' + (st === 'need' || evUnfiled(e).length ? 'btn-primary' : 'btn-ghost') + '" data-act="evDispatch" data-id="' + e.id + '">' + ic('route') + (evUnfiled(e).length ? 'Prepare travel order for ' + evUnfiled(e).length : ppl.length ? 'Add another travel order' : 'Prepare travel order') + '</button>';
    acts += nsEvBtn(e);
    if (adm && e.status === 'Pending') acts += '<button type="button" class="btn btn-sm btn-ghost" data-act="evConfirm" data-id="' + e.id + '">' + ic('check') + 'Confirm event</button>';
  }
  // each travel order for this event opens directly (dispatch ones first, then day-off ones)
  var allTs = ts.concat(evOffsetTOs(e));
  if (allTs.length) people += '<div class="ev-tos">' + ic('route') + allTs.map(function(t){ return linkTO(t, (isOffsetTO(t) ? 'Day off: ' : '') + sortNames(t.names).map(dispName).slice(0, 2).join(', ') + (t.names.length > 2 ? ' +' + (t.names.length - 2) : '')) + ' ' + toStatusPill(t); }).join('<span class="sep" aria-hidden="true">·</span>') + '</div>';
  if (cs){
    acts += '<button type="button" class="btn btn-sm btn-ghost" data-act="evEdit" data-id="' + e.id + '">' + ic('edit') + 'Edit</button>';
    if (e.status === 'Cancelled' && adm) acts += '<button type="button" class="btn btn-sm btn-ghost" data-act="evReopen" data-id="' + e.id + '">Reopen</button>';
    acts += '<button type="button" class="btn btn-sm btn-ghost btn-rm" data-act="evRemove" data-id="' + e.id + '">' + ic('trash') + 'Remove</button>';
  }
  return '<article class="dcard ' + st + '" data-ev="' + esc(e.id) + '"><h4>' + esc(e.title) + ' <span class="pill e-' + st + '">' + EV_LABEL[st] + '</span>' + (e.status === 'Pending' ? '<span class="pill Pending">Unconfirmed</span>' : '') + (mine ? '<span class="pill Confirmed">You</span>' : '') +
    (cs && e.status !== 'Cancelled' && evDupes(e, 0.55).length ? '<button type="button" class="pill e-wait dup-chip" data-act="dupReview">' + ic('flag') + 'Possible duplicate</button>' : '') + '</h4><dl>' +
    (e.status === 'Cancelled' ? row('Removed', 'Cancelled' + (e.removeNote ? ' · ' + esc(e.removeNote) : '') + (e.updatedBy ? ' <span class="hint">by ' + esc(firstName(e.updatedBy)) + '</span>' : '')) : '') +
    ((e.moves || []).length ? row('Moved', (function(m){ var f = function(x){ return String(x).split(' to ').map(function(d){ return fDate(d, { month: 'short', day: 'numeric' }); }).join('–'); }; return 'From ' + esc(f(m.from)) + ' to ' + esc(f(m.to)) + (m.note ? ' · ' + esc(m.note) : ''); })(e.moves.slice(-1)[0])) :'') +
    // inside a day window the title already says the day and the left column the start time: repeat them only when they add something
    ((!EV_DAY || (e.dateTo || e.date) !== e.date) ? row('Date', esc(evDates(e))) : '') + (evTimes(e) && (!EV_DAY || /[–-]/.test(evTimes(e))) ? row('Time', esc(evTimes(e))) : '') + row('Place', e.venue ? esc(e.venue) : '<span class="pill e-need">Not set yet</span>') +
    row('Sent by', tasking ? 'Dispatch order <span class="hint">(within the Capitol)</span>' : 'Travel order') + row('Dispatched', people) +
    row('Needed', evNeedsText(e).length ? evNeedsText(e).map(function(n){ return '<span class="pill off">' + esc(n) + '</span>'; }).join(' ') : '<span class="hint">Not specified</span>') +
    (e.requester ? row('Requested by', esc(e.requester)) : '') + (e.contact ? row('Contact', esc(e.contact)) : '') + (e.note ? row('Notes', esc(e.note)) : '') +
    (gear.length ? row('Gear', esc(gear.map(function(i){ return i.name; }).join(', '))) : '') +
    (e.status === 'Confirmed' && e.confirmedBy ? row('Confirmed by', esc(firstName(e.confirmedBy))) : '') + '</dl>' +
    (acts ? '<div class="acts-row">' + acts + '</div>' : '') + '</article>';
}
function evLine(e){
  var st = evState(e), mine = evMine(e, S.me.username), soon = st === 'need' && e.date >= today() && dayDiff(e.date, today()) <= 7;
  return '<li class="evr ' + st + '"><button type="button" class="evh" data-act="evPick" data-id="' + e.id + '"><span class="evbar" aria-hidden="true"></span><span class="evm"><b>' + esc(e.title) + '</b><small>' + esc(evShort(e)) + (evTimes(e) ? ' · ' + esc(evTimes(e)) : '') + ' · ' + esc(e.venue) + ' · <span class="' + (soon ? 'evsoon' : '') + '">' + esc(evRelText(e)) + '</span></small></span><span class="pills"><span class="pill e-' + st + '">' + EV_LABEL[st] + '</span>' + (mine ? '<span class="pill Confirmed">You</span>' : '') + (e.status === 'Pending' ? '<span class="pill Pending">Unconfirmed</span>' : '') + '</span><span class="evx">' + ic('right') + '</span></button></li>';
}
function dayPop(k, inPlace){
  if (!inPlace) S.popF = null;          // a freshly opened day shows all its events
  S.pop = k;
  var td = today(), adm = isAdmin(), cs = canSched(), h = holidayOn(k), future = k >= td;
  // events sorted by status: the ones that still need people come first (red, then amber, then green),
  // or ready first, or simply by time
  var popSort = S.popSort || 'need', RANK = popSort === 'ok' ? { ok: 0, wait: 1, need: 2, off: 3 } : { need: 0, wait: 1, ok: 2, off: 3 };
  var evs = S.events.filter(function(e){ return e.date <= k && e.dateTo >= k; }).sort(function(a, b){
    if (popSort !== 'time'){ var r = (RANK[evState(a)] || 0) - (RANK[evState(b)] || 0); if (r) return r; } return evSort(a, b); });
  var cnt = { need: 0, wait: 0, ok: 0 }; evs.forEach(function(e){ var s = evState(e); if (cnt[s] != null) cnt[s]++; });
  // tapping a count shows only those events; tapping it again shows all
  var popF = S.popF && cnt[S.popF] ? S.popF : null, total = evs.length;
  if (popF) evs = evs.filter(function(e){ return evState(e) === popF; });
  var sortBar = total > 1 ? '<div class="popsort"><div class="pop-cnt" role="group" aria-label="Show only">' + [['need', 'Need people'], ['wait', 'Waiting for TO'], ['ok', 'Ready']].filter(function(x){ return cnt[x[0]]; }).map(function(x){ return '<button type="button" class="pcnt" data-act="popF" data-f="' + x[0] + '" aria-pressed="' + (popF === x[0]) + '"><i class="lg b-' + x[0] + '" aria-hidden="true"></i><b>' + cnt[x[0]] + '</b> ' + x[1] + (popF === x[0] ? ic('x') : '') + '</button>'; }).join('') + '</div>' +
    nameToggle() + '<div class="tabs" role="group" aria-label="Sort events">' + [['need', 'Needs people first'], ['ok', 'Ready first'], ['time', 'By time']].map(function(x){ return '<button type="button" data-act="popSort" data-s="' + x[0] + '" aria-pressed="' + (popSort === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div></div>' : '';
  var away = []; S.users.filter(function(u){ return u.active; }).forEach(function(u){ var s = statusOn(u.username, k); if (s) away.push({ u: u, s: s }); });
  var ents = S.entries.filter(function(e){ return e.status !== 'Rejected' && (e.date === k || (e.type === 'USE' && e.date <= k && (typeof dayOffEnd === 'function' ? dayOffEnd(e) : e.date) >= k)) && (adm || e.username === S.me.username); });
  // travel orders without an event on the calendar (they show as violet bars in the month) are listed here too
  var live = {}; S.events.forEach(function(e){ if (e.status !== 'Cancelled') live[e.id] = 1; });
  var trips = activeTOs().filter(function(t){ return t.dateFrom <= k && t.dateTo >= k && !(t.eventId && live[t.eventId]) && !isOffsetTO(t); });
  var tripsHtml = trips.length ? '<div class="dsec">Trips <span class="hint">· ' + trips.length + '</span></div><ul class="list dtrips">' + trips.map(toMini).join('') + '</ul>' : '';
  var body = (h ? '<div class="info-note">' + ic('flag') + '<span>' + esc(h.name) + ' · ' + esc(h.kind) + ' holiday</span></div>' : '') +
    '<div class="dlay"><div class="dmain"><div class="dsec">Events' + (total ? ' <span class="hint">· ' + (popF ? evs.length + ' of ' + total : total) + '</span>' : '') + '</div>' + sortBar + (evs.length ? '<div class="agenda">' + (EV_DAY = k, evs.map(function(e){ return agRow(e, k); }).join('') + (EV_DAY = '')) + '</div>' : '<p class="hint" style="margin:0 0 8px">No events on this day' + (trips.length ? ', only trips.' : '.') + '</p>') + tripsHtml +
    '</div><aside class="dside"><div class="dsec">Out of the office</div>' + (away.length ? '<div class="pp">' + away.map(function(x){ return '<span class="pill st-' + (x.s.kind === 'to' ? 'to' : 'lv') + ' pill-av">' + avatarHtml(x.u, 20) + esc(shortName(x.u) || firstName(x.u.username)) + ' · ' + esc(x.s.kind === 'to' ? 'Travel: ' + x.s.label : x.s.label) + '</span>'; }).join('') + '</div>' : '<p class="hint" style="margin:0">Everyone is in.</p>') +
    (ents.length ? '<div class="dsec">Offsets</div><ul class="list">' + ents.map(function(e){ return entryRow(e, { showName: adm }); }).join('') + '</ul>' : '') + '</aside></div>';
  // one main button; the offset actions for this day sit in a small "More" menu (the ✕ above closes the window)
  var extra = (adm ? '<button type="button" class="btn btn-ghost" data-act="useModal" data-date="' + k + '">' + ic('minus') + 'Record use</button>' : '') +
    (future || isCOS() ? '<button type="button" class="btn btn-ghost" data-act="requestModal" data-date="' + k + '">' + ic('plane') + (isCOS() ? 'Request day off' : 'Use offset') + '</button>' : '') +
    (!future && !isCOS() ? '<button type="button" class="btn btn-ghost" data-act="logOn" data-date="' + k + '">' + ic('plus') + 'Log offset</button>' : '');
  var foot = cs ? '<details class="dmore"><summary class="btn btn-ghost">' + ic('menu') + 'More</summary><div class="dmore-m">' + extra + '</div></details>' +
      '<button type="button" class="btn btn-primary" data-act="evNew" data-d="' + k + '">' + ic('plus') + 'Add event</button>' : extra;
  if (inPlace && document.querySelector('#modal .panel-b')) return popSwap(body);
  modal(fDate(k, { weekday:'long', month:'long', day:'numeric', year:'numeric' }), body, foot);
  var md = document.querySelector('#modal .modal'); if (md) md.classList.add('day-wide');
}
/* change the pop-up's contents without reopening it: cards that stay glide to their new place,
   cards that come back fade in, so sorting and filtering read as a reorder, not a reload */
function agRow(e, k){
  var st = evState(e), t = String(e.time || ''), h = +t.slice(0, 2), m = t.slice(3, 5);
  var time = /^\d\d:\d\d$/.test(t) ? '<b>' + ((h % 12) || 12) + ':' + m + '</b><small>' + (h < 12 ? 'AM' : 'PM') + '</small>' : '<b class="ag-all">All day</b>';
  var e2 = e.dateTo || e.date, n = dayDiff(e2, e.date) + 1, at = dayDiff(k, e.date) + 1;
  return '<div class="ag-row" data-ag="' + esc(e.id) + '"><div class="ag-time ' + st + '">' + time + (n > 1 ? '<small class="ag-day">Day ' + at + ' of ' + n + '</small>' : '') + '<i class="ag-dot" aria-hidden="true"></i></div>' + evCard(e) + '</div>';
}
function popSwap(body){
  var sc = document.querySelector('#modal .panel-b'), old = {}, top = sc.scrollTop;
  sc.querySelectorAll('.ag-row[data-ag]').forEach(function(c){ var r0 = c.getBoundingClientRect(); old[c.dataset.ag] = { t: r0.top, l: r0.left }; });
  var foc = document.activeElement && document.activeElement.closest('#modal [data-act]'), fsel = foc && (foc.dataset.act === 'popF' ? '[data-act="popF"][data-f="' + foc.dataset.f + '"]' : foc.dataset.act === 'popSort' ? '[data-act="popSort"][data-s="' + foc.dataset.s + '"]' : null);
  sc.innerHTML = body + '<p class="error" id="merr" role="alert"></p>'; sc.scrollTop = top;
  var nf = fsel && sc.querySelector(fsel); if (nf) nf.focus({ preventScroll: true });
  if (lessMotion()) return;
  var i = 0, dur = 340;
  sc.querySelectorAll('.ag-row[data-ag]').forEach(function(c){
    var o = old[c.dataset.ag];
    if (o != null){ var r1 = c.getBoundingClientRect(), dy = o.t - r1.top, dx = o.l - r1.left; if (Math.abs(dy) > 1 || Math.abs(dx) > 1) settle(c.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: dur, easing: MOTION.easeOut }), dur); }
    else { var d = Math.min(i++, 6) * 40; settle(c.animate([{ opacity: 0, transform: 'translateY(10px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: MOTION.inMs, delay: d, easing: MOTION.easeOut, fill: 'backwards' }), MOTION.inMs + d); }
  });
}
function refreshPop(){ if (S.pop && document.getElementById('modal') && document.querySelector('#modal .dcard, #modal .dsec')) dayPop(S.pop, true); }
/* sorting in the day pop-up; the choice is remembered on this device */
try { S.popSort = localStorage.getItem('pio_popsort') || 'need'; } catch(e){}
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="popSort"]'); if (!t) return;
  if (t.getAttribute('aria-pressed') === 'true') return;
  S.popSort = t.dataset.s; lSet('pio_popsort', S.popSort); dayPop(S.pop, true); });
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="popF"]'); if (!t) return;
  S.popF = S.popF === t.dataset.f ? null : t.dataset.f; dayPop(S.pop, true); });
function standaloneUpTOs(){
  var td = today(), live = {};
  S.events.forEach(function(e){ if (e.status !== 'Cancelled') live[e.id] = 1; });
  return activeTOs().filter(function(t){ return t.dateTo >= td && !(t.eventId && live[t.eventId]) && !isOffsetTO(t); }).sort(function(a, b){ return a.dateFrom < b.dateFrom ? -1 : a.dateFrom > b.dateFrom ? 1 : 0; });
}
function evTileModal(f){
  var td = today(), up = S.events.filter(function(e){ return e.status !== 'Cancelled' && e.dateTo >= td; }).sort(evSort);
  var list = f === 'upcoming' ? up : up.filter(function(e){ return evState(e) === f; });
  var tos = standaloneUpTOs().filter(function(t){ return f === 'upcoming' ? true : f === 'wait' ? t.status === 'Filed' : f === 'ok' ? t.status === 'Prepared' : false; });
  var html = (list.length ? (tos.length ? '<div class="dsec" style="margin-top:0">Events · ' + list.length + '</div>' : '') + '<ul class="evlist">' + list.map(evLine).join('') + '</ul>' : '') +
    (tos.length ? '<div class="dsec"' + (list.length ? '' : ' style="margin-top:0"') + '>Travel orders · ' + tos.length + '</div><ul class="list">' + tos.map(toMini).join('') + '</ul>' : '');
  modal(f === 'upcoming' ? 'Upcoming on the calendar' : EV_LABEL[f], html || '<p class="hint" style="margin:0">Nothing here right now.</p>', '<button type="button" class="btn btn-ghost" data-act="close">Close</button>');
}
function calItems(mine){
  var me = S.me.username, adm = isAdmin(), items = [], live = {};
  S.events.forEach(function(e){ if (e.status === 'Cancelled') return; live[e.id] = 1; var mm = evMine(e, me); if (mine && !mm) return; var st = evState(e); items.push({ s: e.date, e: e.dateTo, gap: evGaps(e), cls: 'b-' + st, t: e.title, un: e.status === 'Pending', mine: mm, pr: st === 'need' ? 0 : st === 'wait' ? 1 : 2 }); });
  activeTOs().forEach(function(t){ if ((t.eventId && live[t.eventId]) || isOffsetTO(t)) return; var mm = (t.usernames || []).indexOf(me) >= 0; if (mine && !mm) return; items.push({ s: t.dateFrom, e: t.dateTo, cls: 'b-to', t: t.event, mine: mm, pr: 3 }); });
  S.leaves.forEach(function(l){ if (/^ADJ/.test(l.type)) return; var mm = l.username === me; if (mine && !mm) return; items.push({ s: l.dateFrom, e: l.dateTo, cls: 'b-lv', t: (adm && !mm ? firstName(l.username) + ' · ' : '') + leaveName(l.type), mine: mm, pr: 4 }); });
  S.entries.forEach(function(e){ if (e.type !== 'USE' || e.status === 'Rejected') return; var mm = e.username === me; if (mine && !mm) return; items.push({ s: e.date, e: typeof dayOffEnd === 'function' ? dayOffEnd(e) : e.date, cls: 'b-lv', t: (adm && !mm ? firstName(e.username) + ' · ' : '') + 'Day off', un: e.status === 'Pending', mine: mm, pr: 4 }); });
  if (!adm) S.board.forEach(function(b){ if (b.username === me || mine) return; items.push({ s: b.from, e: b.to, cls: 'b-lv', t: firstName(b.username) + ' · ' + (b.kind === 'leave' ? 'On leave' : 'Day off'), pr: 4 }); });
  return items;
}
/* days of a multi-day event that nobody covers, when somebody covers other days of it (null otherwise) */
function evGaps(e){
  var e2 = e.dateTo || e.date; if (e2 === e.date || !(evLinked(e).length || (e.assigned || []).length)) return null;
  var out = [], n = 0; for (var d = e.date; d <= e2 && n < 62; d = addDays(d, 1), n++){ if (!evPeople(e, d).length) out.push(d); }
  return out.length && out.length < n ? out : null;
}
function calWeek(ws, items, m){
  // events per day before "+N more": 6 on desktop and tablet; 8 on phones, where each event is a thin strip.
  // A week is only as tall as its busiest day, so quiet weeks stay compact.
  var narrow = window.innerWidth <= 640, we = addDays(ws, 6), td = today(), MAXL = narrow ? 8 : 6;
  var segs = items.filter(function(it){ return it.e >= ws && it.s <= we; }).map(function(it){ return { it: it, c0: Math.max(0, dayDiff(it.s, ws)), c1: Math.min(6, dayDiff(it.e, ws)), cl: it.s < ws, cr: it.e > we }; });
  segs.sort(function(a, b){ return a.c0 - b.c0 || a.it.pr - b.it.pr || (b.c1 - b.c0) - (a.c1 - a.c0); });
  var ends = []; segs.forEach(function(sg){ var l = 0; while (l < ends.length && ends[l] >= sg.c0) l++; ends[l] = sg.c1; sg.l = l; });
  var more = [0, 0, 0, 0, 0, 0, 0]; segs.forEach(function(sg){ if (sg.l >= MAXL) for (var c = sg.c0; c <= sg.c1; c++) more[c]++; });
  var cells = '';
  for (var c = 0; c < 7; c++){
    var k = addDays(ws, c), d = pd(k), h = holidayOn(k), col = c, names = segs.filter(function(sg){ return sg.c0 <= col && sg.c1 >= col; }).map(function(sg){ return sg.it.t + (sg.it.gap && sg.it.gap.indexOf(k) >= 0 ? ' (no one on this day)' : ''); });
    var cls = 'mc-day' + (d.getMonth() !== m ? ' out' : '') + (h ? ' hol' : '') + (k === td ? ' today' : '');
    var aria = fDate(k, { weekday:'long', month:'long', day:'numeric' }) + (h ? ', ' + h.name : '') + (names.length ? ': ' + names.join('; ') : ', nothing scheduled');
    var tip = names.length ? ' title="' + esc((h ? h.name + '\n' : '') + names.join('\n')) + '"' : (h ? ' title="' + esc(h.name) + '"' : '');
    cells += '<button type="button" class="' + cls + '" data-act="dayPop" data-d="' + k + '" aria-label="' + esc(aria) + '"' + tip + '><span class="mc-n">' + d.getDate() + '</span>' + (h ? '<span class="mc-hl">' + esc(h.name) + '</span>' : '') + (more[c] ? '<span class="mc-more">+' + more[c] + (narrow ? '' : ' more') + '</span>' : '') + '</button>';
  }
  var bars = segs.filter(function(sg){ return sg.l < MAXL; }).map(function(sg){ var it = sg.it; return '<span class="mc-bar ' + it.cls + (it.un ? ' b-un' : '') + (it.mine ? ' b-mine' : '') + (sg.cl ? ' cl' : '') + (sg.cr ? ' cr' : '') + '" style="--c0:' + sg.c0 + ';--c1:' + sg.c1 + ';--l:' + sg.l + ';--il:' + (sg.cl ? 0 : 4) + 'px;--ir:' + (sg.cr ? 0 : 4) + 'px">' + (it.gap ? '<span class="mc-t">' + esc(it.t) + '</span>' : esc(it.t)) + gapMarks(it, sg, ws) + '</span>'; }).join('');
  return '<div class="mc-wk" style="--lanes:' + Math.max(1, Math.min(MAXL, ends.length)) + '"><div class="mc-days">' + cells + '</div><div class="mc-bars" aria-hidden="true">' + bars + '</div></div>';
}
function gapMarks(it, sg, ws){
  if (!it.gap) return ''; var out = '', n = sg.c1 - sg.c0 + 1;
  for (var c = sg.c0; c <= sg.c1; c++){ var d = addDays(ws, c); if (it.gap.indexOf(d) < 0) continue;
    var prevGap = c > sg.c0 && it.gap.indexOf(addDays(ws, c - 1)) >= 0, edge = c > sg.c0 || sg.cl;
    out += '<i class="mc-gap' + (edge && !prevGap && c > sg.c0 ? ' gl' : '') + (c < sg.c1 && it.gap.indexOf(addDays(ws, c + 1)) < 0 ? ' gr' : '') + '" style="--g0:' + (c - sg.c0) + ';--gn:' + n + '"></i>'; }
  return out;
}
function dupNotice(){ if (!canSched()) return ''; var n = dupPairs().length; return n ? '<div class="dup-note"><span>' + ic('flag') + '<b>' + n + '</b> possible duplicate event' + (n > 1 ? 's' : '') + ' on the calendar</span><button type="button" class="btn btn-sm btn-ghost" data-act="dupReview">Review</button></div>' : ''; }
function viewCalendar(){
  if (!S.cal){ var t0 = pd(today()); S.cal = { y: t0.getFullYear(), m: t0.getMonth() }; }
  var y = S.cal.y, m = S.cal.m, first = new Date(y, m, 1), td = today(), cs = canSched(), mName = first.toLocaleDateString('en-PH', { month:'long', year:'numeric' });
  var gs = ymd(new Date(y, m, 1 - (first.getDay() + 6) % 7)), mEnd = ymd(new Date(y, m + 1, 0)), items = calItems(!!S.calMine), weeks = '';
  for (var w = 0; w < 6; w++){ var ws = addDays(gs, w * 7); if (ws > mEnd) break; weeks += calWeek(ws, items, m); }
  var up = S.events.filter(function(e){ return e.status !== 'Cancelled' && e.dateTo >= td; }).sort(evSort), cnt = { need: 0, wait: 0, ok: 0 };
  up.forEach(function(e){ var s = evState(e); if (cnt[s] != null) cnt[s]++; });
  var upTO = standaloneUpTOs(), toWait = upTO.filter(function(t){ return t.status === 'Filed'; }).length, toOk = upTO.filter(function(t){ return t.status === 'Prepared'; }).length;
  var unconf = up.filter(function(e){ return e.status === 'Pending'; }).length, nx = up[0], nn = up.filter(function(e){ return evState(e) === 'need'; })[0];
  var upSub = up.length && upTO.length ? up.length + (up.length === 1 ? ' event' : ' events') + ' · ' + upTO.length + (upTO.length === 1 ? ' travel order' : ' travel orders')
    : upTO.length ? upTO.length + (upTO.length === 1 ? ' travel order' : ' travel orders')
    : (nx ? 'Next: ' + evRelText(nx) : 'Nothing scheduled') + (cs && unconf ? ' · ' + unconf + ' unconfirmed' : '');
  var tiles = '<div class="tiles cal4" style="margin-bottom:16px">' + [
    ['upcoming', 'Upcoming', 'cal', String(up.length + upTO.length), upSub, ''],
    ['need', 'Incomplete', 'megaphone', String(cnt.need), cnt.need ? 'No place or people yet · next ' + evRelText(nn) : 'No incomplete events', cnt.need ? 'bad' : ''],
    ['wait', 'Waiting for TO', 'clock', String(cnt.wait + toWait), (cnt.wait + toWait) ? 'Travel order not yet prepared' : 'Nothing waiting for a TO', (cnt.wait + toWait) ? 'warn' : ''],
    ['ok', 'Ready', 'check', String(cnt.ok + toOk), 'Assigned, papers prepared', 'ok']
  ].map(function(x){ return tile(x[1], x[3], x[4], x[5], x[2], 'data-act="evTile" data-f="' + x[0] + '"'); }).join('') + '</div>';
  var st = { to: 0, leave: 0, off: 0 }, act = S.users.filter(function(u){ return u.active; }); act.forEach(function(u){ var s = statusOn(u.username, td); if (s) st[s.kind === 'off' ? 'off' : s.kind]++; });
  var navBar = '<div class="cal-top"><div class="row-btns cal-mnav"><button type="button" class="icon-btn" data-act="calPrev" aria-label="Previous month">' + ic('left') + '</button><b>' + esc(mName) + '</b><button type="button" class="icon-btn" data-act="calNext" aria-label="Next month">' + ic('right') + '</button><button type="button" class="btn btn-sm btn-ghost" data-act="calToday">Today</button></div>' +
    '<div class="row-btns cal-rtools"><label class="keep" style="font-size:13.5px"><input type="checkbox" id="calMine"' + (S.calMine ? ' checked' : '') + '>Only mine</label><button type="button" class="chip cal-key-btn" data-act="calKey" aria-expanded="' + !!S.calKey + '">' + ic('flag') + 'Key</button></div></div>';
  var legend = '<div class="cal-key-box' + (S.calKey ? ' open' : '') + '"><div class="legend" style="padding:0"><b class="lgh">Events</b><span><i class="lg b-need"></i>! Incomplete</span><span><i class="lg b-wait"></i>… Waiting for TO</span><span><i class="lg b-ok"></i>✓ Ready</span><span class="lgsep" aria-hidden="true"></span><b class="lgh">People</b><span><i class="lg b-to"></i>Travel order (no event)</span><span><i class="lg b-lv"></i>Leave or day off</span><span class="lgsep" aria-hidden="true"></span><span><i class="lg b-un"></i>Not yet confirmed</span><span><i class="lg lg-gap"></i>No one that day</span><span>★ Yours</span></div></div>';
  var tdItems = items.filter(function(it){ return it.s <= td && it.e >= td; }), tdHol = holidayOn(td);
  var mobAgenda = '<div class="cal-today"><div class="cal-today-h"><b>Today · ' + esc(fDate(td, { weekday:'short', month:'short', day:'numeric' })) + (tdHol ? ' · ' + esc(tdHol.name) : '') + '</b><button type="button" class="btn btn-sm btn-ghost" data-act="dayPop" data-d="' + td + '">Open day</button></div>' +
    (tdItems.length ? '<ul class="cal-today-l">' + tdItems.map(function(it){ return '<li><button type="button" class="cal-td-row" data-act="dayPop" data-d="' + td + '"><i class="lg ' + it.cls + '"></i><span>' + esc(it.t) + '</span>' + ic('right') + '</button></li>'; }).join('') + '</ul>'
      : '<p class="hint" style="margin:4px 0 0">Nothing scheduled on the calendar today. Tap any date above to see its details.</p>') + '</div>';
  var inOff = act.length - st.to - st.leave - st.off;
  return { eyebrow: 'Calendar', title: mName, sub: 'Today: ' + inOff + ' in the office · ' + st.to + ' on travel · ' + (st.leave + st.off) + ' on leave or day off.',
    actions: cs ? '<button type="button" class="btn btn-sun" data-act="evNew">' + ic('plus') + 'Add event</button>' : '',
    body: tiles + '<section class="panel">' + navBar + dupNotice() + legend +
      '<div class="mc"><div class="mc-dow">' + ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(function(d){ return '<div>' + d + '</div>'; }).join('') + '</div>' + weeks + '</div>' + mobAgenda + '</section>' };
}
/* ----- Notifications ----- */
function nGet(k){ try { return JSON.parse(lGet('pio_' + k + '_' + S.me.username) || '[]'); } catch(e){ return []; } }
function nSet(k, v){ lSet('pio_' + k + '_' + S.me.username, JSON.stringify(v)); }
function myAlerts(){
  var me = S.me.username, td = today(), out = [];
  S.events.forEach(function(e){
    if (e.status === 'Cancelled' || e.dateTo < td) return;
    if (evMine(e, me)){ out.push({ id: 'asg:' + e.id, e: e, kind: 'assigned', text: 'You are dispatched: ' + e.title }); var n = dayDiff(e.date, td); if (n >= 0 && n <= 1) out.push({ id: 'rem:' + e.id + ':' + td, e: e, kind: 'reminder', text: (n === 0 ? 'Today: ' : 'Tomorrow: ') + e.title }); }
    else if (canSched() && evState(e) === 'need' && dayDiff(e.date, td) <= 7) out.push({ id: 'need:' + e.id, e: e, kind: 'need', text: 'Incomplete event ' + evRelText(e) + ': ' + e.title });
  });
  S.travelOrders.forEach(function(t){ if (t.status === 'Prepared' && t.dateTo >= td && (t.usernames || []).indexOf(me) >= 0) out.push({ id: 'to:' + t.id, kind: 'to', text: 'Travel order ready: ' + t.event }); });
  // tasks waiting on you: your turn on a step, or a caption sent back to you
  if (typeof tasksAll === 'function') tasksAll().forEach(function(t){ if (!myTurn(t)) return; var c = taskCur(t);
    out.push({ id: 'turn:' + t.id + ':' + c.i + ':' + (t.sentBack ? t.sentBack.at : ''), t: t, kind: 'task', text: (t.sentBack ? 'Sent back to you: ' : 'Your turn: ') + (c.steps.length > 1 ? c.s.name + ' · ' : '') + t.title }); });
  return out;
}
function unreadCount(){ if (!S.me) return 0; var seen = nGet('seen'); return myAlerts().filter(function(a){ return seen.indexOf(a.id) < 0; }).length; }
function devNotifState(){ if (typeof Notification === 'undefined') return 'none'; if (Notification.permission === 'denied') return 'denied'; return Notification.permission === 'granted' && lGet('pio_dn_' + S.me.username) === '1' ? 'on' : 'off'; }
function showSys(title, body, tag){
  try {
    var o = { body: body, tag: tag, icon: 'icon-192.png', badge: 'badge-96.png' };
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function(r){ if (r && r.showNotification) r.showNotification(title, o); else new Notification(title, o); });
    else new Notification(title, o);
  } catch(e){}
}
function checkNotify(){
  if (!S.me || devNotifState() !== 'on') return;
  var done = nGet('notified'), fresh = myAlerts().filter(function(a){ return done.indexOf(a.id) < 0; });
  if (!fresh.length) return;
  nSet('notified', done.concat(fresh.map(function(a){ return a.id; })).slice(-200));
  fresh.slice(0, 3).forEach(function(a){ showSys(a.kind === 'assigned' ? 'New dispatch' : a.kind === 'reminder' ? 'Reminder' : a.kind === 'need' ? 'Incomplete event' : 'Travel order ready', a.text, a.id); });
}
/* the kinds of alerts, for the filter chips */
var N_KINDS = [['all', 'All', 'bell'], ['unread', 'New', 'flag'], ['assigned', 'Dispatches', 'route'], ['task', 'Tasks', 'tick'], ['to', 'Travel orders', 'plane'], ['reminder', 'Reminders', 'clock'], ['need', 'Incomplete', 'megaphone']];
function notifModal(keep){
  // what was new when the window opened stays marked new while you switch filters
  if (!keep || !S.nSnap) S.nSnap = nGet('seen');
  var all = myAlerts(), seen = S.nSnap, ds = devNotifState(), f = S.nFilter || 'all';
  var isNew = function(a){ return seen.indexOf(a.id) < 0; };
  var counts = {}; all.forEach(function(a){ counts[a.kind] = (counts[a.kind] || 0) + 1; if (isNew(a)) counts.unread = (counts.unread || 0) + 1; }); counts.all = all.length;
  if (f !== 'all' && !counts[f]) f = 'all';
  var al = all.filter(function(a){ return f === 'all' || (f === 'unread' ? isNew(a) : a.kind === f); });
  al.sort(function(a, b){ var ua = isNew(a), ub = isNew(b); return ua === ub ? 0 : ua ? -1 : 1; });
  var chips = all.length ? '<div class="nf-chips" role="group" aria-label="Show">' + N_KINDS.filter(function(k){ return k[0] === 'all' || counts[k[0]]; }).map(function(k){
    return '<button type="button" class="chip nf-chip" data-act="nFilter" data-f="' + k[0] + '" aria-pressed="' + (f === k[0]) + '">' + ic(k[2]) + k[1] + '<span class="nf-n">' + (counts[k[0]] || 0) + '</span></button>'; }).join('') + '</div>' : '';
  var rows = al.map(function(a){ var un = isNew(a), go = a.t ? 'data-act="taskOpen" data-id="' + esc(a.t.id) + '"' : a.e ? 'data-act="evPick" data-id="' + a.e.id + '"' : 'data-go="travel"';
    var sub = a.t ? (a.t.sentBack ? '“' + a.t.sentBack.note + '”' : taskDue(a.t).txt + ' · ' + (a.t.template ? taskTpl(a.t.template).name : 'Task')) : a.e ? evShort(a.e) + (evTimes(a.e) ? ' · ' + evTimes(a.e) : '') + ' · ' + a.e.venue : 'Open Travel orders';
    return '<li class="nrow' + (un ? ' unread' : '') + ' nk-' + a.kind + '"><button type="button" class="nbtn" ' + go + '><span class="nk-ic" aria-hidden="true">' + ic((N_KINDS.filter(function(k){ return k[0] === a.kind; })[0] || [0, 0, 'bell'])[2]) + '</span><span><b>' + esc(a.text) + '</b><small class="hint" style="display:block">' + esc(sub) + '</small></span></button></li>'; }).join('');
  var dev = ds === 'none' ? '<p class="hint" style="margin:0">This browser cannot show device notifications.</p>' : ds === 'denied' ? '<p class="hint" style="margin:0">Notifications are blocked for this site. Allow them in your browser settings to turn them on.</p>' : ds === 'on' ? '<button type="button" class="btn btn-ghost" data-act="notifOff">Turn off device notifications</button>' : '<button type="button" class="btn btn-primary" data-act="notifOn">' + ic('bell') + 'Turn on device notifications</button>';
  var list = '<div id="nfList" class="nf-list" aria-live="polite">' + (rows ? '<ul class="nlist" style="margin:0;padding:0">' + rows + '</ul>' : '<p class="hint" style="margin:0">' + (all.length ? 'Nothing here. Pick another filter.' : 'Nothing new. Dispatches, your turn on tasks, reminders and ready travel orders show up here.') + '</p>') + '</div>';
  // switching filters: only the list changes, so the window itself doesn't replay its opening
  if (keep === 'list'){ var cur = document.getElementById('nfList'); if (cur){ nfSwap(cur, list, f); return; } }
  modal('Notifications', chips + list + '<div class="dsec">On this device</div>' + dev + (typeof pushCfg === 'function' && pushCfg() ? '' : '<p class="hint" style="margin:8px 0 0">You get a notice when the app is open or when you open it.</p>'), '<button type="button" class="btn btn-ghost" data-act="close">Close</button>');
  nSet('seen', all.map(function(a){ return a.id; })); var b = document.querySelector('.badge.bad[data-n]'); 
}
function bellBtn(side){ var n = unreadCount(); return side ? '<button data-act="notifs">' + ic('bell') + '<span>Notifications</span>' + (n ? '<span class="badge bad">' + n + '<span class="sr"> new</span></span>' : '') + '</button>' : '<button data-act="notifs" class="bellb" aria-label="Notifications' + (n ? ', ' + n + ' new' : '') + '">' + ic('bell') + (n ? '<span class="badge bad">' + n + '</span>' : '') + '</button>'; }
function needSoon(){ var td = today(), lim = addDays(td, 7); return S.events.filter(function(e){ return e.status !== 'Cancelled' && e.dateTo >= td && e.date <= lim && evState(e) === 'need'; }).length; }
function navBadge(id, pc){
  if (id === 'approvals') return pc ? '<span class="badge">' + pc + '</span>' : '';
  if (id === 'calendar' && canSched()){ var n = needSoon(); return n ? '<span class="badge bad">' + n + '<span class="sr"> events are incomplete</span></span>' : ''; }
  if (id === 'travel' && isAdmin()){ var k = S.travelOrders.filter(function(t){ return t.status === 'Filed'; }).length; return k ? '<span class="badge">' + k + '<span class="sr"> travel orders to prepare</span></span>' : ''; }
  return '';
}
/* ---------- your dispatches: what you are sent to, next one first ----------
   Travel orders with your name (day-off ones left out), dispatch orders you are on (only your days), and
   events a division leader assigned you to whose travel order is still to come. Next 45 days. */
function myTrips(){ return tripsFor(S.me.username, today(), addDays(today(), 45), true); }
function tripsFor(me, from, lim, clip){
  var td = clip ? from : '', seen = {}, seenEv = {}, list = [];
  var who = function(us){ return (us || []).filter(function(u, i, a){ return u && u !== me && a.indexOf(u) === i; }); };
  activeTOs().forEach(function(t){
    if (t._del || isOffsetTO(t) || (t.usernames || []).indexOf(me) < 0 || t.dateTo < from || t.dateFrom > lim) return;
    var e = t.eventId && S.events.filter(function(x){ return x.id === t.eventId; })[0], k = 't' + t.id; if (seen[k]) return; seen[k] = 1;
    if (e) seenEv[e.id] = 1;
    list.push({ d1: td && t.dateFrom < td ? td : t.dateFrom, s1: t.dateFrom, d2: t.dateTo, title: e ? e.title : String(t.event || '').replace(/^to\s+(cover|document|livestream|attend|join)\s+(the\s+)?/i, ''),
      place: (e && e.venue) || t.destination || '', time: e ? evTimes(e) : '', ok: t.status === 'Prepared', st: t.status === 'Prepared' ? 'Travel order ready' : 'Travel order being prepared', with: who(t.usernames) });
  });
  S.events.forEach(function(e){
    if (e.status === 'Cancelled' || seenEv[e.id] || (e.dateTo || e.date) < from || e.date > lim) return;
    var days = evDays(e).filter(function(d){ return d >= from && d <= lim && assignedOn(e, me, d); }); if (!days.length) return;
    var task = evKind(e) === 'tasking';
    list.push({ d1: days[0], s1: days[0], d2: days[days.length - 1], title: e.title, place: e.venue || '', time: evTimes(e), ok: task,
      st: task ? 'Dispatch order' : 'Assigned · travel order to follow', with: who((e.assigned || []).filter(function(u){ return assignedOn(e, u, days[0]); })) });
  });
  return list.sort(function(a, b){ return a.d1 < b.d1 ? -1 : a.d1 > b.d1 ? 1 : 0; });
}
/* this month at a glance: days at work so far (office and field) and the trips planned this month */
/* one working day of the month, the way the "days at work" count sees it */
function dayKindFor(u, d){
  var wk = [0, 6].indexOf(pd(d).getDay()) < 0 && !holidayOn(d), s = statusOn(u, d);
  if (s && s.kind === 'to') return 'field';
  if (!wk) return '';
  return s ? 'off' : 'office';
}
/* a tick for every working day this month: field, office, off, or still to come */
function monthTicks(u, ym){
  var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1, last = new Date(y, m + 1, 0).getDate(), td = today(), out = '';
  for (var i = 1; i <= last; i++){
    var d = ymd(new Date(y, m, i)), k = d > td ? ([0, 6].indexOf(pd(d).getDay()) < 0 && !holidayOn(d) ? 'later' : '') : dayKindFor(u, d);
    if (!k) continue;
    out += '<i class="tk tk-' + k + (d === td ? ' now' : '') + '"></i>';
  }
  return '<span class="mt-ticks" aria-hidden="true">' + out + '</span>';
}
/* greeting card: who is out in the field today, as a stack of faces */
function fieldCrew(){
  var td = today(), crew = (S.users || []).filter(function(u){ var s = u.active && statusOn(u.username, td); return s && s.kind === 'to'; });
  if (!crew.length) return '';
  var names = crew.map(function(u){ return shortName(u); });
  return '<button type="button" class="crew" data-act="dayPop" data-d="' + td + '" aria-label="' + esc(crew.length + ' in the field today: ' + names.join(', ') + '. Open today.') + '">' +
    '<span class="crew-f">' + crew.slice(0, 3).map(function(u){ return avatarHtml(u, 28); }).join('') + (crew.length > 3 ? '<span class="crew-more">+' + (crew.length - 3) + '</span>' : '') + '</span>' +
    '<span class="crew-t"><b>' + crew.length + '</b> in the field today</span></button>';
}
function monthStrip(){
  var me = S.me.username, td = today(), ym = td.slice(0, 7), so = staffDays(me, ym, td);
  var mEnd = ymd(new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0)), trips = tripsFor(me, ym + '-01', mEnd).length;
  var stat = function(n, l, c){ return '<span class="mt-stat ' + (c || '') + '"><b data-count="' + n + '">' + n + '</b><small>' + l + '</small></span>'; };
  return '<button type="button" class="mt-month" data-act="monthTrips" data-m="' + ym + '" aria-label="' + esc(fMonth(ym) + ': ' + (so.office + so.field) + ' days at work so far, ' + so.office + ' office, ' + so.field + ' field, ' + trips + ' travel orders this month. Open the list.') + '">' +
    '<span class="mt-mk">' + esc(fDate(ym + '-01', { month: 'long' })) + ' so far</span>' +
    stat(so.office + so.field, 'days at work', 'tot') + stat(so.office, 'office', 'off') + stat(so.field, 'field', 'fld') + stat(trips, trips === 1 ? 'trip this month' : 'trips this month', 'trp') +
    '<span class="mt-go" aria-hidden="true">' + ic('right') + '</span>' + monthTicks(me, ym) + '</button>';
}
function monthTripsModal(ym, who){
  who = who || S.me.username; ym = ym || today().slice(0, 7);
  var td = today(), y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1, mEnd = ymd(new Date(y, m + 1, 0)), cur = ym === td.slice(0, 7), past = ym < td.slice(0, 7);
  var so = staffDays(who, ym, cur ? td : ''), full = staffDays(who, ym), L = tripsFor(who, ym + '-01', mEnd);
  var tile = function(n, l, c){ return '<div class="mm-t ' + (c || '') + '"><b>' + n + '</b><span>' + l + '</span></div>'; };
  var rows = L.length ? '<ul class="mm-list">' + L.map(function(x){
    var done = x.d2 < td, now = x.s1 <= td && x.d2 >= td, n = Math.max(1, dayDiff(x.d2, x.d1) + 1);
    return '<li><button type="button" class="mm-row' + (done ? ' done' : '') + '" data-act="dayPop" data-d="' + x.d1 + '"><span class="mm-d"><b>' + pd(x.d1).getDate() + '</b><small>' + esc(fDate(x.d1, { weekday: 'short' })) + '</small></span>' +
      '<span class="mm-b"><b>' + esc(x.title) + '</b><small>' + esc([n > 1 ? n + ' days, until ' + fDate(x.d2, { month: 'short', day: 'numeric' }) : '', x.place, x.st].filter(Boolean).join(' · ')) + '</small></span>' +
      '<span class="pill ' + (done ? 'off' : now ? 'Pending' : x.ok ? 'Confirmed' : 'Pending') + '">' + (done ? 'Done' : now ? 'Today' : x.ok ? 'Ready' : 'To follow') + '</span></button></li>'; }).join('') + '</ul>'
    : '<p class="hint" style="margin:10px 0">No travel orders or dispatch orders ' + (past ? 'in ' : 'for ') + esc(fMonth(ym)) + '.</p>';
  var nav = function(d){ var x = new Date(y, m + d, 1); return ymd(x).slice(0, 7); };
  modal((who === S.me.username ? 'Your ' : esc(firstName(who)) + '’s ') + esc(fMonth(ym)),
    '<div class="mm-nav"><button type="button" class="icon-btn" data-act="monthTrips" data-m="' + nav(-1) + '" data-u="' + esc(who) + '" aria-label="Previous month">' + ic('left') + '</button><b>' + esc(fMonth(ym)) + '</b><button type="button" class="icon-btn" data-act="monthTrips" data-m="' + nav(1) + '" data-u="' + esc(who) + '" aria-label="Next month">' + ic('right') + '</button></div>' +
    '<div class="mm-tiles">' + tile(so.office + so.field, cur ? 'Days at work so far' : 'Days at work', 'tot') + tile(so.office, 'Office', 'off') + tile(so.field, 'Field', 'fld') + tile(so.off, 'Off or leave', 'lv') + '</div>' +
    '<p class="hint" style="margin:0 0 6px">' + full.work + ' working days in ' + esc(fMonth(ym)) + ', counting weekdays and leaving out holidays. Field days are travel orders; dispatch orders count as office days.' + (cur ? ' By the end of the month: ' + full.field + ' field day' + (full.field === 1 ? '' : 's') + ' expected.' : '') + '</p>' +
    '<div class="dsec">Travel orders and dispatches · ' + L.length + '</div>' + rows,
    '<button type="button" class="btn btn-ghost" data-act="close">Close</button><button type="button" class="btn btn-primary" data-go="calendar">' + ic('cal') + 'Open calendar</button>');
}
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="monthTrips"]'); if (!t) return; monthTripsModal(t.dataset.m, t.dataset.u); });
/* numbers count up once when the card first appears (secondary motion; skipped with reduced motion) */
function countUp(root){ if (lessMotion() || S._counted) return; S._counted = true;
  (root || document).querySelectorAll('.mt-month [data-count]').forEach(function(b, i){ var to = +b.dataset.count, t0 = null; if (!to) return;
    var step = function(ts){ if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / 700), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); };
    b.textContent = '0'; setTimeout(function(){ requestAnimationFrame(step); }, 120 + i * 60); }); }
function tripWhen(x){
  var td = today(), n = dayDiff(x.d1, td);
  if (x.s1 <= td && x.d2 >= td) return x.d2 > x.s1 ? 'Today · day ' + (dayDiff(td, x.s1) + 1) + ' of ' + (dayDiff(x.d2, x.s1) + 1) : 'Today';
  if (n === 1) return 'Tomorrow';
  if (n < 7) return 'In ' + n + ' days · ' + fDate(x.d1, { weekday: 'long' });
  return fDate(x.d1, { weekday: 'short', month: 'short', day: 'numeric' });
}
function tripWith(us){
  if (!us.length) return '<span class="mt-with solo">Just you</span>';
  return '<span class="mt-with"><span class="mt-faces">' + us.slice(0, 2).map(function(u){ return avatarHtml(userOf(u) || { username: u, name: u }, 28); }).join('') + '</span>' +
    esc(us.slice(0, 2).map(function(u){ return firstName(u); }).join(', ') + (us.length > 2 ? ' +' + (us.length - 2) : '')) + '</span>';
}
function myTripsWidget(n){
  var L = myTrips();
  if (!L.length) return panel('Your dispatches', 'route', monthStrip() + '<div class="mt-empty"><span class="mt-ic">' + ic('route') + '</span><div><b>No dispatches coming up</b></div></div>', '', span(n) + ' mt-panel');
  var x = L[0], now = x.s1 <= today(), d = pd(x.d1);
  var hero = '<button type="button" class="mt-next' + (now ? ' now' : '') + '" data-act="dayPop" data-d="' + x.d1 + '" aria-label="' + esc(tripWhen(x) + ': ' + x.title) + '">' +
    '<span class="mt-date"><small>' + esc(fDate(x.d1, { month: 'short' })) + '</small><b>' + d.getDate() + '</b><small>' + esc(fDate(x.d1, { weekday: 'short' })) + '</small></span>' +
    '<span class="mt-body"><span class="mt-when">' + (now ? '<i class="mt-live" aria-hidden="true"></i>' : '') + esc(tripWhen(x)) + '</span><b class="mt-title">' + esc(x.title) + '</b>' +
      '<span class="mt-meta">' + (x.time ? '<span>' + ic('clock') + esc(x.time) + '</span>' : '') + (x.place ? '<span>' + ic('route') + esc(x.place) + '</span>' : '') + (x.d2 > x.d1 ? '<span>' + ic('cal') + 'Until ' + esc(fDate(x.d2, { month: 'short', day: 'numeric' })) + '</span>' : '') + '</span>' +
      '<span class="mt-foot"><span class="pill ' + (x.ok ? 'Confirmed' : 'Pending') + '">' + esc(x.st) + '</span>' + tripWith(x.with) + '</span></span>' +
    '<span class="mt-go" aria-hidden="true">' + ic('right') + '</span></button>';
  var rest = L.slice(1, 5).map(function(y){
    return '<li><button type="button" class="mt-row" data-act="dayPop" data-d="' + y.d1 + '"><span class="mt-d">' + esc(fDate(y.d1, { month: 'short', day: 'numeric' })) + '</span><span class="mt-rb"><b>' + esc(y.title) + '</b><small>' + esc(tripWhen(y)) + (y.place ? ' · ' + esc(y.place) : '') + '</small></span><span class="pill ' + (y.ok ? 'Confirmed' : 'Pending') + '">' + esc(y.ok ? 'Ready' : 'To follow') + '</span></button></li>'; }).join('');
  var more = L.length > 5 ? '<p class="hint" style="margin:8px 18px 14px">+' + (L.length - 5) + ' more in the calendar</p>' : '';
  return panel('Your dispatches <span class="pill Confirmed mt-count">' + L.length + '</span>', 'route', monthStrip() + '<div class="mt-wrap">' + hero + (rest ? '<ul class="mt-list">' + rest + '</ul>' : '') + more + '</div>',
    '<button type="button" class="btn btn-sm btn-ghost" data-go="calendar">' + ic('cal') + 'Calendar</button>', span(n) + ' mt-panel');
}
function comingWidget(n){
  var td = today(), me = S.me.username, cs = canSched(), horizon = addDays(td, 14);
  var up = S.events.filter(function(e){ return e.status !== 'Cancelled' && e.dateTo >= td; }).sort(evSort);
  var mine = up.filter(function(e){ return evMine(e, me); }), need = up.filter(function(e){ return evState(e) === 'need'; });
  var win = up.filter(function(e){ return e.date <= horizon; }), covered = win.filter(function(e){ return evState(e) !== 'need'; }).length;
  var body = '';
  if (cs && win.length) body += '<div class="mcbar" style="padding-bottom:4px"><span class="mcstrip"><span><b>' + covered + ' of ' + win.length + '</b> events in the next 2 weeks have people assigned</span>' + (win.length - covered ? '<span class="pill e-need">' + (win.length - covered) + ' still need dispatching</span>' : '<span class="pill e-ok">All covered</span>') + '</span></div>';
  if (mine.length) body += '<div class="dsec" style="padding:0 16px">My taskings</div><ul class="evlist">' + mine.slice(0, 5).map(evLine).join('') + '</ul>';
  if (cs && need.length) body += '<div class="dsec" style="padding:0 16px">Incomplete</div><ul class="evlist">' + need.slice(0, 4).map(evLine).join('') + '</ul>';
  if (!cs && !mine.length && up.length) body += '<div class="dsec" style="padding:0 16px">Coming up in the office</div><ul class="evlist">' + up.slice(0, 4).map(evLine).join('') + '</ul>';
  if (!body && !cs) return '';
  if (!body) body = empty('megaphone', 'No events or taskings coming up', cs ? 'Add events from request letters so the office sees them early.' : 'You have nothing assigned right now.', cs ? '<button class="btn btn-primary" data-act="evNew">' + ic('plus') + 'Add event</button>' : '');
  return panel('Coming up', 'megaphone', body, '<div class="row-btns"><button class="btn btn-sm btn-ghost" data-go="calendar">Open calendar</button>' + (cs ? '<button class="btn btn-sm btn-ghost" data-act="evNew">' + ic('plus') + 'Add event</button>' : '') + '</div>', span(n));
}
/* ----- Inventory (Production team and admins) ----- */
var INV_CATS = ['Camera', 'Lens', 'Audio', 'Lighting', 'Drone', 'Computer', 'Tripod and Support', 'Storage and Cards', 'Accessory', 'Other'];
var INV_ST = { Available: ['Available', 'e-ok'], Out: ['Checked out', 'e-wait'], Repair: ['In repair', 'e-need'], Missing: ['Missing', 'e-need'] };
function invOverdue(i){ return i.status === 'Out' && i.dueBack && i.dueBack < today(); }
function invRow(i){
  var st = INV_ST[i.status] || INV_ST.Available, u = i.holder && userOf(i.holder), ev = i.eventId && S.events.filter(function(x){ return x.id === i.eventId; })[0], b = '';
  if (i.status === 'Available') b += '<button type="button" class="btn btn-sm btn-primary" data-act="invOut" data-id="' + i.id + '">Check out</button>';
  else if (i.status === 'Out') b += '<button type="button" class="btn btn-sm btn-primary" data-act="invIn" data-id="' + i.id + '">Return</button>';
  else b += '<button type="button" class="btn btn-sm btn-ghost" data-act="invStatus" data-id="' + i.id + '" data-s="Available">Mark available</button>';
  b += '<button type="button" class="btn btn-sm btn-ghost" data-act="invEdit" data-id="' + i.id + '" aria-label="Edit ' + esc(i.name) + '">' + ic('edit') + '</button>';
  return '<li class="invr"><div class="grow"><b>' + esc(i.name) + '</b><div class="hint">' + esc(i.category) + (i.tag ? ' · ' + esc(i.tag) : '') + (i.serial ? ' · S/N ' + esc(i.serial) : '') + '</div>' +
    (i.status === 'Out' ? '<div class="hint">With ' + esc(u ? u.name : i.holder) + (i.dueBack ? ' · due ' + esc(fDate(i.dueBack, { month:'short', day:'numeric' })) : '') + (ev ? ' · for ' + esc(ev.title) : '') + '</div>' : '') + (i.note ? '<div class="hint">' + esc(i.note) + '</div>' : '') + '</div>' +
    '<div class="row-btns"><span class="pill ' + st[1] + '">' + st[0] + '</span>' + (invOverdue(i) ? '<span class="pill e-need">Overdue</span>' : '') + b + '</div></li>';
}
function viewInventory(){
  var F = S.invF || 'all', Q = (S.invQ || '').toLowerCase(), all = S.inventory.slice().sort(function(a, b){ return a.name < b.name ? -1 : 1; });
  var n = { Available: 0, Out: 0, bad: 0, over: 0 }; all.forEach(function(i){ if (i.status === 'Available') n.Available++; else if (i.status === 'Out') n.Out++; else n.bad++; if (invOverdue(i)) n.over++; });
  var list = all.filter(function(i){
    if ((F === 'Available' || F === 'Out') && i.status !== F) return false;
    if (F === 'attention' && !(i.status === 'Repair' || i.status === 'Missing' || invOverdue(i))) return false;
    if (Q){ var u = i.holder && userOf(i.holder); if ((i.name + ' ' + i.category + ' ' + i.tag + ' ' + i.serial + ' ' + (u ? u.name : '')).toLowerCase().indexOf(Q) < 0) return false; }
    return true; });
  var tiles = '<div class="tiles cal4" style="margin-bottom:16px">' + [
    ['all', 'Equipment', 'camera', String(all.length), 'Items on the list', ''],
    ['Available', 'Available', 'check', String(n.Available), 'Ready to use', 'ok'],
    ['Out', 'Checked out', 'clock', String(n.Out), n.over ? n.over + ' overdue' : 'None overdue', n.over ? 'warn' : ''],
    ['attention', 'Needs attention', 'flag', String(n.bad + n.over), 'Repair, missing or overdue', n.bad + n.over ? 'bad' : '']
  ].map(function(x){ return tile(x[1], x[3], x[4], x[5], x[2], 'data-act="invF" data-f="' + x[0] + '" aria-pressed="' + (F === x[0]) + '"'); }).join('') + '</div>';
  var body = '<div class="mcbar"><input class="input" id="invQ" type="search" value="' + esc(S.invQ || '') + '" placeholder="Search name, tag, serial or person" aria-label="Search equipment" style="max-width:340px;margin:0"></div>' +
    (list.length ? '<ul style="list-style:none;margin:0;padding:0">' + list.map(invRow).join('') + '</ul>' : empty('camera', all.length ? 'No equipment matches' : 'No equipment yet', all.length ? 'Try another filter or search.' : 'Add the cameras, lenses, mics and other gear so everyone knows who has what.', '<button type="button" class="btn btn-primary" data-act="invNew">' + ic('plus') + 'Add equipment</button>'));
  return { eyebrow: 'Production', title: 'Inventory', sub: 'Cameras, lenses, audio and other gear. Check equipment out so everyone knows who has it.', actions: '<button type="button" class="btn btn-sun" data-act="invNew">' + ic('plus') + 'Add equipment</button>', body: tiles + panel('Equipment', 'camera', body, '', '') };
}
function invModal(id){
  var i = S.inventory.filter(function(x){ return x.id === id; })[0] || { name: '', category: 'Camera', tag: '', serial: '', note: '' };
  var hist = (i.history || []).slice(0, 5).map(function(h){ var u = h.who && userOf(h.who); return '<li class="hint">' + esc(fDate(String(h.at).slice(0, 10), { month:'short', day:'numeric' })) + ' · ' + esc(h.act) + (u ? ' · ' + esc(u.name) : '') + (h.note ? ' · ' + esc(h.note) : '') + '</li>'; }).join('');
  modal(i.id ? 'Edit equipment' : 'Add equipment',
    '<input type="hidden" name="id" value="' + esc(i.id || '') + '"><div class="field"><label for="ivn">Name</label><input class="input" id="ivn" name="name" maxlength="120" value="' + esc(i.name) + '" placeholder="e.g. Sony A7 III" required></div>' +
    '<div class="two"><div class="field"><label for="ivc">Category</label><select class="input" id="ivc" name="category">' + INV_CATS.map(function(c){ return '<option' + (i.category === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div><div class="field"><label for="ivt">Asset tag <span class="hint">(optional)</span></label><input class="input" id="ivt" name="tag" maxlength="40" value="' + esc(i.tag || '') + '"></div></div>' +
    '<div class="field"><label for="ivs">Serial number <span class="hint">(optional)</span></label><input class="input" id="ivs" name="serial" maxlength="60" value="' + esc(i.serial || '') + '"></div>' +
    '<div class="field"><label for="ivo">Notes <span class="hint">(optional)</span></label><input class="input" id="ivo" name="note" maxlength="300" value="' + esc(i.note || '') + '" placeholder="Condition, what is in the bag, etc."></div>' + (hist ? '<div class="dsec">Recent history</div><ul style="margin:0;padding-left:18px">' + hist + '</ul>' : ''),
    (i.id && isAdmin() ? '<button type="button" class="btn btn-danger" data-act="invDel" data-id="' + i.id + '">' + ic('trash') + 'Delete</button>' : '') + '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">' + (i.id ? 'Save' : 'Add equipment') + '</button>', 'saveItem');
}
function invOutModal(id){
  var i = S.inventory.filter(function(x){ return x.id === id; })[0]; if (!i) return;
  var td = today(), evs = S.events.filter(function(e){ return e.status !== 'Cancelled' && e.dateTo >= td; }).sort(evSort).slice(0, 30);
  modal('Check out ' + esc(i.name),
    '<input type="hidden" name="id" value="' + esc(i.id) + '"><div class="field"><label for="iho">Who is borrowing it?</label><select class="input" id="iho" name="holder">' + S.users.filter(function(u){ return u.active; }).sort(function(a, b){ return a.name < b.name ? -1 : 1; }).map(function(u){ return '<option value="' + esc(u.username) + '"' + (u.username === S.me.username ? ' selected' : '') + '>' + esc(u.name) + '</option>'; }).join('') + '</select></div>' +
    '<div class="two"><div class="field"><label for="ihd">Due back</label><input class="input" id="ihd" name="dueBack" type="date" value="' + addDays(td, 3) + '" min="' + td + '"></div><div class="field"><label for="ihe">For the event <span class="hint">(optional)</span></label><select class="input" id="ihe" name="eventId"><option value="">No event</option>' + evs.map(function(e){ return '<option value="' + esc(e.id) + '">' + esc(e.title + ' · ' + evShort(e)) + '</option>'; }).join('') + '</select></div></div>' +
    '<div class="field"><label for="ihn">Note <span class="hint">(optional)</span></label><input class="input" id="ihn" name="note" maxlength="200" placeholder="Condition when it leaves"></div>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Check out</button>', 'checkoutItem');
}
var _nav0 = navItems; navItems = function(){ var a = _nav0(); if (inProd()){ var it = ['inventory', 'camera', 'Inventory', 'Production'], at = -1; a.forEach(function(n, i){ if (n[0] === 'staff') at = i; }); if (at >= 0) a.splice(at, 0, it); else a.push(it); } return a; };
var _render0 = render; render = function(){ _render0.apply(this, arguments); if (S.welcome && S.me){ S.welcome = false; welcome(); } try { checkNotify(); } catch(e){} if (S.me && !S._profSync) profSync(); };
function pgIn(){ var m = document.querySelector('main'); if (!m) return; m.setAttribute('tabindex', '-1'); try { m.focus({ preventScroll: true }); } catch(e){} if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; m.classList.remove('pgin'); void m.offsetWidth; m.classList.add('pgin'); }

function dayoffHint(t){
  if (t.toType !== 'dayoff') return '';
  var n = 0, d0 = t.dateFrom; for (; d0 <= t.dateTo; d0 = addDays(d0, 1)) n++;
  var low = (t.names || []).map(function(nm){ var u = S.users.filter(function(x){ return sameName(x.name, nm); })[0]; return u && !isCOS(u) && stats(u.username).avail < n - 1e-9 ? dispName(nm) + ' has only ' + fD(stats(u.username).avail) : ''; }).filter(Boolean);
  return '<div class="warn-note">' + ic('clock') + '<span>Day-off travel order: preparing it deducts ' + fD(n) + ' of offset from each person.' + (low.length ? ' Not enough offset: ' + low.map(esc).join('; ') + '. Those days are skipped unless you tick Deduct anyway.' : '') + '</span></div>' +
    (low.length && isAdmin() ? '<label class="check opt warnopt"><input type="checkbox" name="override" value="1"><span><b>Deduct anyway</b><small>Deduct every day even without enough offset. Their balance goes below zero; offsets they earn later pay it back.</small></span></label>' : '');
}
function markPrinted(list){
  var ids = list.filter(function(t){ return t && t.status === 'Prepared' && !t.printedAt; }).map(function(t){ return t.id; });
  if (ids.length) bg('markTOPrinted', { ids: ids }, { arr: 'travelOrders', ids: ids, patch: { printedAt: new Date().toISOString() } }, 'Moved to Printed', 'Marked as printed');
}
function toRange(){
  var p = S.toPer || 'week', a = S.toAnchor || today();
  if (p === 'week'){ var s0 = addDays(a, -((pd(a).getDay() + 6) % 7)); return { s: s0, e: addDays(s0, 6), p: p }; }
  if (p === 'month'){ var d0 = pd(a); return { s: ymd(new Date(d0.getFullYear(), d0.getMonth(), 1)), e: ymd(new Date(d0.getFullYear(), d0.getMonth() + 1, 0)), p: p }; }
  return null;
}
function viewTravel(){
  if (S.toFilter === 'noshow' && !isAdmin()) S.toFilter = 'upcoming';
  var f = S.toFilter || 'upcoming', td = today(), mine = S.toMine, rg = toRange();
  var dir = S.toSort || (f === 'past' ? 'desc' : 'asc');
  var list = S.travelOrders.filter(function(t){
    if (mine && t.createdBy !== S.me.username && t.usernames.indexOf(S.me.username) < 0) return false;
    if (rg && !(t.dateTo >= rg.s && t.dateFrom <= rg.e)) return false;
    if (S.toType && S.toType !== 'all' && (t.toType || 'regular') !== S.toType) return false;
    if (S.toQ && (t.event + ' ' + t.destination + ' ' + (t.toNo || '') + ' ' + (t.names || []).join(' ')).toLowerCase().indexOf(S.toQ.toLowerCase()) < 0) return false;
    if (f === 'upcoming') return t.dateTo >= td && t.status !== 'Cancelled';
    if (f === 'past') return t.dateTo < td && t.status !== 'Cancelled';
    if (f === 'Prepared') return t.status === 'Prepared';
    return t.status === f;
  }).sort(function(a,b){ var r = a.dateFrom < b.dateFrom ? -1 : a.dateFrom > b.dateFrom ? 1 : 0; return dir === 'desc' ? -r : r; });
  var toPrep = S.travelOrders.filter(function(t){ return t.status === 'Filed'; }).length, toPrint = S.travelOrders.filter(function(t){ return t.status === 'Prepared' && !t.printedAt; }).length;
  var tabs = [['upcoming','Upcoming'],['Filed','To prepare' + (isAdmin() && toPrep ? ' (' + toPrep + ')' : '')],['Prepared','Prepared' + (isAdmin() && toPrint ? ' (' + toPrint + ' to print)' : '')],['past','Past'],['Cancelled','Cancelled']];
  var per = [['week','Week'],['month','Month'],['all','All']];
  var base = S.travelOrders.filter(function(t){ return !mine || t.createdBy === S.me.username || t.usernames.indexOf(S.me.username) >= 0; }), adm = isAdmin();
  var cnt = function(k){ return base.filter(function(t){ return k === 'upcoming' ? t.dateTo >= td && t.status !== 'Cancelled' : k === 'past' ? t.dateTo < td && t.status !== 'Cancelled' : t.status === k; }).length; };
  var tp = base.filter(function(t){ return t.status === 'Prepared' && !t.printedAt; }).length;
  var tiles = '<div class="tiles five">' + [
    ['upcoming', 'Upcoming', 'route', '', ''],
    ['Filed', 'To prepare', 'edit', cnt('Filed') ? '' : 'All caught up', adm && cnt('Filed') ? 'warn' : ''],
    ['Prepared', 'Prepared', 'check', tp ? tp + ' to print' : 'All printed', adm && tp ? 'warn' : ''],
    ['past', 'Past', 'clock', '', ''],
    ['Cancelled', 'Cancelled', 'x', '', '']
  ].map(function(x){ return tile(x[1], String(cnt(x[0])), x[3], x[4], x[2], 'data-act="toTab" data-t="' + x[0] + '" aria-pressed="' + (f === x[0]) + '"'); }).join('') + nsTile() + '</div>';
  if (adm) tiles = tiles.replace('<div class="tiles five">', '<div class="tiles five six">');
  var lab = !rg ? 'All dates' : rg.p === 'month' ? fDate(rg.s, { month:'long', year:'numeric' }) : fRange(rg.s, rg.e, { month:'short', day:'numeric', year:'numeric' });
  var fCnt = (S.toQ ? 1 : 0) + (S.toType && S.toType !== 'all' ? 1 : 0) + (S.toSort ? 1 : 0), fOpen = !!(S.toFOpen || S.toQ || (S.toType && S.toType !== 'all'));
  return { eyebrow: 'Field work', title: 'Travel orders', sub: 'File, prepare and print travel orders.',
    actions: canFileTO() ? '<button class="btn btn-sun" data-act="toNew">' + ic('plus') + 'New travel order</button>' : '',
    body: tiles + (f === 'noshow' ? nsPanel() : '<section class="panel"><div class="panel-h"><b>' + esc(tabs.filter(function(x){ return x[0] === f; }).map(function(x){ return x[1].replace(/ \(.*$/, ''); })[0] || '') + '</b>' +
      '<div class="row-btns"><label class="keep" style="font-size:13.5px"><input type="checkbox" id="toMine"' + (mine ? ' checked' : '') + '>Only mine</label>' +
      '<button type="button" class="btn btn-sm btn-ghost to-ftog" data-act="toFTog" aria-expanded="' + fOpen + '">' + ic('sliders') + 'Filter' + (fCnt ? ' <span class="nf-n">' + fCnt + '</span>' : '') + '</button></div></div>' +
      '<div class="panel-h totools"><div class="to-per"><div class="tabs" role="group" aria-label="Period">' + per.map(function(x){ return '<button data-act="toPer" data-p="' + x[0] + '" aria-pressed="' + ((S.toPer || 'week') === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (rg ? '<div class="row-btns to-nav"><button type="button" class="icon-btn" data-act="toNav" data-d="-1" aria-label="Previous ' + rg.p + '">' + ic('left') + '</button><b>' + esc(lab) + '</b><button type="button" class="icon-btn" data-act="toNav" data-d="1" aria-label="Next ' + rg.p + '">' + ic('right') + '</button></div>' : '') + '</div>' +
      '<div class="to-more' + (fOpen ? ' open' : '') + '"><input class="input" id="toQ" type="search" value="' + esc(S.toQ || '') + '" placeholder="Search purpose, place or name" aria-label="Search travel orders">' +
      '<div class="to-opts"><button type="button" class="btn btn-sm btn-ghost" data-act="toAll" aria-pressed="' + !!S.toAllOpen + '">' + ic(S.toAllOpen ? 'minus' : 'plus') + (S.toAllOpen ? 'Close all' : 'Open all') + '</button>' + '<select class="input" id="toTy" aria-label="Type">' + [['all','All types'],['regular','Regular'],['dayoff','Day off']].map(function(o){ return '<option value="' + o[0] + '"' + ((S.toType || 'all') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' + '<button class="btn btn-sm btn-ghost" data-act="toSort" aria-label="' + (dir === 'desc' ? 'Newest first. Change order' : 'Oldest first. Change order') + '">' + (dir === 'desc' ? 'Newest' : 'Oldest') + '<span class="to-sfx"> first</span></button></div></div></div>' +
      (list.length ? '<ul class="list">' + list.map(toRow).join('') + '</ul>' : empty('route', 'No travel orders here', 'Try another period, type or tab.', (canFileTO() ? '<button class="btn btn-primary" data-act="toNew">' + ic('plus') + 'New travel order</button>' : ''))) + '</section>') };
}
var TO = { names: [] };
function toModal(id, pre){
  var t = S.travelOrders.filter(function(x){ return x.id === id; })[0] || Object.assign({ dateFrom: today(), dateTo: '', event: '', destination: '', municipality: '', reqType: '', reqName: '', names: [] }, pre || {});
  var ev = t.eventId && S.events.filter(function(x){ return x.id === t.eventId; })[0];
  var muni = typeof muniOf === 'function' ? muniOf(t) : (t.municipality || '');
  var venue = String(t.destination || '');
  if (muni && muni !== 'Outside Camarines Norte'){
    venue = venue.replace(new RegExp(',?\\s*' + muni.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(,?\\s*Camarines Norte)?$', 'i'), '').trim();
    if (venue.toLowerCase() === muni.toLowerCase()) venue = '';
  }
  var rType = t.reqType || (ev && ev.requester ? 'PGCN' : 'PGCN');
  var rName = t.reqName || (ev && ev.requester) || '';
  var rOpts = (typeof reqTypes === 'function' ? reqTypes() : ['PGCN','LGU','NGA','NGO','CSO','Others']).map(function(x){ return '<option value="' + esc(x) + '"' + (rType === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('');
  var mOpts = '<option value="">Pick municipality…</option>' + (typeof CN_MUNIS !== 'undefined' ? CN_MUNIS : []).map(function(m){ return '<option value="' + esc(m) + '"' + (muni === m ? ' selected' : '') + '>' + esc(m === 'Outside Camarines Norte' ? 'Others (Outside Camarines Norte)' : m) + '</option>'; }).join('');
  TO = { id: t.id || '', names: t.names.slice(), step: 1, fromEvent: !!(pre && pre.fromEvent) };
  var toSteps = ['Details', 'Location', 'People'];
  var toNum = TO.fromEvent ? 4 : 1, toTot = TO.fromEvent ? 6 : 3;
  var stepper = '<div class="to-steps" role="navigation" aria-label="Travel order steps"><div class="to-steps-h"><b id="toStepLbl">Step ' + toNum + ' of ' + toTot + '</b><small id="toStepSub">' + toSteps[0] + '</small></div><div class="to-prog"><i id="toProgFill" style="width:' + (toNum / toTot * 100) + '%"></i></div><div class="to-step-row">' +
    toSteps.map(function(lb, idx){ var n = idx + 1; return '<button type="button" class="to-step" data-act="toStepJump" data-s="' + n + '"' + (n === 1 ? ' aria-current="step"' : '') + '><span class="to-snum">' + n + '</span><span>' + lb + '</span></button>'; }).join('') +
    '</div></div>';
  var s1 = '<div class="to-pane" data-step="1">' +
    (TO.fromEvent ? '<div class="info-note" style="margin-bottom:10px">' + ic('check') + '<span>Event added. Finish the travel order below, or Cancel to file it later.</span></div>' : '') +
    evLinkHtml(t) +
    '<div class="two"><div class="field"><label for="tf">Date</label><input class="input" id="tf" name="dateFrom" type="date" value="' + t.dateFrom + '" required></div><div class="field"><label for="tt">Until <span class="hint">(if more than one day)</span></label><input class="input" id="tt" name="dateTo" type="date" value="' + (t.dateTo !== t.dateFrom ? t.dateTo : '') + '"></div></div>' +
    '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="label" style="margin-bottom:6px">Type of travel order</legend><div class="seg">' + [['regular','Regular','Official work or event'],['dayoff','Day off','Uses offset']].map(function(o, i){ return '<input type="radio" name="toType" id="tty' + i + '" value="' + o[0] + '"' + ((t.toType || 'regular') === o[0] ? ' checked' : '') + '><label for="tty' + i + '"><b>' + o[1] + '</b><small>' + o[2] + '</small></label>'; }).join('') + '</div><span class="hint">A day-off travel order is the paper for using offset. Preparing it deducts 1 day per person for each date.</span></fieldset>' +
    '<div class="field"><label for="te">Purpose</label><input class="input" id="te" name="event" maxlength="200" value="' + esc(t.event) + '" placeholder="e.g. To cover the Provincial Board regular session" required><span class="hint">Copied exactly as you type it.</span></div>' +
    '<div class="two"><div class="field"><label for="trqt">Requested by</label><select class="input" id="trqt" name="reqType">' + rOpts + '</select></div><div class="field"><label for="trqn">Office / group <span class="hint">(optional)</span></label><input class="input" id="trqn" name="reqName" maxlength="120" value="' + esc(rName) + '" placeholder="e.g. PDRRMO, Red Cross"></div></div></div>';
  var s2 = '<div class="to-pane" data-step="2" hidden>' +
    '<div class="field"><label for="tmuni">Municipality</label><select class="input" id="tmuni" name="municipality">' + mOpts + '</select><span class="hint">Used to track municipalities covered across months and years.</span></div>' +
    '<div class="field"><label for="tdst">Venue / Barangay</label><input class="input" id="tdst" name="destination" maxlength="120" value="' + esc(venue) + '" placeholder="e.g. Nathaniel Hotel or Brgy. Gubat"><span class="hint" id="toLocPrev"></span></div></div>';
  var s3 = '<div class="to-pane" data-step="3" hidden>' +
    '<div class="field"><label for="tp">People to be dispatched</label><div class="picker"><div class="chips" id="toChips"></div><input class="input" id="tp" autocomplete="off" placeholder="Type a name, then pick or press Enter" role="combobox" aria-autocomplete="list" aria-controls="toSug" aria-expanded="false"><ul class="sug" id="toSug" role="listbox" hidden></ul></div>' +
    '<div class="row-btns"><button type="button" class="btn btn-sm btn-ghost" data-act="toAddMe">' + ic('plus') + 'Add me</button><span class="hint">Names are saved in capital letters, ready to paste into the document.</span></div></div><div id="toWarn"></div></div>';
  modal(t.id ? 'Edit travel order' : 'New travel order', stepper + s1 + s2 + s3,
    (t.id ? '<button type="button" class="btn btn-danger" data-act="toDelete" data-id="' + t.id + '" style="margin-right:auto">' + ic('trash') + 'Delete</button>' : '') +
    '<button type="button" class="btn btn-ghost" data-act="close" id="toBtnCancel">Cancel</button>' +
    '<button type="button" class="btn btn-ghost" data-act="toStepPrev" id="toBtnPrev" hidden>Back</button>' +
    '<button type="button" class="btn btn-primary" data-act="toStepNext" id="toBtnNext">Next</button>' +
    '<button class="btn btn-primary" type="submit" id="toBtnSubmit" hidden>' + (t.id ? 'Save changes' : 'File travel order') + '</button>', 'saveTO');
  toLocSync(); drawChips();
}
function toLocSync(){
  var m = (document.getElementById('tmuni') || {}).value || '', v = ((document.getElementById('tdst') || {}).value || '').trim(), p = document.getElementById('toLocPrev');
  if (!p) return;
  var out = v;
  if (m && m !== 'Outside Camarines Norte') out = !v ? m + ', Camarines Norte' : (v.toLowerCase().indexOf(m.toLowerCase()) < 0 ? v + ', ' + m : v);
  p.textContent = out ? 'Prints as: ' + out : 'Pick a municipality or enter a venue.';
}
function toStepGo(n, force){
  var f = document.querySelector('#modal form[data-form="saveTO"]'); if (!f) return;
  var err = document.getElementById('merr'); if (err) err.textContent = '';
  if (!force && n > TO.step){
    if (n >= 2){
      var df = (f.querySelector('#tf') || {}).value, dt = (f.querySelector('#tt') || {}).value, ev = ((f.querySelector('#te') || {}).value || '').trim();
      if (!df){ toStepGo(1, true); if (err) err.textContent = 'Pick a date.'; return; }
      if (dt && dt < df){ toStepGo(1, true); if (err) err.textContent = 'The end date is before the start date.'; return; }
      if (!ev){ toStepGo(1, true); if (err) err.textContent = 'Purpose is required.'; var ei = f.querySelector('#te'); if (ei) ei.focus(); return; }
    }
    if (n >= 3){
      var mu = (f.querySelector('#tmuni') || {}).value || '', ds = ((f.querySelector('#tdst') || {}).value || '').trim();
      if (mu === 'Outside Camarines Norte' && !ds){ toStepGo(2, true); if (err) err.textContent = 'Enter the city or venue outside Camarines Norte.'; var di = f.querySelector('#tdst'); if (di) di.focus(); return; }
      if (!mu && !ds){ toStepGo(2, true); if (err) err.textContent = 'Pick a municipality or enter a venue.'; return; }
      if (f.querySelector('#toEvBox input[type=radio][name=eventId]') && !f.querySelector('#toEvBox input[type=radio][name=eventId]:checked')){ toStepGo(2, true); if (err) err.textContent = 'Pick which event this travel order is for.'; return; }
    }
  }
  TO.step = Math.max(1, Math.min(3, n));
  f.querySelectorAll('.to-pane').forEach(function(p){ p.hidden = +p.dataset.step !== TO.step; });
  f.querySelectorAll('.to-step').forEach(function(b){ var s = +b.dataset.s; if (s === TO.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('is-done', s < TO.step); var sn = b.querySelector('.to-snum'); if (sn) sn.textContent = s < TO.step ? '✓' : String(s); });
  var lbl = document.getElementById('toStepLbl'), sub = document.getElementById('toStepSub');
  var toNum = TO.fromEvent ? TO.step + 3 : TO.step, toTot = TO.fromEvent ? 6 : 3;
  if (lbl) lbl.textContent = 'Step ' + toNum + ' of ' + toTot;
  if (sub) sub.textContent = ['Details', 'Location', 'People'][TO.step - 1];
  var fill = document.getElementById('toProgFill'); if (fill) fill.style.width = (toNum / toTot * 100) + '%';
  var bPrev = document.getElementById('toBtnPrev'), bNext = document.getElementById('toBtnNext'), bSub = document.getElementById('toBtnSubmit');
  if (bPrev) bPrev.hidden = TO.step === 1;
  if (bNext) bNext.hidden = TO.step === 3;
  if (bSub) bSub.hidden = TO.step !== 3;
}
document.addEventListener('submit', function(ev){
  var f = ev.target && ev.target.closest && ev.target.closest('form[data-form="saveTO"]');
  if (!f || (TO.step || 1) >= 3) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  toStepGo((TO.step || 1) + 1);
}, true);
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="toStepNext"],[data-act="toStepPrev"],[data-act="toStepJump"],[data-act="toNewTask"]'); if (!t) return;
  var a = t.dataset.act;
  if (a === 'toStepNext') return toStepGo((TO.step || 1) + 1);
  if (a === 'toStepPrev') return toStepGo((TO.step || 1) - 1, true);
  if (a === 'toStepJump') return toStepGo(+t.dataset.s, +t.dataset.s < (TO.step || 1));
  if (a === 'toNewTask'){
    var to = S.travelOrders.filter(function(x){ return x.id === t.dataset.id; })[0]; if (!to || typeof taskModal !== 'function') return;
    var jobs = typeof toJobs === 'function' ? toJobs(to) : {}, jVals = Object.keys(jobs).map(function(k){ return jobs[k]; });
    var tpl = jVals.indexOf('Video Documentation') >= 0 ? 'video' : jVals.indexOf('Photo Documentation') >= 0 ? 'photo' : jVals.indexOf('News and Write-up') >= 0 ? 'release' : 'pubmat';
    var cleanT = String(to.event || '').replace(/^to\s+(cover|document|livestream|attend|join|assist( in)?|serve as emcee (for|of)|emcee|facilitate|support)\s+(the\s+)?/i, '');
    cleanT = cleanT.charAt(0).toUpperCase() + cleanT.slice(1);
    closeModal();
    taskModal(null, { toId: to.id, eventId: to.eventId || '', title: cleanT, due: to.dateTo || to.dateFrom, reqType: to.reqType || 'PGCN', reqName: to.reqName || '', assignees: (to.usernames || []).slice(), template: tpl });
  }
});
document.addEventListener('input', function(ev){ if (ev.target && (ev.target.id === 'tdst' || ev.target.id === 'tmuni')) toLocSync(); });
document.addEventListener('change', function(ev){ if (ev.target && ev.target.id === 'tmuni') toLocSync(); });
function drawChips(){
  var box = document.getElementById('toChips'); if (!box) return;
  box.innerHTML = TO.names.map(function(n, i){ return '<span class="chip on">' + esc(n) + '<button type="button" data-act="toDrop" data-i="' + i + '" aria-label="Remove ' + esc(n) + '">' + ic('x') + '</button></span>'; }).join('');
  var from = (document.getElementById('tf') || {}).value, to = (document.getElementById('tt') || {}).value || from, warn = [];
  TO.names.forEach(function(n){ var u = S.users.filter(function(x){ return sameName(x.name, n); })[0]; if (!u || !from) return;
    for (var d = from; d <= to; d = addDays(d, 1)){ var s = statusOn(u.username, d); if (s && !(s.kind === 'to' && s.ref.id === TO.id)){ warn.push(n + ' is ' + (s.kind === 'to' ? 'on another travel order (' + s.label + ')' : s.kind === 'leave' ? 'on leave' : 'on a day off') + ' on ' + fDate(d, { month:'short', day:'numeric' })); break; } } });
  document.getElementById('toWarn').innerHTML = warn.length ? '<div class="warn-note">' + ic('clock') + '<span>' + warn.map(esc).join('<br>') + '</span></div>' : '';
}
function addName(n){ n = String(n || '').trim().replace(/\s+/g, ' ').toUpperCase(); if (n && TO.names.indexOf(n) < 0) TO.names.push(n); var i = document.getElementById('tp'); if (i){ i.value = ''; i.focus(); } showSug(''); drawChips(); }
function showSug(q){
  var ul = document.getElementById('toSug'), tp = document.getElementById('tp'); if (!ul) return;
  q = q.trim().toLowerCase();
  var list = q ? S.users.filter(function(u){ return u.active && TO.names.indexOf(u.name.toUpperCase()) < 0 && (u.name.toLowerCase().indexOf(q) >= 0 || u.username.indexOf(q) >= 0); }).slice(0, 6) : [];
  ul.innerHTML = list.map(function(u, i){ return '<li id="toSugOpt-' + i + '" role="option" data-pick="' + esc(u.name) + '"' + (i === 0 ? ' aria-selected="true"' : '') + '><b>' + esc(u.name.toUpperCase()) + '</b><span class="hint">' + esc((divOf(u.division) || {}).short || '') + '</span></li>'; }).join('') +
    (q && !list.some(function(u){ return u.name.toLowerCase() === q; }) ? '<li id="toSugOpt-' + list.length + '" role="option" data-pick="' + esc(q) + '"' + (list.length ? '' : ' aria-selected="true"') + '>Add “' + esc(q.toUpperCase()) + '”<span class="hint">not in the staff list</span></li>' : '');
  ul.hidden = !ul.innerHTML;
  if (tp){ tp.setAttribute('aria-expanded', String(!ul.hidden)); tp.setAttribute('aria-activedescendant', ul.hidden ? '' : 'toSugOpt-0'); }
}
function toManageModal(id){
  var t = S.travelOrders.filter(function(x){ return x.id === id; })[0]; if (!t) return;
  M = { id: id };
  modal('Prepare travel order', clashNote(t) + '<div class="copybox" id="toCopyText">' + esc(toText(t)).replace(/\n/g, '<br>') + '</div><button type="button" class="btn btn-sm btn-ghost" data-act="toCopy" data-id="' + id + '">' + ic('list') + 'Copy for the document</button>' + dayoffHint(t) +
    '<div class="field"><label for="tno">TO number <span class="hint">(optional)</span></label><input class="input" id="tno" name="toNo" value="' + esc(t.toNo) + '" maxlength="40" placeholder="e.g. PIO-2026-11-014"></div>' +
    '<div class="field"><label for="tdp">Date prepared</label><input class="input" id="tdp" name="datePrepared" type="date" value="' + esc(t.datePrepared || today()) + '"><span class="hint">Printed at the top of the travel order.</span></div>' +
    '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="label" style="margin-bottom:6px">Will a TEV (Travel Expense Voucher) be made?</legend><div class="seg">' +
      [['Yes','Yes','Prepare a TEV'],['No','No','No TEV needed'],['','Not yet','Decide later']].map(function(o, i){ return '<input type="radio" name="tev" id="tv' + i + '" value="' + o[0] + '"' + ((t.toType === 'dayoff' && !t.tev ? 'No' : t.tev) === o[0] ? ' checked' : '') + '><label for="tv' + i + '"><b>' + o[1] + '</b><small>' + o[2] + '</small></label>'; }).join('') + '</div></fieldset>' +
    '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="label" style="margin-bottom:6px">Status</legend><div class="seg">' +
      [['Prepared','Prepared','Document is done'],['Cancelled','Cancelled','Event dropped']].map(function(o, i){ return '<input type="radio" name="status" id="ts' + i + '" value="' + o[0] + '"' + ((t.status === 'Cancelled' ? 'Cancelled' : 'Prepared') === o[0] ? ' checked' : '') + '><label for="ts' + i + '"><b>' + o[1] + '</b><small>' + o[2] + '</small></label>'; }).join('') + '</div></fieldset>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">' + (t.status === 'Filed' ? ic('check') + 'Prepare' : 'Save') + '</button>', 'toStatus');
}
function copyText(text){
  var done = function(){ toast('Copied. Paste it into the document.'); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  function fallback(){ var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch(e){ toast('Select the text and copy it.'); } ta.remove(); }
}

/* ----- leaves ----- */
function creditCells(u){
  var b = leaveBal(u.username);
  return { b: b, html: '<td class="r num"><b>' + (b.set ? fD(b.vl) : '—') + '</b></td><td class="r num"><b>' + (b.set ? fD(b.sl) : '—') + '</b></td><td class="r num">' + fD(b.left('SPL')) + '</td><td class="r num">' + fD(b.left('WL')) + '</td><td class="r num">' + frac(b.used.FL || 0) + ' / 5</td>' };
}
function viewLeaves(){
  var adm = isAdmin(), yr = today().slice(0,4);
  if (!adm){
    if (!hasLeaves()){
      var bw = leaveBal(S.me.username), mw = S.leaves.filter(function(l){ return l.username === S.me.username; }).sort(function(x,y){ return x.dateFrom < y.dateFrom ? 1 : -1; });
      return { eyebrow: 'Leaves · ' + esc(S.me.empType || 'JO'), title: 'My wellness leave', sub: 'Job order and COS workers get ' + wellCap() + ' days of wellness leave a year (up to 3 days in a row). The admin records them here.',
        body: '<div class="grid"><div class="tiles span-12">' + tile('Wellness left', fD(bw.left('WL')), 'In ' + yr + ' (' + wellCap() + ' a year)', '', 'plane') + tile('Wellness used', fD(bw.used.WL || 0), 'In ' + yr, '', 'history') + '</div>' +
          panel('Leave history', 'history', mw.length ? '<ul class="list">' + mw.map(leaveRow).join('') + '</ul>' : empty('plane', 'No wellness leave recorded', 'Leaves the admin records will show here.'), '', 'span-12') + '</div>' };
    }
    var b = leaveBal(S.me.username), mine = S.leaves.filter(function(l){ return l.username === S.me.username; }).sort(function(x,y){ return x.dateFrom < y.dateFrom ? 1 : -1; });
    return { eyebrow: 'Leaves · ' + esc(S.me.empType), title: 'My leave credits', sub: b.set ? 'Balances as of today. Vacation and sick leave grow by 1.25 days each month.' : 'An admin has not set your starting balances yet.',
      body: '<div class="grid"><div class="tiles span-12">' + tile('Vacation leave', b.set ? fD(b.vl) : '—', 'Includes forced leave', '', 'sun') + tile('Sick leave', b.set ? fD(b.sl) : '—', '+1.25 days a month', '', 'shield') +
        tile('Special privilege', fD(b.left('SPL')), 'Left in ' + yr + ' (3 a year)', '', 'star') + tile('Wellness', fD(b.left('WL')), 'Left in ' + yr + ' (' + wellCap() + ' a year)', '', 'plane') + '</div>' +
        '<div class="span-12 info-note">' + ic('flag') + '<span>Mandatory/forced leave taken this year: ' + frac(b.used.FL || 0) + ' of 5 days. Leaves are filed on CS Form No. 6 as usual; the admin records them here.</span></div>' +
        panel('Leave history', 'history', mine.length ? '<ul class="list">' + mine.map(leaveRow).join('') + '</ul>' : empty('plane', 'No leaves recorded', 'Leaves the admin records will show here.'), '', 'span-12') + '</div>' };
  }
  var staff = S.users.filter(function(u){ return u.active && hasLeaves(u) && (S.dashDiv === 'all' || u.division === S.dashDiv); }).sort(byDiv);
  var wl = S.users.filter(function(u){ return u.active && wlOnly(u) && (S.dashDiv === 'all' || u.division === S.dashDiv); }).sort(byDiv);
  var recent = S.leaves.slice().sort(function(x,y){ return x.createdAt < y.createdAt ? 1 : -1; }).slice(0, 30);
  return { eyebrow: 'Leaves', title: 'Leave credits', sub: 'Leave credits for regular and casual staff. Vacation and sick leave grow 1.25 days a month.',
    actions: '<button class="btn btn-sun" data-act="leaveNew">' + ic('plus') + 'Record leave</button>',
    body: '<div class="grid">' + panel('Balances', 'shield', staff.length ? '<div class="table-wrap"><table class="cards"><thead><tr><th>Employee</th><th class="r">Vacation</th><th class="r">Sick</th><th class="r">SPL left</th><th class="r">Wellness left</th><th class="r">Forced taken</th><th></th></tr></thead><tbody>' +
        staff.map(function(u){ var c = creditCells(u); return '<tr data-grp="' + esc(u.division) + '"><td><b>' + esc(u.name) + '</b><div class="hint">' + esc(u.empType) + (c.b.set ? ' · as of ' + mShort(c.b.asOf) + ' ' + c.b.asOf.slice(0,4) : ' · <b style="color:var(--gold)">balances not set</b>') + '</div></td>' + c.html +
          '<td class="r"><div class="row-btns" style="justify-content:flex-end"><button class="btn btn-sm btn-ghost" data-act="leaveNew" data-u="' + esc(u.username) + '">' + ic('plus') + 'Leave</button><button class="btn btn-sm btn-ghost" data-act="credits" data-u="' + esc(u.username) + '">' + ic('edit') + 'Balances</button></div></td></tr>'; }).join('') + '</tbody></table></div>'
        : empty('users', 'No regular or casual staff', 'Set each person’s employment type in Staff. Leave credits apply to regular and casual employees.'), divSelect('dashDiv', S.dashDiv, 'Filter by division', true), 'span-12') +
      panel('Wellness leave · Job order and COS', 'plane', wl.length ? '<div class="table-wrap"><table class="cards"><thead><tr><th>Employee</th><th class="r">Used in ' + yr + '</th><th class="r">Left</th><th></th></tr></thead><tbody>' +
        wl.map(function(u){ var b = leaveBal(u.username); return '<tr data-grp="' + esc(u.division) + '"><td><b>' + esc(u.name) + '</b><div class="hint">' + esc(u.empType || 'JO') + '</div></td><td class="r num">' + fD(b.used.WL || 0) + '</td><td class="r num"><b>' + fD(b.left('WL')) + '</b> / ' + wellCap() + '</td>' +
          '<td class="r"><button class="btn btn-sm btn-ghost" data-act="leaveNew" data-u="' + esc(u.username) + '">' + ic('plus') + 'Wellness</button></td></tr>'; }).join('') + '</tbody></table></div>'
        : empty('users', 'No job order or COS staff', 'Wellness leave for JO and COS shows here.'), '', 'span-12') +
      panel('Recently recorded', 'history', recent.length ? '<ul class="list">' + recent.map(function(l){ return leaveRow(l, true); }).join('') + '</ul>' : empty('plane', 'No leaves recorded yet', 'Use Record leave after a leave is approved.'), '<button class="btn btn-sm btn-ghost" data-act="exportLeaves">' + ic('download') + 'CSV</button>', 'span-12') + '</div>' };
}
function leaveRow(l, showName){
  var adj = /^ADJ/.test(l.type);
  return '<li class="row"><span class="mark ' + (adj ? 'act' : 'use') + '">' + ic(adj ? 'edit' : 'plane') + '</span><div class="body"><div class="t">' + (showName ? esc(userName(l.username)) + ' · ' : '') + esc(leaveName(l.type)) + '</div><div class="m">' + (adj ? esc(l.note) + ' · ' + fDate(l.dateFrom) : fRange(l.dateFrom, l.dateTo, { weekday:'short', month:'short', day:'numeric', year:'numeric' }) + (l.note ? ' · ' + esc(l.note) : '')) + '</div></div>' +
    '<span class="amt ' + (adj && l.days > 0 ? 'plus' : 'minus') + '">' + (adj ? (l.days > 0 ? '+' : '−') : '') + frac(Math.abs(l.days)) + 'd</span>' + (isAdmin() ? '<button class="icon-btn" data-act="leaveDel" data-id="' + l.id + '" aria-label="Remove this record">' + ic('trash') + '</button>' : '') + '</li>';
}
function leaveModal(u){
  var staff = S.users.filter(function(x){ return x.active && canLeave(x); });
  if (!staff.length) return toast('Set employment types in Staff first.');
  u = u && staff.some(function(x){ return x.username === u; }) ? u : staff[0].username;
  var groups = [['Leave credits', ['VL','FL','SL']], ['Yearly allowances', ['SPL','WL','SOLO','SEL']], ['Special leaves', ['ML','PL','VAWC','SLBW','RL','STL','AL']], ['Other', ['LWOP']]];
  modal('Record leave', '<div class="field"><label for="lu2">Employee</label><select class="input" id="lu2" name="username">' + staff.map(function(x){ return '<option value="' + esc(x.username) + '"' + (x.username === u ? ' selected' : '') + '>' + esc(x.name) + ' · ' + esc(x.empType) + '</option>'; }).join('') + '</select></div>' +
    '<div class="field"><label for="lt">Type of leave</label><select class="input" id="lt" name="type">' + groups.map(function(g){ return '<optgroup label="' + g[0] + '">' + g[1].map(function(t){ return '<option value="' + t + '">' + esc(LEAVE_TYPES[t].name) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></div>' +
    '<div class="two"><div class="field"><label for="lf">From</label><input class="input" id="lf" name="dateFrom" type="date" value="' + today() + '" required></div><div class="field"><label for="lto">To</label><input class="input" id="lto" name="dateTo" type="date" value="' + today() + '" required></div></div>' +
    '<div class="field"><label for="ld">Days</label><input class="input num" id="ld" name="days" type="number" min="0.5" step="0.5" value="1" required><span class="hint" id="ldHint">Weekdays in the range, not counting holidays. Change it for half days.</span></div>' +
    '<div class="field"><label for="ln">Note <span class="hint">(optional, e.g. Form 6 control no.)</span></label><input class="input" id="ln" name="note" maxlength="160"></div><div id="lbal"></div>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Record leave</button>', 'recordLeave');
  leaveCheck(true);
}
function leaveCheck(recount){
  var u = (document.getElementById('lu2') || {}).value; if (!u) return;
  var sel = document.getElementById('lt'), only = wlOnly(userOf(u));
  Array.prototype.forEach.call(sel.options, function(o){ o.disabled = only && o.value !== 'WL'; o.hidden = o.disabled; });
  Array.prototype.forEach.call(sel.querySelectorAll('optgroup'), function(g){ g.hidden = only && !g.querySelector('option[value=WL]'); });
  if (only && sel.value !== 'WL') sel.value = 'WL';
  var t = sel.value, f = document.getElementById('lf'), to = document.getElementById('lto'), d = document.getElementById('ld'), r = LEAVE_TYPES[t];
  if (to.value < f.value) to.value = f.value;
  if (recount) d.value = workdaysBetween(f.value, to.value, r.calendar) || 1;
  document.getElementById('ldHint').textContent = r.calendar ? 'Calendar days in the range (maternity leave counts every day).' : 'Weekdays in the range, not counting holidays. Change it for half days.';
  var b = leaveBal(u, f.value.slice(0,4)), days = Number(d.value) || 0, msg = '', over = false;
  if (r.pool){ var left = r.pool === 'VL' ? b.vl : b.sl; msg = (r.pool === 'VL' ? 'Vacation' : 'Sick') + ' leave left: ' + fD(left) + (b.set ? '' : ' (balances not set)'); over = days > left + 1e-9; }
  var cap = t === 'WL' ? wellCap() : r.year; if (cap){ var l2 = Math.max(cap - (b.used[t] || 0), 0); msg += (msg ? ' · ' : '') + r.name + ' left this year: ' + fD(l2); over = over || days > l2 + 1e-9; }
  if (t === 'WL' && days > 3){ msg += ' · Wellness leave is up to 3 days in a row.'; over = true; }
  if (r.once) msg += (msg ? ' · ' : '') + 'Up to ' + r.once + ' days per ' + (t === 'AL' ? 'adoption' : 'occurrence') + '.';
  document.getElementById('lbal').innerHTML = (msg ? '<div class="' + (over ? 'warn-note' : 'info-note') + '">' + ic(over ? 'clock' : 'shield') + '<span>' + esc(msg) + (over ? '. Record the extra days as Leave Without Pay, or tick below if HR approved it.' : '') + '</span></div>' : '') +
    (over ? '<label class="keep"><input type="checkbox" name="override"> Record anyway (approved by HR)</label>' : '');
}
function creditsModal(u){
  var x = userOf(u), c = S.credits.filter(function(z){ return z.username === u; })[0] || { vl: '', sl: '', asOf: shiftMonth(curMonth(), -1) };
  M = { u: u };
  modal('Leave balances · ' + esc(x.name), '<p class="hint" style="margin:0">Copy these from the employee’s official leave card. From the month after, the app adds 1.25 days of vacation and sick leave every month.</p>' +
    '<div class="two"><div class="field"><label for="cv">Vacation leave</label><input class="input num" id="cv" name="vl" type="number" min="0" step="0.001" value="' + c.vl + '" required></div><div class="field"><label for="cs">Sick leave</label><input class="input num" id="cs" name="sl" type="number" min="0" step="0.001" value="' + c.sl + '" required></div></div>' +
    '<div class="field"><label for="ca">Balances as of the end of</label><input class="input" id="ca" name="asOf" type="month" value="' + c.asOf + '" required></div>' +
    '<div class="label">Adjust without resetting</div><div class="two"><div class="field"><label for="aj">Days (+ or −)</label><input class="input num" id="aj" type="number" step="0.001" placeholder="e.g. -0.5"></div><div class="field"><label for="ap2">Credit</label><select class="input" id="ap2"><option value="VL">Vacation</option><option value="SL">Sick</option></select></div></div>' +
    '<div class="field"><label for="ar2">Reason</label><input class="input" id="ar2" maxlength="120" placeholder="e.g. Tardiness deduction for October"></div><button type="button" class="btn btn-sm btn-ghost" data-act="adjust">' + ic('edit') + 'Save adjustment</button>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Save balances</button>', 'credits');
}

/* ----- dashboard widgets added by Overwatch ----- */
WIDGETS.admin.splice(2, 0, ['out', 'Who’s out today', 6], ['tos', 'Upcoming travel orders', 6]);
WIDGETS.employee.splice(2, 0, ['out', 'Who’s out today', 6], ['mytos', 'My travel orders', 6]);
WIDGETS.employee.push(['leave', 'My leave credits', 12]);
function outWidget(n){
  var td = today(), rows = S.users.filter(function(u){ return u.active; }).sort(byDiv).map(function(u){ return { u: u, s: statusOn(u.username, td) }; }).filter(function(r){ return r.s; });
  return panel('Who’s out today', 'users', rows.length ? '<ul class="list">' + rows.slice(0, 6).map(function(r){ return '<li data-grp="' + esc(r.u.division) + '" class="row avail"><span class="avatar">' + esc(initials(r.u.name)) + '</span><div class="body"><div class="t">' + esc(r.u.name) + '</div><div class="m">' + (r.s.kind === 'to' ? esc(r.s.ref.event) + (r.s.ref.destination ? ' · ' + esc(r.s.ref.destination) : '') : esc(r.u.empType)) + '</div></div>' + statusPill(r.s) + '</li>'; }).join('') + '</ul>'
    : empty('check', 'Everyone is in today', isWeekend(td) || holidayOn(td) ? 'It’s a non-working day anyway.' : 'No travel orders, leaves or days off today.'), '<button class="btn btn-sm btn-ghost" data-act="inOfficeModal">By division</button>', span(n));
}
function inOfficeModal(){
  var td = today(), staff = S.users.filter(function(u){ return u.active; }).sort(function(a, b){ return a.name < b.name ? -1 : 1; });
  var rows = staff.map(function(u){ return { u: u, s: statusOn(u.username, td) }; });
  var inN = rows.filter(function(r){ return !r.s; }).length, outN = rows.length - inN;
  var groups = S.divisions.map(function(d){ return { name: d.short || d.name, color: d.color, list: rows.filter(function(r){ return r.u.division === d.id; }) }; });
  var other = rows.filter(function(r){ return !S.divisions.some(function(d){ return d.id === r.u.division; }); });
  if (other.length) groups.push({ name: 'Other', color: '', list: other });
  var chips = '<div class="jb-chips" role="group" aria-label="Filter availability">' +
    '<button type="button" class="jb-chip" data-act="ioF" data-f="all" aria-pressed="true">All <span class="jb-cnt">' + rows.length + '</span></button>' +
    '<button type="button" class="jb-chip" data-act="ioF" data-f="in" aria-pressed="false">In office <span class="jb-cnt">' + inN + '</span></button>' +
    '<button type="button" class="jb-chip" data-act="ioF" data-f="out" aria-pressed="false">Out <span class="jb-cnt">' + outN + '</span></button></div>';
  var body = chips + groups.filter(function(g){ return g.list.length; }).map(function(g){
    var gIn = g.list.filter(function(r){ return !r.s; }).length;
    return '<div class="io-div"><div class="io-div-h"><span>' + (g.color ? '<i class="dot" style="background:' + esc(g.color) + '"></i>' : '') + esc(g.name) + '</span><b>' + gIn + ' / ' + g.list.length + ' in office</b></div>' +
      '<div class="io-list">' + g.list.map(function(r){
        var st = r.s, det = !st ? (r.u.position || r.u.empType || '') : (st.kind === 'to' ? (st.ref.destination || st.ref.event || 'On travel') : st.label);
        return '<div class="io-row" data-st="' + (st ? 'out' : 'in') + '">' + avatarHtml(r.u, 30) +
          '<div class="io-info"><b>' + esc(r.u.name) + '</b>' + (det ? '<small>' + esc(det) + '</small>' : '') + '</div>' +
          (st ? statusPill(st) : '<span class="pill Confirmed">In office</span>') + '</div>';
      }).join('') + '</div></div>';
  }).join('');
  modal('In the office today · ' + fDate(td, { month: 'short', day: 'numeric' }), body, '<button type="button" class="btn btn-primary" data-act="close">Done</button>');
}
function tosWidget(n, mine){
  var td = today(), list = activeTOs().filter(function(t){ return t.dateTo >= td && (!mine || t.usernames.indexOf(S.me.username) >= 0 || t.createdBy === S.me.username); }).sort(function(a,b){ return a.dateFrom < b.dateFrom ? -1 : 1; }).slice(0, 4);
  return panel(mine ? 'My travel orders' : 'Upcoming travel orders', 'route', list.length ? '<ul class="list">' + list.map(function(t){ return toMini(t); }).join('') + '</ul>' : empty('route', 'No travel orders coming up', 'File one when the team is sent to the field.', (canFileTO() ? '<button class="btn btn-ghost" data-act="toNew">' + ic('plus') + 'New travel order</button>' : '')), '<button class="btn btn-sm btn-ghost" data-go="travel">All</button>', span(n));
}
function leaveWidget(n){
  if (!hasLeaves()) return '';
  var b = leaveBal(S.me.username);
  return '<div class="tiles ' + span(n) + '">' + tile('Vacation leave', b.set ? fD(b.vl) : '—', b.set ? 'Includes forced leave' : 'Not set yet', '', 'sun', 'data-go="leaves"') + tile('Sick leave', b.set ? fD(b.sl) : '—', '+1.25 a month', '', 'shield', 'data-go="leaves"') + tile('Special privilege', fD(b.left('SPL')), 'Left this year', '', 'star', 'data-go="leaves"') + tile('Wellness', fD(b.left('WL')), 'Left this year', '', 'plane', 'data-go="leaves"') + '</div>';
}
(function(){
  var A = adminWidgets, E = empWidgets;
  adminWidgets = function(staff){ var w = A(staff); w.out = outWidget; w.tos = function(n){ return tosWidget(n, false); }; return w; };
  empWidgets = function(){ var w = E(); w.out = outWidget; w.mytos = function(n){ return tosWidget(n, true); }; w.leave = leaveWidget; return w; };
})();

/* ----- events for the new screens ----- */
document.addEventListener('click', function(ev){
  var p = ev.target.closest('[data-pick]'); if (p){ addName(p.dataset.pick); return; }
  var io = ev.target.closest('[data-act="inOfficeModal"]'); if (io) return inOfficeModal();
  var iof = ev.target.closest('[data-act="ioF"]'); if (iof){
    var m = document.getElementById('modal'), f = iof.dataset.f || 'all'; if (!m) return;
    m.querySelectorAll('[data-act="ioF"]').forEach(function(b){ b.setAttribute('aria-pressed', String(b === iof)); });
    m.querySelectorAll('.io-div').forEach(function(dv){
      var vis = 0;
      dv.querySelectorAll('.io-row').forEach(function(r){ var show = f === 'all' || r.dataset.st === f; r.hidden = !show; if (show) vis++; });
      dv.hidden = !vis;
    });
    return;
  }
  var t = ev.target.closest('[data-act]'); if (!t) return;
  var a = t.dataset.act;
  if (a === 'avPrev' || a === 'avNext'){ S.availDate = addDays(S.availDate || today(), a === 'avNext' ? 1 : -1); render(); }
  else if (a === 'avToday'){ S.availDate = today(); render(); }
  else if (a === 'toTab'){ S.toFilter = t.dataset.t; render(); }
  else if (a === 'toPer'){ S.toPer = t.dataset.p; if (!S.toAnchor) S.toAnchor = today(); render(); }
  else if (a === 'toNav'){ var dv = Number(t.dataset.d), an = S.toAnchor || today(); if ((S.toPer || 'week') === 'week') S.toAnchor = addDays(an, 7 * dv); else { var dm = pd(an); S.toAnchor = ymd(new Date(dm.getFullYear(), dm.getMonth() + dv, 1)); } render(); }
  else if (a === 'toSort'){ var cur = S.toSort || (S.toFilter === 'past' ? 'desc' : 'asc'); S.toSort = cur === 'desc' ? 'asc' : 'desc'; render(); }
  else if (a === 'toFTog'){ S.toFOpen = !S.toFOpen; render(); if (S.toFOpen){ var sq = document.getElementById('toQ'); if (sq) sq.focus(); } }
  else if (a === 'dayPop') dayPop(t.dataset.d);
  else if (a === 'evTile') evTileModal(t.dataset.f);
  else if (a === 'calKey'){ S.calKey = !S.calKey; render(); }
  else if (a === 'evPick'){ var pe = S.events.filter(function(x){ return x.id === t.dataset.id; })[0]; if (pe){ closeModal(); dayPop(pe.date); } }
  else if (a === 'evAssign'){ closeModal(); assignModal(t.dataset.id); }
  else if (a === 'notifs') notifModal();
  else if (a === 'notifOn'){ var inUpd = !!t.closest('.upd-done'); Promise.resolve(Notification.requestPermission()).then(function(p){ if (p === 'granted'){ lSet('pio_dn_' + S.me.username, '1'); nSet('notified', myAlerts().map(function(x){ return x.id; })); toast('Notifications are on'); } else toast('Notifications were not allowed'); if (!inUpd && document.querySelector('#modal .scrim')) notifModal(); }); }
  else if (a === 'notifOff'){ lSet('pio_dn_' + S.me.username, null); toast('Notifications are off'); if (document.querySelector('#modal .scrim')) notifModal(); }
  else if (a === 'invNew') invModal();
  else if (a === 'invEdit') invModal(t.dataset.id);
  else if (a === 'invOut') invOutModal(t.dataset.id);
  else if (a === 'invIn') act('checkinItem', { id: t.dataset.id }, 'Returned').catch(function(e){ toast(e.message); });
  else if (a === 'invRepair'){ busy(t, act('setItemStatus', { id: t.dataset.id, status: 'Repair' }, 'Sent for repair').then(closeModal)); }
  else if (a === 'invStatus') act('setItemStatus', { id: t.dataset.id, status: t.dataset.s }, 'Updated').catch(function(e){ toast(e.message); });
  else if (a === 'invDel'){ act('deleteItem', { id: t.dataset.id }, 'Equipment deleted').then(closeModal).catch(function(e){ toast(e.message); }); }
  else if (a === 'invF'){ var fromAlert = !!t.closest('.inv-alert'); S.invF = fromAlert ? t.dataset.f : (S.invF === t.dataset.f ? 'all' : t.dataset.f); render(); if (fromAlert){ var gl = document.getElementById('invQ'); if (gl) gl.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
  else if (a === 'evNew'){ if (t.dataset.d) S.selDay = t.dataset.d; closeModal(); evModal(); }
  else if (a === 'evEdit') evModal(t.dataset.id);
  else if (a === 'evDispatch'){ var de = S.events.filter(function(x){ return x.id === t.dataset.id; })[0]; if (de){ closeModal(); evDispatch(de); } }
  else if (a === 'evBack') evBackToDay();
  else if (a === 'evCancelYes'){ busy(t, act('setEventStatus', { id: t.dataset.id, status: 'Cancelled' }, 'Event cancelled').then(evBackToDay).catch(function(e){ toast(e.message); })); }
  else if (a === 'evConfirm' || a === 'evCancel' || a === 'evReopen'){ var es = a === 'evConfirm' ? 'Confirmed' : a === 'evCancel' ? 'Cancelled' : 'Pending'; if (a === 'evCancel') return evRemoveAsk(t.dataset.id, 'cancel'); act('setEventStatus', { id: t.dataset.id, status: es }, es === 'Confirmed' ? 'Event confirmed' : es === 'Cancelled' ? 'Event cancelled' : 'Event reopened').then(refreshPop).catch(function(e){ toast(e.message); }); }
  else if (a === 'evDelete' || a === 'evRemove') evRemoveAsk(t.dataset.id, a === 'evDelete' ? 'dup' : '');
  else if (a === 'dupReview') dupReview();
  else if (a === 'dupOpen'){ var dq = S.events.filter(function(x){ return x.id === t.dataset.id; })[0]; if (dq){ closeModal(); dayPop(dq.date); } }
  else if (a === 'dupKeep'){ t.disabled = true; act('mergeEvent', { id: t.dataset.drop, into: t.dataset.keep, note: 'From the duplicate review' }, 'Duplicate removed').then(dupReview).catch(function(e){ t.disabled = false; toast(e.message); }); }
  else if (a === 'dupNot'){ t.disabled = true; act('markNotDup', { id: t.dataset.a, other: t.dataset.b }, 'Marked as different events').then(dupReview).catch(function(e){ t.disabled = false; toast(e.message); }); }
  else if (a === 'toMarkPrinted'){ var mp = S.travelOrders.filter(function(x){ return x.id === t.dataset.id; })[0]; if (mp) markPrinted([mp]); }
  else if (a === 'toNew') toModal();
  else if (a === 'toEdit') toModal(t.dataset.id);
  else if (a === 'toManage') toManageModal(t.dataset.id);
  else if (a === 'toCopy'){ var to = S.travelOrders.filter(function(x){ return x.id === t.dataset.id; })[0]; if (to) copyText(toText(to)); }
  else if (a === 'toAddMe') addName(S.me.name);
  else if (a === 'toDrop'){ TO.names.splice(+t.dataset.i, 1); drawChips(); }
  else if (a === 'toDelete'){ busy(t, act('deleteTO', { id: t.dataset.id }, 'Travel order deleted').then(closeModal), 'merr'); }
  else if (a === 'leaveNew') leaveModal(t.dataset.u);
  else if (a === 'credits') creditsModal(t.dataset.u);
  else if (a === 'leaveDel'){ busy(t, act('deleteLeave', { id: t.dataset.id }, 'Leave record removed')); }
  else if (a === 'adjust'){ var dd = Number(document.getElementById('aj').value), rs = document.getElementById('ar2').value;
    busy(t, act('adjustLeave', { username: M.u, pool: document.getElementById('ap2').value, days: dd, note: rs }, 'Adjustment saved').then(closeModal), 'merr'); }
  else if (a === 'exportLeaves'){ download('leave-records-' + today() + '.csv', csv([['Employee','Type','From','To','Days','Note','Recorded by','Recorded at']].concat(S.leaves.map(function(l){ return [userName(l.username), leaveName(l.type), l.dateFrom, l.dateTo, l.days, l.note, l.createdBy, l.createdAt]; }))), 'text/csv'); toast('Leave records downloaded'); }
});
document.addEventListener('keydown', function(ev){
  if (ev.target.id !== 'tp') return;
  var ul = document.getElementById('toSug'), items = ul ? Array.prototype.slice.call(ul.querySelectorAll('li')) : [], cur = items.findIndex(function(li){ return li.getAttribute('aria-selected') === 'true'; });
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp'){ ev.preventDefault(); if (!items.length) return; var nx = (cur + (ev.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach(function(li, i){ li.setAttribute('aria-selected', String(i === nx)); }); ev.target.setAttribute('aria-activedescendant', items[nx].id || ''); }
  else if (ev.key === 'Enter'){ ev.preventDefault(); if (cur >= 0) addName(items[cur].dataset.pick); else if (ev.target.value.trim()) addName(ev.target.value); }
  else if (ev.key === 'Backspace' && !ev.target.value && TO.names.length){ TO.names.pop(); drawChips(); }
});
document.addEventListener('input', function(ev){
  if (ev.target.id === 'tp') showSug(ev.target.value);
  if (ev.target.id === 'ld') leaveCheck(false);
});
document.addEventListener('change', function(ev){
  var id = ev.target.id;
  if (id === 'avDate' && ev.target.value){ S.availDate = ev.target.value; render(); }
  if (id === 'toMine'){ S.toMine = ev.target.checked; render(); }
  if (id === 'calMine'){ S.calMine = ev.target.checked; render(); }
  if (id === 'invQ'){ S.invQ = ev.target.value.trim(); render(); }
  if (id === 'toQ'){ S.toQ = ev.target.value.trim(); render(); }
  if (id === 'toTy'){ S.toType = ev.target.value; render(); }
  if (id === 'tf' || id === 'tt') drawChips();
  if (id === 'lu2' || id === 'lt' || id === 'lf' || id === 'lto') leaveCheck(id !== 'lu2');
  if (ev.target.dataset.setemp){ var el = ev.target; el.disabled = true; act('setEmpType', { username: el.dataset.setemp, empType: el.value }, 'Employment type updated').then(function(){ if (document.getElementById('pemp')) personModal(el.dataset.setemp); }).catch(function(e){ toast(e.message); el.disabled = false; }); }
});
document.addEventListener('submit', function(ev){
  var f = ev.target.closest('form[data-form]'); if (!f) return;
  var kind = f.dataset.form, btn = f.querySelector('[type=submit]'), d = {};
  new FormData(f).forEach(function(v, k){ if (typeof v === 'string') d[k] = v; });
  var p;
  if (kind === 'saveTO'){ var pend = document.getElementById('tp').value.trim(); if (pend) addName(pend); d.names = TO.names.join('\n'); d.id = TO.id; p = act('saveTO', d, TO.id ? 'Travel order saved' : 'Travel order filed. An admin will prepare it.').then(closeModal); }
  else if (kind === 'toStatus'){ d.id = M.id; p = act('setTOStatus', d, 'Travel order updated').then(closeModal); }
  else if (kind === 'recordLeave'){ d.override = !!d.override; p = act('recordLeave', d, 'Leave recorded').then(closeModal); }
  else if (kind === 'credits'){ d.username = M.u; p = act('setCredits', d, 'Balances saved').then(closeModal); }
  if (p) busy(btn, p, 'merr');
});

/* =====================================================================
   PIO Overwatch: TEVs, leave-first dashboards, printing travel orders,
   calendar events overview and quick picks for logging offsets
   ===================================================================== */
ICONS.peso = '<path d="M7 21V3h5.5a5 5 0 0 1 0 10H7"/><path d="M4 7h16M4 10h16"/>';
var PESO_FMT = new Intl.NumberFormat('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function peso(n){ return '₱' + PESO_FMT.format(Number(n) || 0); }
function toOf(id){ return S.travelOrders.filter(function(t){ return t.id === id; })[0]; }


/* filter the notifications by kind */
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="nFilter"]'); if (!t) return; S.nFilter = t.dataset.f; notifModal('list'); });
/* swap the list in place: the chips update at once, the old rows fade out quickly, the new ones rise in
   one after another, and the window eases to its new height instead of jumping */
function nfSwap(cur, html, f){
  document.querySelectorAll('#modal .nf-chip').forEach(function(c){ c.setAttribute('aria-pressed', c.dataset.f === f); });
  var tmp = document.createElement('div'); tmp.innerHTML = html; var next = tmp.firstChild;
  var token = (nfSwap.n = (nfSwap.n || 0) + 1);
  if (lessMotion() || !cur.animate){ cur.replaceWith(next); return; }
  cur.getAnimations().forEach(function(a){ a.finish(); });
  var h0 = cur.offsetHeight;
  cur.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, easing: 'ease-in', fill: 'forwards' }).finished.then(function(){
    if (token !== nfSwap.n || !cur.isConnected) return;
    cur.replaceWith(next);
    var h1 = next.offsetHeight;
    if (h0 !== h1) next.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
    next.style.overflow = 'hidden'; setTimeout(function(){ next.style.overflow = ''; }, 240);
    next.querySelectorAll('.nrow, p').forEach(function(r, i){ r.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: Math.min(i, 8) * 28, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); });
  });
}

/* ---------- day pop-up: step to the previous or next day ----------
   ← and → on the keyboard, or the arrows beside the date. The window stays open; only its contents
   slide over, in the direction of travel. */
(function(){
  var DP = dayPop;
  dayPop = function(k, inPlace){
    DP(k, inPlace);
    if (document.querySelector('#modal .modal.day-wide')) NAV_M.dayUnder = '';
    var h = document.querySelector('#modal .modal.day-wide .panel-h'); if (!h || h.querySelector('.day-nav')) return;
    var nav = document.createElement('div'); nav.className = 'day-nav'; nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', 'Change day');
    nav.innerHTML = '<button type="button" class="icon-btn" data-act="dayStep" data-n="-1" aria-label="Previous day" title="Previous day (← key)">' + ic('left') + '</button>' +
      '<button type="button" class="icon-btn" data-act="dayStep" data-n="1" aria-label="Next day" title="Next day (→ key)">' + ic('right') + '</button>';
    h.insertBefore(nav, h.querySelector('[data-act=close]'));
  };
})();
function dayStep(n, fromKey){
  if (!S.pop || !document.querySelector('#modal .modal.day-wide')) return;
  var k = addDays(S.pop, n), d = pd(k);
  S.selDay = k; S.cal = { y: d.getFullYear(), m: d.getMonth() };
  dayPop(k);
  var sc = document.querySelector('#modal .scrim'); if (sc) sc.classList.add('stay');   // no open animation: it is the same window
  var stat = document.getElementById('dayLive'); if (!stat){ stat = document.createElement('p'); stat.id = 'dayLive'; stat.className = 'sr'; stat.setAttribute('aria-live', 'polite'); document.body.appendChild(stat); }
  stat.textContent = fDate(k, { weekday:'long', month:'long', day:'numeric' });
  var b = document.querySelector('#modal [data-act="dayStep"][data-n="' + n + '"]'); if (b && !fromKey) b.focus({ preventScroll: true });
  var body = document.querySelector('#modal .panel-b'), t = document.getElementById('mt');
  if (lessMotion() || !body || !body.animate) return;
  var dx = n > 0 ? 18 : -18;
  [body, t].forEach(function(el){ if (el) el.animate([{ opacity: 0, transform: 'translateX(' + dx + 'px)' }, { opacity: 1, transform: 'none' }], { duration: MOTION.inMs, easing: MOTION.easeOut }); });
}
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="dayStep"]'); if (t) dayStep(+t.dataset.n); });
document.addEventListener('keydown', function(ev){
  if ((ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  if (!document.querySelector('#modal .modal.day-wide')) return;
  var tg = ev.target; if (tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable)) return;
  ev.preventDefault(); dayStep(ev.key === 'ArrowRight' ? 1 : -1, true);
});

/* ---------- no-shows: people on an order who did not report for work ----------
   On a travel order, a dispatch order, or the event card in the calendar. An admin marks it; anyone else reports it
   and an admin confirms. Marked days show in red, earn no offset, and the Payroll check on the Travel orders page
   lists them so those orders are held back on payroll day. */
ICONS.undo = '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>';
ICONS.noshow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6 1.3 0 2.5.4 3.5 1.1"/><path d="M16 15l5 5M21 15l-5 5"/></svg>';
function nsDays(days){ return days.map(function(d){ return fDate(d, { month: 'short', day: 'numeric' }); }).join(', '); }
/* days someone was reported for that an admin has not looked at yet (admins see every report; others their own) */
function nsReportsOf(kind, r, who){ return (S.nsReports || []).filter(function(x){ return x.status === 'Pending' && x.kind === kind && x.orderId === r.id && (who == null || x.who === who || sameName(x.who, who)); }); }
function nsWaiting(kind, r, who){ var out = []; nsReportsOf(kind, r, who).forEach(function(x){ x.days.forEach(function(d){ if (out.indexOf(d) < 0) out.push(d); }); }); return out.sort(); }
function nsChip(n, days, wait){ return '<span class="noshow' + (wait ? ' wait' : '') + '" title="' + (wait ? 'Reported as not reporting for work, waiting for an admin: ' : 'Did not report for work: ') + esc(nsDays(days)) + '">' + ic('noshow') + (wait ? '' : '<s>') + linkPerson(nameToUser(n), dispName(n)) + (wait ? '' : '</s>') + '<small>' + (wait ? 'Reported absent · waiting' : 'Did not report · ' + esc(nsDays(days))) + '</small></span>'; }
function nsCount(r){ return ((r && r.noShow) || []).filter(function(x){ return (x.days || []).length; }).length; }
function nsPill(t){ var n = nsCount(t); return n ? '<span class="pill ns-pill">' + ic('noshow') + n + ' did not report</span>' : ''; }
/* can this order be marked (admins) or reported (everyone else) yet? Once it has started; staff up to 60 days after */
function nsCan(kind, r){
  if (!S.me || !r) return false;
  var d0 = kind === 'ev' ? r.date : r.dateFrom, d1 = kind === 'ev' ? r.dateTo || r.date : r.dateTo;
  if (!d0 || d0 > today() || (!isAdmin() && addDays(d1, 60) < today())) return false;
  if (kind === 'ev') return evKind(r) === 'tasking' && r.status !== 'Cancelled' && ((r.assigned || []).length > 0 || nsCount(r) > 0);
  return r.status !== 'Cancelled' && r.toType !== 'dayoff' && (r.names || []).length > 0;
}
function nsLabel(rs){ var n = 0; rs.forEach(function(r){ n += nsCount(r); }); return isAdmin() ? (n ? 'No-shows (' + n + ')' : 'Mark no-show') : 'Report no-show'; }
function nsBtn(kind, r, sz){ return nsCan(kind, r) ? '<button type="button" class="btn ' + sz + ' btn-ghost" data-act="nsOpen" data-k="' + kind + '" data-id="' + esc(r.id) + '">' + ic('noshow') + nsLabel([r]) + '</button>' : ''; }
/* the orders behind an event card: its dispatch order, or the travel orders for it */
function nsTargets(e){ return evKind(e) === 'tasking' ? (nsCan('ev', e) ? [{ k: 'ev', r: e }] : []) : evLinked(e).filter(function(t){ return nsCan('to', t); }).map(function(t){ return { k: 'to', r: t }; }); }
function nsEvBtn(e){ var ts = nsTargets(e); return ts.length ? '<button type="button" class="btn btn-sm btn-ghost" data-act="nsEv" data-id="' + esc(e.id) + '">' + ic('noshow') + nsLabel(ts.map(function(x){ return x.r; })) + '</button>' : ''; }
/* the days someone on an event card did not report (confirmed), or was reported for (waiting) */
function evNoShow(e, p, waiting){
  if (!p.u && !p.name) return [];
  var out = [], add = function(ds){ ds.forEach(function(d){ if (out.indexOf(d) < 0) out.push(d); }); };
  if (evKind(e) === 'tasking') add(waiting ? nsWaiting('ev', e, p.u) : noShowDays(e, p.u));
  else { var x = userOf(p.u);
    evLinked(e).forEach(function(t){ (t.names || []).forEach(function(n){ if (x ? sameName(n, x.name) : dispName(n) === p.name) add(waiting ? nsWaiting('to', t, n) : noShowDays(t, n)); }); }); }
  var d = evDayFor(e); return d ? out.filter(function(y){ return y === d; }) : out.sort();
}
/* admins take a no-show back right on the event card: one Undo per order the shown days are marked on */
function nsUndoBtns(e, p){
  if (!isAdmin()) return '';
  var d = evDayFor(e), b = function(k, r, who){ var ds = noShowDays(r, who).filter(function(x){ return !d || x === d; }); if (!ds.length) return '';
    return '<button type="button" class="ns-undo" data-act="nsUndo" data-k="' + k + '" data-id="' + esc(r.id) + '" data-who="' + esc(who) + '" data-days="' + esc(ds.join(',')) + '" aria-label="Undo: ' + esc(p.name + ' did report for work on ' + nsDays(ds)) + '">' + ic('undo') + 'Undo</button>'; };
  if (evKind(e) === 'tasking') return p.u ? b('ev', e, p.u) : '';
  var x = userOf(p.u), out = '';
  evLinked(e).forEach(function(t){ (t.names || []).forEach(function(n){ if (x ? sameName(n, x.name) : dispName(n) === p.name) out += b('to', t, n); }); });
  return out;
}
/* the people on an order and the working days each could have reported, up to today */
function nsPeople(kind, r){
  var td = today(), out;
  if (kind === 'ev') out = (r.assigned || []).map(function(u){ var x = userOf(u);
    var ds = evDays(r).filter(function(d){ return d <= td && assignedOn(r, u, d) && [0, 6].indexOf(pd(d).getDay()) < 0; });
    return { who: u, name: x ? x.name : u, days: ds }; });
  else out = sortNames(r.names).map(function(n){ var ds = []; for (var d = r.dateFrom; d <= r.dateTo && d <= td && ds.length < 62; d = addDays(d, 1)) ds.push(d); return { who: n, name: dispName(n), days: ds }; });
  // days already marked always show, so they can be taken back (a weekend, a day no longer assigned, someone taken off the order)
  (r.noShow || []).forEach(function(m){ if (!(m.days || []).length) return;
    var p = out.filter(function(x){ return x.who === m.who; })[0];
    if (!p){ p = { who: m.who, name: kind === 'ev' ? ((userOf(m.who) || {}).name || m.who) : dispName(m.who), days: [] }; out.push(p); }
    m.days.forEach(function(d){ if (p.days.indexOf(d) < 0) p.days.push(d); }); p.days.sort(); });
  return out;
}
function nsModal(targets, focus){
  targets = targets.filter(function(x){ return nsCan(x.k, x.r); }); if (!targets.length) return toast('That order cannot be marked yet.');
  var adm = isAdmin(), first = targets[0].r;
  M = { nsT: targets.map(function(x){ return { k: x.k, id: x.r.id }; }), nsDay: !!(S.pop && document.querySelector('#modal .modal.day-wide')) ? S.pop : '' };
  var why = ((first.noShow || [])[0] || {}).why || '';
  var body = '<div class="sumbox"><b>' + esc(first.title || first.event) + '</b><span>' + (targets[0].k === 'ev' ? 'Dispatch order · ' : (targets.length > 1 ? targets.length + ' travel orders · ' : 'Travel order · ')) + fRange(first.date || first.dateFrom, first.dateTo || first.date, { weekday:'short', month:'short', day:'numeric' }) + '</span></div>' +
    (adm ? '<p class="hint" style="margin:0 0 10px">Tap the days a person <b>did not report for work</b>. Those days earn no offset, and the Payroll check on <b>Travel orders</b> lists the order so it is not given to them on payroll day.</p>'
         : '<div class="info-note" style="margin:0 0 10px">' + ic('shield') + '<span>Tap the days a person <b>did not report for work</b>. An admin confirms it before it counts.</span></div>') +
    targets.map(function(tg, ti){ var r = tg.r;
      return (targets.length > 1 ? '<div class="dsec">' + esc(sortNames(r.names).map(dispName).slice(0, 2).join(', ') + (r.names.length > 2 ? ' +' + (r.names.length - 2) : '')) + ' · ' + esc(fRange(r.dateFrom, r.dateTo, { month: 'short', day: 'numeric' })) + '</div>' : '') +
        nsPeople(tg.k, r).map(function(p){ var on = noShowDays(r, p.who), wt = nsWaiting(tg.k, r, p.who), fx = focus && focus.who && (tg.k === 'ev' ? p.who === focus.who : (userOf(focus.who) ? sameName(p.who, userOf(focus.who).name) : dispName(p.who) === focus.who));
          var pick = fx ? (focus.day && p.days.indexOf(focus.day) >= 0 ? focus.day : p.days.length === 1 ? p.days[0] : '') : '';
          return '<fieldset class="ad-row ns-row' + (fx ? ' focus' : '') + '"><legend><b>' + esc(p.name) + '</b></legend><div class="ad-days">' + (p.days.length ? p.days.map(function(d){
            var done = on.indexOf(d) >= 0, rep = wt.indexOf(d) >= 0, lock = !adm && done, chk = done || (!adm && rep) || d === pick;   // tapping a face ticks that person's day
            return '<label class="ad-day ns-day' + (rep && adm && !done ? ' rep' : '') + '"><input type="checkbox" data-ns="' + ti + '|' + esc(p.who) + '" value="' + d + '"' + (chk ? ' checked' : '') + (lock ? ' disabled' : '') + '><span>' + esc(fDate(d, { weekday: 'short', month: 'short', day: 'numeric' })) +
              '<small class="ns-y">' + (lock ? 'Confirmed' : adm ? 'Did not report' : 'Not there') + '</small><small class="ns-n">' + (rep && adm ? 'Reported absent' : 'Reported for work') + '</small></span></label>'; }).join('') : '<span class="hint">No working days on this order yet.</span>') + '</div></fieldset>'; }).join(''); }).join('') +
    '<div class="field" style="margin-top:12px"><label for="nsWhy">Note <span class="hint">(optional)</span></label><input class="input" id="nsWhy" maxlength="200" value="' + esc(adm ? why : '') + '" placeholder="For example: did not come, no word sent"></div>';
  modal(adm ? 'Who did not report for work?' : 'Report who did not report for work', body, '<button type="button" class="btn btn-ghost" data-act="' + (M.nsDay ? 'nsBack' : 'close') + '">' + (M.nsDay ? 'Back' : 'Cancel') + '</button><button class="btn btn-primary" type="submit">' + ic('check') + (adm ? 'Save' : 'Send to admin') + '</button>', 'noShow');
}
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="nsOpen"],[data-act="nsEv"],[data-act="nsPer"],[data-act="nsRev"],[data-act="nsBack"],[data-act="nsUndo"]'); if (!t) return;
  ev.stopPropagation(); var a = t.dataset.act;
  if (a === 'nsUndo'){ var ur = (t.dataset.k === 'ev' ? S.events : S.travelOrders).filter(function(x){ return x.id === t.dataset.id; })[0]; if (!ur) return;
    var gone = t.dataset.days.split(','), keep = noShowDays(ur, t.dataset.who).filter(function(d){ return gone.indexOf(d) < 0; });
    var inDay = S.pop && document.querySelector('#modal .modal.day-wide') ? S.pop : '';
    busy(t, act('markNoShow', { kind: t.dataset.k, id: ur.id, list: [{ who: t.dataset.who, days: keep }] }, 'Taken back. ' + (t.dataset.k === 'ev' ? userName(t.dataset.who) : dispName(t.dataset.who)) + ' is no longer marked for those days.').then(function(r){ if (inDay && document.querySelector('#modal .modal.day-wide')) dayPop(inDay, true); return r; })); return; }
  if (a === 'nsBack'){ var dk = M.nsDay; closeModal(); if (dk) dayPop(dk); return; }
  if (a === 'nsOpen'){ var r = (t.dataset.k === 'ev' ? S.events : S.travelOrders).filter(function(x){ return x.id === t.dataset.id; })[0]; if (r) nsModal([{ k: t.dataset.k, r: r }]); return; }
  if (a === 'nsEv'){ var e = S.events.filter(function(x){ return x.id === t.dataset.id; })[0]; if (!e) return;
    var fDay = S.pop && document.querySelector('#modal .modal.day-wide') ? S.pop : evDayFor(e);
    nsModal(nsTargets(e), t.dataset.who ? { who: t.dataset.who, day: fDay } : null);
    var fs = document.querySelector('#modal .ns-row.focus'); if (fs){ fs.scrollIntoView({ block: 'center' }); var fi = fs.querySelector('input:not(:disabled)'); if (fi) fi.focus({ preventScroll: true }); }
    return; }
  if (a === 'nsRev'){ var okk = t.dataset.ok === '1'; busy(t, act('reviewNoShow', { id: t.dataset.id, ok: okk }, okk ? 'Confirmed. The order is held back on payroll day.' : 'Report set aside')); return; }
  S.nsPer = addDays(+t.dataset.d > 0 ? nsRange().e : nsRange().s, +t.dataset.d > 0 ? 1 : -1); render(); }, true);
/* the Did not report filter: Month (default), Week or All */
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-act="nsMode"]'); if (!t) return; S.nsMode = t.dataset.m; render(); });
document.addEventListener('submit', function(ev){
  var f = ev.target.closest && ev.target.closest('form[data-form="noShow"]'); if (!f) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  var adm = isAdmin(), why = (document.getElementById('nsWhy') || {}).value || '', n = 0;
  var jobs = (M.nsT || []).map(function(tg, ti){
    var r = (tg.k === 'ev' ? S.events : S.travelOrders).filter(function(x){ return x.id === tg.id; })[0]; if (!r) return null;
    var list = nsPeople(tg.k, r).map(function(p){ return { who: p.who, days: [].filter.call(f.querySelectorAll('input[data-ns]'), function(i){ return i.dataset.ns === ti + '|' + p.who && i.checked && !i.disabled; }).map(function(i){ return i.value; }) }; });
    n += list.filter(function(x){ return x.days.length; }).length;
    return { k: tg.k, id: r.id, list: list };
  }).filter(Boolean);
  var go = jobs.reduce(function(c, j){ return c.then(function(){ return call(adm ? 'markNoShow' : 'reportNoShow', { kind: j.k, id: j.id, list: j.list, why: why }); }); }, Promise.resolve());
  var back = M.nsDay;
  busy(f.querySelector('[type=submit]'), go.then(function(){ closeModal(); toast(adm ? (n ? n + (n === 1 ? ' person' : ' people') + ' marked as not reporting' : 'No one is marked now') : (n ? 'Sent. An admin will confirm it.' : 'Your report was taken back')); render(); if (back) dayPop(back); }), 'merr');
}, true);
/* the "Did not report" tile on Travel orders (admins): people marked this pay period, and staff reports waiting.
   Like the other tiles it is a tab: it shows the Payroll check where the list of travel orders goes. */
function nsWaitCount(){ return (S.nsReports || []).filter(function(x){ return x.status === 'Pending'; }).length; }
function nsTile(){
  if (!isAdmin()) return '';
  var per = nsRange(), rows = nsInPeriod(per), ppl = {}, wait = nsWaitCount();
  rows.forEach(function(o){ ppl[o.kind + '|' + o.x.who] = 1; });
  var n = Object.keys(ppl).length, lab = nsRangeLab(per, true);
  var sub = (n ? 'Hold back on payroll · ' : 'Everyone reported · ') + lab + (wait ? ' · ' + wait + ' to confirm' : '');
  return tile('Did not report', String(n), esc(sub), n ? 'bad ns-tile' : wait ? 'warn ns-tile' : 'ns-tile', 'noshow',
    'data-act="toTab" data-t="noshow" aria-pressed="' + ((S.toFilter || 'upcoming') === 'noshow') + '" aria-label="Did not report: ' + n + (n === 1 ? ' person' : ' people') + ', ' + esc(lab) + (wait ? ', ' + wait + ' reports to confirm' : '') + '. Show the payroll check"');
}
/* links that open Travel orders on a given tile (the bell's "reports to confirm") */
document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-tofilter]'); if (t) S.toFilter = t.dataset.tofilter; }, true);
/* the dates the Did not report pane covers: a month (default), a week, or everything */
function nsMode(){ return S.nsMode || 'month'; }
function nsRange(){
  var m = nsMode(), d = S.nsPer || today();
  if (m === 'all') return { s: '0000-01-01', e: '9999-12-31', all: true };
  if (m === 'week'){ var w0 = addDays(d, -((pd(d).getDay() + 6) % 7)); return { s: w0, e: addDays(w0, 6), week: true }; }   // Monday to Sunday, like the travel order list
  var last = new Date(+d.slice(0, 4), +d.slice(5, 7), 0).getDate();
  return { s: d.slice(0, 8) + '01', e: d.slice(0, 8) + String(last), month: true };
}
function nsRangeLab(per, short){
  if (per.all) return 'All dates';
  if (per.month) return fDate(per.s, { month: short ? 'short' : 'long', year: 'numeric' });
  return fRange(per.s, per.e, { month: 'short', day: 'numeric', year: 'numeric' });
}
/* pay periods are half months: the 1st to the 15th, and the 16th to the end */
function nsPeriod(d){
  d = d || today(); var ym = d.slice(0, 8), last = new Date(+d.slice(0, 4), +d.slice(5, 7), 0).getDate();
  return +d.slice(8) <= 15 ? { s: ym + '01', e: ym + '15' } : { s: ym + '16', e: ym + String(last) };
}
function nsInPeriod(per){
  var rows = [], take = function(kind, r, label){ (r.noShow || []).forEach(function(x){ var ds = (x.days || []).filter(function(d){ return d >= per.s && d <= per.e; }); if (ds.length) rows.push({ kind: kind, r: r, x: x, days: ds, label: label }); }); };
  S.travelOrders.forEach(function(t){ if (t.status !== 'Cancelled') take('to', t, 'Travel order' + (t.toNo ? ' No. ' + t.toNo : '')); });
  S.events.forEach(function(e){ if (e.status !== 'Cancelled' && evKind(e) === 'tasking') take('ev', e, 'Dispatch order'); });
  return rows.sort(function(a, b){ return a.days[0] < b.days[0] ? -1 : 1; });
}
function nsOrderLink(kind, r){ return kind === 'to' ? linkTO(r) : '<button type="button" class="lnk" data-act="evPick" data-id="' + esc(r.id) + '">' + esc(r.title) + '</button>'; }
function nsWhoLabel(kind, who){ return kind === 'ev' ? linkPerson(who, (userOf(who) || {}).name || who) : linkPerson(nameToUser(who), dispName(who)); }
function nsPanel(){
  if (!isAdmin()) return '';
  var per = nsRange(), rows = nsInPeriod(per), lab = nsRangeLab(per), unit = per.month ? 'month' : 'week';
  var modes = [['month', 'Month'], ['week', 'Week'], ['all', 'All']];
  var wait = (S.nsReports || []).filter(function(x){ return x.status === 'Pending'; }).map(function(x){ var r = (x.kind === 'ev' ? S.events : S.travelOrders).filter(function(y){ return y.id === x.orderId; })[0]; return r ? { x: x, r: r } : null; }).filter(Boolean);
  return '<section class="panel ns-panel' + (rows.length || wait.length ? ' has' : '') + '" id="nsPanel" aria-labelledby="nsH"><div class="panel-h"><div><b id="nsH">' + ic('noshow') + 'Payroll check' + (rows.length ? ' · ' + rows.length + ' to hold back' : '') + '</b><span class="hint">' + (rows.length ? 'Do not give these orders on payroll day: the people did not report for work.' : 'No one on a travel order or dispatch order was marked as not reporting.') + '</span></div>' +
    '</div><div class="panel-h ns-tools"><div class="tabs" role="group" aria-label="Show">' + modes.map(function(x){ return '<button type="button" data-act="nsMode" data-m="' + x[0] + '" aria-pressed="' + (nsMode() === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    (per.all ? '<b class="ns-all">All dates</b>' : '<div class="row-btns to-nav"><button type="button" class="icon-btn" data-act="nsPer" data-d="-1" aria-label="Previous ' + unit + '">' + ic('left') + '</button><b>' + esc(lab) + '</b><button type="button" class="icon-btn" data-act="nsPer" data-d="1" aria-label="Next ' + unit + '">' + ic('right') + '</button></div>') + '</div>' +
    (wait.length ? '<div class="ns-sub">' + ic('flag') + 'Reported by staff, waiting for you (' + wait.length + ')</div><ul class="ns-rows">' + wait.map(function(o){
      return '<li class="wait"><div class="ns-who">' + nsWhoLabel(o.x.kind, o.x.who) + '<span class="ns-d">' + ic('noshow') + 'Reported absent · ' + esc(nsDays(o.x.days)) + '</span></div>' +
        '<div class="ns-what">' + (o.x.kind === 'ev' ? 'Dispatch order' : 'Travel order') + ': ' + nsOrderLink(o.x.kind, o.r) + ' · reported by ' + esc(userName(o.x.username)) + (o.x.why ? ' · <i>' + esc(o.x.why) + '</i>' : '') + '</div>' +
        '<div class="ns-acts"><button type="button" class="btn btn-sm btn-ghost" data-act="nsRev" data-id="' + esc(o.x.id) + '" data-ok="0">Not true</button><button type="button" class="btn btn-sm btn-primary" data-act="nsRev" data-id="' + esc(o.x.id) + '" data-ok="1">' + ic('check') + 'Confirm</button></div></li>'; }).join('') + '</ul>' : '') +
    (rows.length ? (wait.length ? '<div class="ns-sub">' + ic('noshow') + 'Did not report · ' + esc(lab) + '</div>' : '') + '<ul class="ns-rows">' + rows.map(function(o){
      return '<li><div class="ns-who">' + nsWhoLabel(o.kind, o.x.who) + '<span class="ns-d">' + ic('noshow') + 'Did not report · ' + esc(nsDays(o.days)) + '</span></div>' +
        '<div class="ns-what">' + esc(o.label) + ': ' + nsOrderLink(o.kind, o.r) + (o.x.why ? ' · <i>' + esc(o.x.why) + '</i>' : '') + (o.x.reportedBy ? ' · reported by ' + esc(userName(o.x.reportedBy)) : '') + '</div>' +
        '<div class="ns-acts"><button type="button" class="btn btn-sm btn-ghost" data-act="nsUndo" data-k="' + o.kind + '" data-id="' + esc(o.r.id) + '" data-who="' + esc(o.x.who) + '" data-days="' + esc(o.days.join(',')) + '">' + ic('undo') + 'Undo</button><button type="button" class="btn btn-sm btn-ghost" data-act="nsOpen" data-k="' + o.kind + '" data-id="' + esc(o.r.id) + '">' + ic('edit') + 'Change</button></div></li>'; }).join('') + '</ul>' : '') + '</section>';
}
