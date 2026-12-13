/* =====================================================================
   v133: job tags and the accomplishment report.
   - In Assign people and travel orders, each person can carry a job (Photo, Video, Livestream,
     Write-up, Emcee). Tapping a job shows only the people with that skill.
   - Every month each person has an accomplishment report, drafted from their travel orders,
     dispatches, finished task steps and daily notes. They edit it, save it and print it in the
     office format. Admins can edit and print anyone's.
   ===================================================================== */
var JOB_SHORT = { 'Photo Documentation': 'Photo', 'Video Documentation': 'Video', 'Livestreaming': 'Livestream', 'News and Write-up': 'Write-up', 'Emcee or Hosting': 'Emcee' };
var JOB_VERB = { 'Photo Documentation': 'Took photo documentation of', 'Video Documentation': 'Took video documentation of', 'Livestreaming': 'Livestreamed',
  'News and Write-up': 'Wrote news and write-ups on', 'Emcee or Hosting': 'Served as emcee or host of', '': 'Covered' };
var JOBSEL = {}, JOBCTX = { needs: [] };

/* the job that fits a person best: the first need of the event their skills cover */
function jobFit(u, needs){
  var sk = skillsOf(u);
  for (var i = 0; i < (needs || []).length; i++){ var want = NEED_SKILL[needs[i]]; if (want && want.some(function(s){ return sk.indexOf(s) >= 0; })) return needs[i]; }
  return '';
}
function jobSel(key, val, who, ctx){
  return '<select class="jb-sel" data-jk="' + esc(key) + '" data-jc="' + ctx + '" aria-label="Job of ' + esc(who) + '"><option value="">No job</option>' +
    JOB_NEEDS.map(function(n){ return '<option value="' + esc(n) + '"' + (val === n ? ' selected' : '') + '>' + esc(JOB_SHORT[n]) + '</option>'; }).join('') + '</select>';
}
/* who does what on an event: its own tags, then any tags on its travel orders */
function evJobs(e){
  var out = {};
  evLinked(e).forEach(function(t){ Object.keys(t.jobs || {}).forEach(function(n){ var u = nameToUser(n); if (u) out[u.username || u] = t.jobs[n]; }); });
  Object.keys(e.jobs || {}).forEach(function(u){ out[u] = e.jobs[u]; });
  return out;
}
function toJobs(t){
  var out = {}, ev = t.eventId && S.events.filter(function(x){ return x.id === t.eventId; })[0];
  (t.names || []).forEach(function(n){ var j = (t.jobs || {})[n]; if (!j && ev && ev.jobs){ var u = nameToUser(n); u = u && (u.username || u); if (u && ev.jobs[u]) j = ev.jobs[u]; } if (j) out[n] = j; });
  return out;
}

/* ---------- the "Needed" chips above the people list ---------- */
function jobChips(needs){
  var list = needs.filter(function(n){ return JOB_NEEDS.indexOf(n) >= 0; });
  JOB_NEEDS.forEach(function(n){ if (list.indexOf(n) < 0) list.push(n); });
  return '<div class="jb-need" role="group" aria-label="Show people who can do a job"><span class="jb-nl">Show who can do</span>' + list.map(function(n){
    return '<button type="button" class="jb-chip' + (needs.indexOf(n) >= 0 ? ' is-needed' : '') + '" data-act="ppkNeed" data-n="' + esc(n) + '" aria-pressed="false"' + (needs.indexOf(n) >= 0 ? ' title="Needed for this event"' : '') + '>' + esc(JOB_SHORT[n]) + '</button>'; }).join('') + '</div>';
}
function jobRowsTag(box){
  box.querySelectorAll('.ppk-row').forEach(function(r){ var cb = r.querySelector('input[name=user], input.ppk-to'); var u = cb && userOf(cb.value); r.dataset.sk = skillsOf(u).join('|'); });
}
ppkApply = function(box){
  var q = (box.querySelector('.ppk-q') || {}).value || '', f = box.dataset.f || 'all', need = box.dataset.need || '', want = NEED_SKILL[need] || [], words = q.trim().toLowerCase().split(/\s+/).filter(Boolean), any = false;
  box.querySelectorAll('.ppk-row').forEach(function(r){
    var on = r.querySelector('input:checked'), sk = (r.dataset.sk || '').split('|'), hit = words.every(function(w){ return r.dataset.q.indexOf(w) >= 0; }) &&
      (f === 'all' || (f === 'free' && r.dataset.free === '1') || (f.indexOf('div:') === 0 && r.dataset.div === f.slice(4))) &&
      (!need || want.some(function(s){ return sk.indexOf(s) >= 0; }));
    r.hidden = !hit && !on; if (!r.hidden) any = true; });
  box.querySelectorAll('.ppk-h').forEach(function(h){ var n = h.nextElementSibling, vis = false; while (n && !n.classList.contains('ppk-h')){ if (!n.hidden) vis = true; n = n.nextElementSibling; } h.hidden = !vis; });
  var none = box.querySelector('.ppk-none'); if (none){ none.hidden = any; none.textContent = need && !any ? 'No one has the ' + JOB_SHORT[need].toLowerCase() + ' skill yet. Add it in Staff skills.' : 'No one matches.'; }
};
/* the picked list on Assign people: each person with their job */
ppkPicked = function(box){
  var bar = box.querySelector('.ppk-picked'); if (!bar) return;
  var on = [].slice.call(box.querySelectorAll('.ppk-row input:checked'));
  on.forEach(function(cb){ if (!Object.prototype.hasOwnProperty.call(JOBSEL, cb.value)) JOBSEL[cb.value] = box.dataset.need || jobFit(userOf(cb.value), JOBCTX.needs); });
  bar.innerHTML = on.length ? '<span class="ppk-pl">Picked · ' + on.length + '</span>' + on.map(function(cb){ var u = userOf(cb.value), nm = u ? shortName(u) : cb.value;
      return '<span class="chip on jb-pick">' + esc(nm) + jobSel(cb.value, JOBSEL[cb.value] || '', u ? u.name : cb.value, 'ev') + '<button type="button" data-act="ppkDrop" data-u="' + esc(cb.value) + '" aria-label="Remove ' + esc(u ? u.name : cb.value) + '">' + ic('x') + '</button></span>'; }).join('')
    : '<span class="ppk-pl">No one picked yet</span>';
};
(function(){
  var AM = assignModal;
  assignModal = function(id){
    var e = S.events.filter(function(x){ return x.id === id; })[0];
    JOBSEL = Object.assign({}, (e && e.jobs) || {}); JOBCTX = { needs: (e && e.needs) || [] };
    AM(id);
    var box = document.querySelector('#modal form[data-form="assignEvent"] .ppk'); if (!box) return;
    jobRowsTag(box);
    var f = box.querySelector('.ppk-f'); if (f) f.insertAdjacentHTML('afterend', jobChips(JOBCTX.needs));
    ppkPicked(box); ppkApply(box);
  };
  var TM = toModal;
  toModal = function(id, pre){
    TM(id, pre);
    var t = S.travelOrders.filter(function(x){ return x.id === id; })[0];
    if (t) TO.jobs = toJobs(t);
    else { TO.jobs = {}; var pe = pre && pre.eventId && S.events.filter(function(x){ return x.id === pre.eventId; })[0];
      if (pe){ var ej = evJobs(pe); TO.names.forEach(function(n){ var u = nameToUser(n); u = u && (u.username || u); if (u && ej[u]) TO.jobs[n] = ej[u]; }); } }
    jobToChips(); drawChips();
  };
  var PB = ppkToBuild;
  ppkToBuild = function(f){ PB(f); jobToChips(); };
  var DC = drawChips;
  drawChips = function(){
    DC();
    var box = document.getElementById('toChips'); if (!box || !TO.jobs) return;
    var pk = document.querySelector('#modal .ppk'), need = pk ? pk.dataset.need || '' : '';
    box.querySelectorAll('.chip').forEach(function(ch, i){
      var n = TO.names[i]; if (!n) return;
      if (!Object.prototype.hasOwnProperty.call(TO.jobs, n)) TO.jobs[n] = need || jobFit(nameToUser(n), JOBCTX.needs);
      var b = ch.querySelector('button'); ch.classList.add('jb-pick'); if (b) b.insertAdjacentHTML('beforebegin', jobSel(n, TO.jobs[n] || '', dispName(n), 'to'));
    });
  };
})();
function jobToChips(){
  var f = document.querySelector('#modal form[data-form="saveTO"]'); if (!f) return;
  var evIn = f.querySelector('input[name=eventId]:checked') || f.querySelector('input[type=hidden][name=eventId]');
  var e = evIn && evIn.value && S.events.filter(function(x){ return x.id === evIn.value; })[0];
  JOBCTX = { needs: (e && e.needs) || [] };
  var box = f.querySelector('.ppk'); if (!box || box.querySelector('.jb-need')) return;
  jobRowsTag(box);
  var fl = box.querySelector('.ppk-f'); if (fl) fl.insertAdjacentHTML('afterend', jobChips(JOBCTX.needs));
  ppkApply(box);
}
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="ppkNeed"]'); if (!t) return;
  var box = t.closest('.ppk'), on = t.getAttribute('aria-pressed') !== 'true';
  box.querySelectorAll('[data-act="ppkNeed"]').forEach(function(b){ b.setAttribute('aria-pressed', String(on && b === t)); });
  box.dataset.need = on ? t.dataset.n : '';
  ppkApply(box);
});
document.addEventListener('change', function(ev){
  var s = ev.target; if (!s.classList || !s.classList.contains('jb-sel')) return;
  if (s.dataset.jc === 'to'){ TO.jobs = TO.jobs || {}; TO.jobs[s.dataset.jk] = s.value; } else JOBSEL[s.dataset.jk] = s.value;
});
/* the chip's ✕ and the select live together; a tap on the select must not remove the person */
document.addEventListener('click', function(ev){ if (ev.target.closest && ev.target.closest('.jb-sel')) ev.stopPropagation(); }, true);

/* ---------- show the jobs on the event and the travel order ---------- */
function jobListHtml(map, nameOf){
  var keys = Object.keys(map).filter(function(k){ return map[k]; }); if (!keys.length) return '';
  return '<span class="jb-list">' + keys.map(function(k){ return '<span class="jb-tag"><b>' + esc(nameOf(k)) + '</b>' + esc(JOB_SHORT[map[k]] || map[k]) + '</span>'; }).join('') + '</span>';
}
(function(){
  var EC = evCard;
  evCard = function(e){
    var h = EC(e), j = jobListHtml(evJobs(e), function(u){ var x = userOf(u); return x ? shortName(x) : u; });
    return j ? h.replace('<dt>Needed</dt>', '<dt>Jobs</dt><dd>' + j + '</dd><dt>Needed</dt>') : h;
  };
  var TV = toView;
  toView = function(id){
    var r = TV(id), t = S.travelOrders.filter(function(x){ return x.id === id; })[0], box = document.querySelector('#modal .to-names');
    if (t && box){ var j = jobListHtml(toJobs(t), dispName); if (j) box.insertAdjacentHTML('afterend', '<div class="dsec">Jobs</div>' + j); }
    return r;
  };
})();

/* =====================================================================
   The accomplishment report
   ===================================================================== */
var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function accMonthName(m){ return MONTHS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4); }
function accPrevM(m){ var y = +m.slice(0, 4), n = +m.slice(5, 7) - 1; if (n < 1){ n = 12; y--; } return y + '-' + String(n).padStart(2, '0'); }
function accNextM(m){ var y = +m.slice(0, 4), n = +m.slice(5, 7) + 1; if (n > 12){ n = 1; y++; } return y + '-' + String(n).padStart(2, '0'); }
function accLastDay(m){ return new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(); }
/* the hometown printed after the name: the person's last report, else Daet */
function accTownOf(u){ var l = (S.accomps || []).filter(function(x){ return x.username === u && x.town; }).sort(function(a, b){ return a.month < b.month ? 1 : -1; })[0]; return l ? l.town : 'Daet, Camarines Norte'; }
function accDoc(u, m){ return (S.accomps || []).filter(function(x){ return x.username === u && x.month === m; })[0] || null; }
function accNoted(){ var n = S.settings && S.settings.accNoted; return Array.isArray(n) && n[0] ? n : tevCfg().sign.pio; }
function accName(u){ return String((u && u.name) || '').toUpperCase(); }
function accJoin(a){ return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
function accWhat(list){ return list.length <= 4 ? accJoin(list) : list.slice(0, 3).join(', ') + ' and ' + (list.length - 3) + ' other activities'; }
function accClean(s){
  return String(s || '').replace(/^to\s+(cover|document|livestream|attend|join|assist( in)?|serve as emcee (for|of)|emcee|facilitate|support)\s+/i, '').replace(/[.\s]+$/, '')
    .replace(/\s+(coverage|documentation|livestream(ing)?)$/i, '').trim();
}
/* a task title without its kind in front: "Press release: livelihood caravan" is the livelihood caravan */
function accTitle(t){ return String(t || '').replace(/^(congratulatory\s+)?(pubmat|press release|photo release|photos?|video|graphics?)\s*[:\-–]\s*/i, '').trim(); }

/* ---------- drafting: what the app already knows the person did ---------- */
function accDraft(un, m){
  var u = userOf(un), out = { jobs: [], tasks: [], notes: [], last: [] }; if (!u) return out;
  var end = m + '-' + String(accLastDay(m)).padStart(2, '0'), stop = end < today() ? end : today(), inM = function(d){ return d && d.slice(0, 7) === m && d <= stop; };
  // events and travel orders, grouped by job
  var by = {}, seen = {}, add = function(job, what){ what = accClean(what); if (!what) return; var k = what.toLowerCase(); if (seen[k]) return; seen[k] = 1; (by[job] = by[job] || []).push(what); };
  var tosDone = {};
  S.events.forEach(function(e){
    if (e.status === 'Cancelled' || e._del) return;
    var days = evDays(e).filter(inM); if (!days.length || !evMine(e, un)) return;
    if (noShowDays(e, un).length >= days.length) return;
    evLinked(e).forEach(function(t){ tosDone[t.id] = 1; });
    add(evJobs(e)[un] || '', e.title);
  });
  (S.travelOrders || []).forEach(function(t){
    if (tosDone[t.id] || t.status === 'Cancelled' || isOffsetTO(t) || !inM(t.dateFrom)) return;
    var nm = (t.names || []).filter(function(n){ return sameName(n, u.name); })[0]; if (!nm) return;
    if (noShowDays(t, nm).length) return;
    add(toJobs(t)[nm] || '', t.event);
  });
  JOB_NEEDS.concat(['']).forEach(function(j){ if (by[j]) out.jobs.push(JOB_VERB[j] + ' ' + accWhat(by[j])); });
  // finished task steps
  var NOUN = { pubmat: ['pubmat', 'pubmats'], release: ['press release', 'press releases'], photo: ['photo release', 'photo releases'], video: ['video', 'videos'] };
  var STEP = { 'Design': 'Designed', 'Caption': 'Wrote captions for', 'Proofreading': 'Proofread', 'Posting': 'Posted', 'Selection and editing': 'Selected and edited photos for', 'Editing': 'Edited', 'Review': 'Reviewed' };
  var steps = {}, order = [];
  (typeof tasksAll === 'function' ? tasksAll() : []).forEach(function(t){
    taskStepsOf(t).forEach(function(s){
      if (s.doneBy !== un || !inM(taskDay(s.doneAt))) return;
      if ((t.template || 'other') === 'other' || !STEP[s.name]){ var line = String(t.title || '').trim(); if (s.name && s.name !== 'Do the task' && !STEP[s.name]) line = s.name + ': ' + line; if (line) out.tasks.push(line.charAt(0).toUpperCase() + line.slice(1)); return; }
      var k = s.name; if (!steps[k]){ steps[k] = {}; order.push(k); } steps[k][t.template] = (steps[k][t.template] || []).concat([accTitle(t.title)]);
    });
  });
  order.forEach(function(k){
    var parts = Object.keys(steps[k]).map(function(tp){ var ts = steps[k][tp], nn = NOUN[tp] || ['item', 'items'];
      return ts.length <= 2 && ts.every(Boolean) ? 'the ' + nn[0] + (ts.length > 1 ? 's' : '') + ' ' + accJoin(ts.map(function(x){ return '“' + x + '”'; })) : ts.length + ' ' + (ts.length === 1 ? nn[0] : nn[1]); });
    var tail = k === 'Posting' ? ' on the office’s social media pages' : '';
    out.tasks.push(STEP[k] + ' ' + accJoin(parts) + tail);
  });
  // daily notes, oldest first
  var doc = accDoc(un, m), dl = (doc && doc.daily) || {};
  Object.keys(dl).sort().forEach(function(d){ String(dl[d]).split(/\n+/).forEach(function(x){ x = x.replace(/^[\s\-•*]+/, '').trim(); if (x) out.notes.push(x.charAt(0).toUpperCase() + x.slice(1)); }); });
  // last month's own lines
  var lp = accDoc(un, accPrevM(m)); if (lp && lp.lines) out.last = lp.lines.slice();
  return out;
}

/* ---------- the page ---------- */
function accState(){
  var me = S.me.username, m0 = today().slice(0, 7), d0 = +today().slice(8, 10);
  if (!S.acc){ S.acc = { u: me, m: d0 <= 10 ? accPrevM(m0) : m0 }; }   // early in a month, last month's report is the one due
  if (!isAdmin()) S.acc.u = me;
  var a = S.acc, key = a.u + '_' + a.m;
  if (a.key !== key){
    var doc = accDoc(a.u, a.m), u = userOf(a.u), dr = accDraft(a.u, a.m), prev = accDoc(a.u, accPrevM(a.m));
    a.key = key; a.saved = !!(doc && doc.lines);
    a.lines = a.saved ? doc.lines.slice() : dr.jobs.concat(dr.tasks, dr.notes);
    a.town = (doc && doc.town) || (prev && prev.town) || accTownOf(a.u);
    a.position = (doc && doc.position) || (prev && prev.position) || (u && u.position) || '';
    a.dirty = false;
  }
  return a;
}
function accSugg(a){
  var dr = accDraft(a.u, a.m), have = {}; a.lines.forEach(function(l){ have[l.trim().toLowerCase()] = 1; });
  var pick = function(list){ return list.filter(function(l, i){ var k = l.trim().toLowerCase(); return !have[k] && list.findIndex(function(x){ return x.trim().toLowerCase() === k; }) === i; }); };
  return [['route', 'From travel orders and dispatches', pick(dr.jobs)], ['tick', 'From tasks', pick(dr.tasks)], ['edit', 'From daily notes', pick(dr.notes)], ['history', 'From last month', pick(dr.last)]].filter(function(g){ return g[2].length; });
}
function viewAccomp(){
  var a = accState(), adm = isAdmin(), u = userOf(a.u) || S.me, mine = a.u === S.me.username, cur = today().slice(0, 7);
  var people = adm ? S.users.filter(function(x){ return x.active; }).sort(function(x, y){ return x.name < y.name ? -1 : 1; }) : [];
  var ctrl = '<div class="ac-ctrl"><div class="ac-mon" role="group" aria-label="Month"><button type="button" class="icon-btn" data-act="accM" data-d="-1" aria-label="Previous month">' + ic('left') + '</button>' +
      '<b>' + esc(accMonthName(a.m)) + '</b><button type="button" class="icon-btn ac-nx" data-act="accM" data-d="1" aria-label="Next month"' + (a.m >= cur ? ' disabled' : '') + '>' + ic('left') + '</button></div>' +
    (adm ? '<label class="ac-who"><span class="label">Whose report</span><select class="input" data-act="accWho" aria-label="Whose report">' + people.map(function(x){ return '<option value="' + esc(x.username) + '"' + (x.username === a.u ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></label>' : '') + '</div>';
  var lines = a.lines.map(function(l, i){
    return '<li class="ac-li" data-i="' + i + '"><span class="ac-dash" aria-hidden="true">–</span><textarea class="ac-t" rows="1" data-i="' + i + '" aria-label="Line ' + (i + 1) + '" maxlength="600">' + esc(l) + '</textarea>' +
      '<span class="ac-btns"><button type="button" class="icon-btn" data-act="accMv" data-i="' + i + '" data-d="-1" aria-label="Move line ' + (i + 1) + ' up"' + (i ? '' : ' disabled') + '>' + ic('left') + '</button>' +
      '<button type="button" class="icon-btn ac-dn" data-act="accMv" data-i="' + i + '" data-d="1" aria-label="Move line ' + (i + 1) + ' down"' + (i < a.lines.length - 1 ? '' : ' disabled') + '>' + ic('left') + '</button>' +
      '<button type="button" class="icon-btn" data-act="accDel" data-i="' + i + '" aria-label="Delete line ' + (i + 1) + '">' + ic('trash') + '</button></span></li>';
  }).join('');
  var state = a.dirty ? '<span class="pill Pending">Not saved</span>' : a.saved ? '<span class="pill Confirmed">Saved</span>' : '<span class="pill off">Draft</span>';
  var report = '<section class="panel span-8 ac-rep"><div class="panel-h"><h2>' + (mine ? 'Your report' : esc(u.name)) + '</h2>' + state + '</div>' +
    (!a.saved ? '<div class="info-note">' + ic('edit') + '<span>Drafted from ' + (mine ? 'your' : 'their') + ' travel orders, dispatches, tasks and daily notes. Change anything, then save. Nothing is kept until you tap Save.</span></div>' : '') +
    '<div class="ac-meta"><div class="field"><label for="acPos">Position</label><input class="input" id="acPos" data-k="position" value="' + esc(a.position) + '" maxlength="80" placeholder="e.g. Information Officer I"></div>' +
    '<div class="field"><label for="acTown">Hometown</label><input class="input" id="acTown" data-k="town" value="' + esc(a.town) + '" maxlength="80" placeholder="e.g. Daet, Camarines Norte"></div></div>' +
    '<div class="label ac-lab">What ' + (mine ? 'you' : 'they') + ' did · ' + a.lines.length + '</div>' +
    (a.lines.length ? '<ol class="ac-list">' + lines + '</ol>' : '<p class="hint">No lines yet. Add one, or add the suggestions.</p>') +
    '<div class="row-btns ac-acts"><button type="button" class="btn btn-ghost" data-act="accAdd">' + ic('plus') + 'Add a line</button>' +
    '<button type="button" class="btn btn-primary" data-act="accSave"' + (a.dirty || !a.saved ? '' : ' disabled') + '>' + ic('check') + 'Save</button>' +
    '<button type="button" class="btn btn-ghost" data-act="accPrint">' + ic('print') + 'Print</button></div></section>';
  var sg = accSugg(a);
  var side = '<section class="panel span-4 ac-sug"><div class="panel-h"><h2>Suggestions</h2>' + (sg.length ? '<button type="button" class="btn btn-sm btn-ghost" data-act="accAddAll">Add all</button>' : '') + '</div>' +
    (sg.length ? sg.map(function(g, gi){ return '<div class="ac-g"><div class="label">' + ic(g[0]) + esc(g[1]) + '</div><ul class="ac-sl">' + g[2].map(function(l){ return '<li><span>' + esc(l) + '</span><button type="button" class="btn btn-sm btn-ghost" data-act="accSug" data-t="' + esc(l) + '" aria-label="Add: ' + esc(l) + '">' + ic('plus') + 'Add</button></li>'; }).join('') + '</ul></div>'; }).join('')
      : '<p class="hint">Everything the app knows about ' + esc(accMonthName(a.m)) + ' is already in the report. Write anything else as a new line.</p>') +
    '<p class="hint ac-how">Lines come from travel orders and dispatches (with the job on them, like Photo), finished task steps, and the “What I did today” notes on Home.</p></section>';
  var acts = (adm ? '<button class="btn btn-glass" data-act="accAll">' + ic('print') + 'Print everyone’s</button><button class="btn btn-glass" data-act="accNotedEdit">' + ic('edit') + 'Noted by</button>' : '');
  return { eyebrow: 'Accomplishment report', title: accMonthName(a.m), sub: 'One report a month: drafted for you, yours to edit, printed in the office format.', actions: acts,
    body: ctrl + '<div class="grid">' + report + side + '</div>' };
}
(function(){
  var NI = navItems;
  navItems = function(){
    var n = NI(), it = ['accomp', 'flag', isAdmin() ? 'Accomplishments' : 'My accomplishments', isAdmin() ? 'Field work' : 'More'];
    var at = -1; n.forEach(function(x, i){ if (x[0] === 'tev') at = i; });
    if (at >= 0 && isAdmin()) n.splice(at + 1, 0, it); else n.push(it);
    return n;
  };
})();

/* ---------- editing ---------- */
function accTouch(){ var a = S.acc; if (!a) return; a.dirty = true; var b = document.querySelector('[data-act="accSave"]'); if (b) b.disabled = false;
  var p = document.querySelector('.ac-rep .panel-h .pill'); if (p){ p.className = 'pill Pending'; p.textContent = 'Not saved'; } }
function accGrow(t){ t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
function accSizeAll(){ document.querySelectorAll('.ac-t').forEach(accGrow); }
function accSave(){
  var a = S.acc; if (!a) return Promise.resolve();
  a.lines = a.lines.map(function(l){ return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  var p = { month: a.m, lines: JSON.stringify(a.lines), position: a.position, town: a.town }; if (a.u !== S.me.username) p.username = a.u;
  return act('saveAccomp', p, 'Report saved').then(function(){ a.saved = true; a.dirty = false; render(); });
}
document.addEventListener('input', function(ev){
  var t = ev.target, a = S.acc; if (!a || !t.closest || !t.closest('.ac-rep')) return;
  if (t.classList.contains('ac-t')){ a.lines[+t.dataset.i] = t.value; accGrow(t); accTouch(); }
  else if (t.dataset.k){ a[t.dataset.k] = t.value; accTouch(); }
});
document.addEventListener('change', function(ev){
  var t = ev.target; if (!t.matches || !t.matches('select[data-act="accWho"]')) return;
  accLeave(function(){ S.acc.u = t.value; S.acc.key = ''; render(); }, function(){ t.value = S.acc.u; });
});
/* unsaved changes: ask before they are thrown away */
function accLeave(go, stay){
  var a = S.acc; if (!a || !a.dirty) return go();
  modal('Save your changes?', '<p style="margin:0">The report for ' + esc(accMonthName(a.m)) + ' has changes that are not saved yet.</p>',
    '<button type="button" class="btn btn-ghost" data-act="accDrop">Don’t save</button><button type="button" class="btn btn-primary" data-act="accKeep">' + ic('check') + 'Save</button>');
  M.accGo = go; M.accStay = stay;
}
window.addEventListener('beforeunload', function(ev){ if (S.acc && S.acc.dirty && S.view === 'accomp'){ ev.preventDefault(); ev.returnValue = ''; } });
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act]'); if (!t) return;
  var k = t.dataset.act, a = S.acc;
  if (k === 'accM'){ var m = +t.dataset.d > 0 ? accNextM(a.m) : accPrevM(a.m); if (m > today().slice(0, 7)) return; accLeave(function(){ a.m = m; a.key = ''; render(); }); }
  else if (k === 'accAdd'){ a.lines.push(''); accTouch(); render(); var ts = document.querySelectorAll('.ac-t'); if (ts.length) ts[ts.length - 1].focus(); }
  else if (k === 'accDel'){ var i = +t.dataset.i, was = a.lines[i]; a.lines.splice(i, 1); accTouch(); render();
    if (was && was.trim()) toastUndo('Line deleted', function(){ a.lines.splice(i, 0, was); accTouch(); render(); }); }
  else if (k === 'accMv'){ var j = +t.dataset.i, d = +t.dataset.d, x = a.lines[j]; if (j + d < 0 || j + d >= a.lines.length) return; a.lines[j] = a.lines[j + d]; a.lines[j + d] = x; accTouch(); render();
    var nb = document.querySelector('.ac-li[data-i="' + (j + d) + '"] [data-act="accMv"][data-d="' + d + '"]') || document.querySelector('.ac-li[data-i="' + (j + d) + '"] .ac-t'); if (nb) nb.focus(); }
  else if (k === 'accSug'){ a.lines.push(t.dataset.t); accTouch(); render(); }
  else if (k === 'accAddAll'){ accSugg(a).forEach(function(g){ g[2].forEach(function(l){ a.lines.push(l); }); }); accTouch(); render(); }
  else if (k === 'accSave') busy(t, accSave());
  else if (k === 'accKeep'){ var go = M.accGo; closeModal(); accSave().then(function(){ if (go) go(); }); }
  else if (k === 'accDrop'){ var go2 = M.accGo; closeModal(); if (a) a.dirty = false; if (go2) go2(); }
  else if (k === 'accPrint') accPrintModal();
  else if (k === 'accAll') accAllModal();
  else if (k === 'accNotedEdit') accNotedModal();
  else if (k === 'accGo'){ accPrintGo(); }
  else if (k === 'accOpen'){ closeModal(); S.view = 'accomp'; render(); window.scrollTo(0, 0); }
}, false);
/* leaving the page with unsaved changes */
document.addEventListener('click', function(ev){
  var g = ev.target.closest && ev.target.closest('[data-go]'); if (!g || S.view !== 'accomp' || !S.acc || !S.acc.dirty || g.dataset.go === 'accomp') return;
  ev.preventDefault(); ev.stopPropagation(); var to = g.dataset.go;
  accLeave(function(){ S.view = to; render(); window.scrollTo(0, 0); });
}, true);
function toastUndo(msg, undo){
  toast(msg);
  var el = document.getElementById('toast'); if (!el || el.querySelector('.ac-undo')) return;
  var b = document.createElement('button'); b.type = 'button'; b.className = 'ac-undo'; b.textContent = 'Undo';
  b.addEventListener('click', function(){ undo(); b.remove(); }); el.appendChild(b);
}
/* textareas grow to fit after every draw */
(function(){ var R = render; render = function(){ R.apply(this, arguments); if (S.view === 'accomp') accSizeAll(); }; })();
window.addEventListener('resize', function(){ if (S.view === 'accomp') accSizeAll(); });

/* ---------- printing ---------- */
function accFmtDate(d){ return d ? (MONTHS[+d.slice(5, 7) - 1] + ' ' + (+d.slice(8, 10)) + ', ' + d.slice(0, 4)).toUpperCase() : ''; }
function accPage(r){
  var nm = accName(r.u), nb = accNoted();
  return '<section class="ar"><div class="ar-t">ACCOMPLISHMENT REPORT</div>' +
    '<table class="ar-h"><tr><td>NAME:</td><td>' + esc(nm) + '</td></tr><tr><td>POSITION:</td><td>' + esc(String(r.position || '').toUpperCase()) + '</td></tr><tr><td>DATE:</td><td>' + esc(accFmtDate(r.date)) + '</td></tr></table>' +
    '<div class="ar-p"><u>' + esc(MONTHS[+r.m.slice(5, 7) - 1].toUpperCase() + ' 1-' + accLastDay(r.m) + ', ' + r.m.slice(0, 4)) + '</u><br>DATE COVERED</div>' +
    '<p class="ar-i">The following activities enumerated below were performed by the hereunder <b>' + esc(nm) + '</b>' + (r.town ? ' of ' + esc(r.town) : '') + ', under the Provincial Information Office wit:</p>' +
    '<ul class="ar-l">' + r.lines.map(function(l){ return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' +
    '<div class="ar-s"><div class="ar-pb"><b>Prepared by:</b><br><br><br><b>' + esc(nm) + '</b><br><span>Employee</span></div>' +
    '<div class="ar-nb"><b>Noted by:</b><br><br><br><b>' + esc(nb[0]) + '</b><br>' + esc(nb[1]) + '</div></div></section>';
}
function accDocHtml(list){
  var base = location.href.replace(/[#?].*$/, '').replace(/[^\/]*$/, '');
  // the letterhead repeats on every page; the empty table head and foot keep the text clear of it
  return '<!doctype html><html><head><meta charset="utf-8"><base href="' + base + '"><title>Accomplishment report</title><style>' +
    '@page{size:A4 portrait;margin:0}html,body{margin:0;padding:0}' +
    'body{font-family:"Times New Roman",Times,serif;font-size:12pt;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.hdr{position:fixed;left:1.59mm;top:0;width:216mm;height:48.47mm}.wm{position:fixed;left:4.25mm;top:47mm;width:201.5mm;height:201.6mm;opacity:.05}.ftr{position:fixed;left:3.35mm;bottom:0;width:203.3mm;height:29.11mm}' +
    'table.pg{width:100%;border-collapse:collapse}td.pc{padding:0 25.4mm}thead td.pc{height:42mm}tfoot td.pc{height:34mm}' +
    '.ar{break-after:page;page-break-after:always}.ar:last-child{break-after:auto;page-break-after:auto}' +
    '.ar-t{text-align:center;font-weight:bold;margin:4mm 0 9mm}.ar-h{border-collapse:collapse;font-weight:bold;margin-bottom:6mm}.ar-h td{padding:0;vertical-align:top;line-height:1.15}.ar-h td:first-child{width:28mm}' +
    '.ar-p{text-align:center;font-weight:bold;line-height:1.15;margin-bottom:6mm}.ar-i{text-indent:12.7mm;text-align:justify;line-height:1.15;margin:0 0 5mm}' +
    '.ar-l{list-style:none;margin:0 0 8mm;padding:0 0 0 6.35mm}.ar-l li{position:relative;padding-left:6.35mm;line-height:1.15;break-inside:avoid}.ar-l li:before{content:"-";position:absolute;left:0}' +
    '.ar-s{break-inside:avoid;line-height:1.15}.ar-pb{margin-left:100mm;width:60mm}.ar-pb span{display:block;text-align:center;width:max-content;min-width:40mm}.ar-nb{margin-top:6mm}' +
    '</style></head><body><img class="hdr" src="to-header.png" alt=""><img class="wm" src="to-watermark.jpg" alt=""><img class="ftr" src="to-footer.png" alt="">' +
    '<table class="pg"><thead><tr><td class="pc"></td></tr></thead><tfoot><tr><td class="pc"></td></tr></tfoot><tbody><tr><td class="pc">' + list.map(accPage).join('') + '</td></tr></tbody></table></body></html>';
}
function accPrint(list){
  var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  var w = f.contentWindow; w.document.open(); w.document.write(accDocHtml(list)); w.document.close();
  var imgs = [].slice.call(w.document.images), go = function(){ try { w.focus(); w.print(); } catch(e){ toast('Printing is blocked in this browser.'); } setTimeout(function(){ f.remove(); }, 60000); };
  Promise.all(imgs.map(function(im){ return im.complete ? 0 : new Promise(function(r){ im.onload = im.onerror = r; }); })).then(function(){ setTimeout(go, 150); });
}
function accPrintModal(){
  var a = S.acc, ls = a.lines.filter(function(l){ return l.trim(); });
  if (!ls.length) return toast('Add at least one line first.');
  modal('Print the report', '<div class="sumbox"><b>' + esc(accName(userOf(a.u))) + '</b><span>' + esc(accMonthName(a.m)) + ' · ' + ls.length + ' line' + (ls.length === 1 ? '' : 's') + ' · dated today, ' + esc(fDate(today())) + '</span></div>' +
    '<p class="hint" style="margin:0">A4, on the office letterhead. Noted by ' + esc(accNoted()[0]) + '.' + (a.dirty ? ' Your changes are saved first.' : '') + '</p>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button type="button" class="btn btn-primary" data-act="accGo">' + ic('print') + 'Print</button>');
  M.accPrint = 'one';
}
function accAllModal(){
  var m = S.acc.m, have = [], none = [];
  S.users.filter(function(u){ return u.active; }).sort(function(x, y){ return x.name < y.name ? -1 : 1; }).forEach(function(u){ var d = accDoc(u.username, m); if (d && d.lines && d.lines.length) have.push(u); else none.push(u); });
  modal('Print everyone’s · ' + accMonthName(m), (have.length ? '<div class="field"><span class="label">Saved reports · ' + have.length + '</span><div class="ac-pl">' + have.map(function(u){ return '<label class="check"><input type="checkbox" data-acu="' + esc(u.username) + '" checked><span>' + esc(u.name) + '</span></label>'; }).join('') + '</div></div>' : '<p class="hint">No one has saved a report for ' + esc(accMonthName(m)) + ' yet.</p>') +
    (none.length ? '<p class="hint" style="margin:0">Not saved yet: ' + esc(none.map(function(u){ return shortName(u); }).join(', ')) + '. Open a person’s report to see their draft and save it for them.</p>' : ''),
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button>' + (have.length ? '<button type="button" class="btn btn-primary" data-act="accGo">' + ic('print') + 'Print</button>' : ''));
  M.accPrint = 'all';
}
function accPrintGo(){
  if (M.accPrint === 'all'){
    var m = S.acc.m, list = [].slice.call(document.querySelectorAll('#modal [data-acu]:checked')).map(function(c){ var d = accDoc(c.dataset.acu, m), u = userOf(c.dataset.acu);
      return { u: u, m: m, lines: d.lines, date: today(), position: d.position || (u && u.position) || '', town: d.town || accTownOf(c.dataset.acu) }; });
    if (!list.length) return toast('Pick at least one person.');
    closeModal(); accPrint(list); return;
  }
  var a = S.acc; closeModal();
  var go = function(){ accPrint([{ u: userOf(a.u), m: a.m, lines: a.lines.filter(function(l){ return l.trim(); }), date: today(), position: a.position, town: a.town }]); };
  if (a.dirty || !a.saved) accSave().then(go); else go();
}
function accNotedModal(){
  var n = accNoted();
  modal('Noted by', '<p class="hint" style="margin:0 0 12px">Printed at the bottom of every accomplishment report.</p><div class="field"><label for="anN">Name</label><input class="input" id="anN" name="name" value="' + esc(n[0]) + '" maxlength="80" required></div>' +
    '<div class="field"><label for="anT">Position</label><input class="input" id="anT" name="title" value="' + esc(n[1]) + '" maxlength="80"></div><p class="error" id="merr" role="alert"></p>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Save</button>', 'accNoted');
}
document.addEventListener('submit', function(ev){
  var f = ev.target; if (!f.matches || !f.matches('form[data-form="accNoted"]')) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  var b = f.querySelector('[type=submit]');
  busy(b, act('saveAccNoted', { name: f.elements.name.value, title: f.elements.title.value }, 'Saved').then(closeModal).catch(function(e){ var er = document.getElementById('merr'); if (er) er.textContent = e.message; }));
}, true);

/* ---------- "What I did today" on Home ---------- */
function dailyCard(){
  var d = today(), doc = accDoc(S.me.username, d.slice(0, 7)), txt = (doc && doc.daily && doc.daily[d]) || '', ed = S.dnEdit || !txt;
  return '<section class="panel span-12 dn-card" aria-labelledby="dnH"><div class="panel-h"><h2 id="dnH">' + ic('edit') + 'What I did today</h2><button type="button" class="btn btn-sm btn-ghost" data-act="accOpen">' + ic('flag') + 'My report</button></div>' +
    (ed ? '<div class="dn-f"><textarea class="input" id="dnT" rows="2" maxlength="1500" placeholder="e.g. Edited photos of the Provincial Board session. Wrote the caption for the livelihood caravan.">' + esc(txt) + '</textarea>' +
      '<div class="dn-a"><span class="hint">Goes into your ' + esc(MONTHS[+d.slice(5, 7) - 1]) + ' accomplishment report. Put each task on its own line.</span><button type="button" class="btn btn-sm btn-primary" data-act="dnSave">' + ic('check') + 'Save</button></div></div>'
      : '<div class="dn-v"><p>' + esc(txt).replace(/\n/g, '<br>') + '</p><button type="button" class="btn btn-sm btn-ghost" data-act="dnEdit">' + ic('edit') + 'Edit</button></div>') + '</section>';
}
(function(){
  var VD = viewDashboard;
  viewDashboard = function(){
    var r = VD(); if (!S.me || !r || typeof r.body !== 'string') return r;
    var at = r.body.indexOf('<div class="grid">');
    if (at >= 0) r.body = r.body.slice(0, at + 18) + dailyCard() + r.body.slice(at + 18); else r.body = dailyCard() + r.body;
    return r;
  };
})();
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="dnSave"], [data-act="dnEdit"]'); if (!t) return;
  if (t.dataset.act === 'dnEdit'){ S.dnEdit = true; render(); var x = document.getElementById('dnT'); if (x){ x.focus(); x.setSelectionRange(x.value.length, x.value.length); } return; }
  var v = (document.getElementById('dnT') || {}).value || '';
  busy(t, act('saveDaily', { date: today(), text: v }, v.trim() ? 'Saved to your report' : 'Note cleared').then(function(){ S.dnEdit = false; if (S.acc) S.acc.key = ''; render(); }));
});
