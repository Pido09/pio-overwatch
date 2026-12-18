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
/* =====================================================================
   Accomplishment reports.
   Daily: each person submits what they did that day (Name, Date, Tasks and Accomplishments for the Day).
   The app drafts it from the day's travel orders, dispatches and finished task steps; they edit and submit.
   Monthly: built from the daily reports (one specific line per activity, like the office template),
   for payroll. Edited, saved and printed on the letterhead.
   ===================================================================== */
var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function accMonthName(m){ return MONTHS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4); }
function accPrevM(m){ var y = +m.slice(0, 4), n = +m.slice(5, 7) - 1; if (n < 1){ n = 12; y--; } return y + '-' + String(n).padStart(2, '0'); }
function accNextM(m){ var y = +m.slice(0, 4), n = +m.slice(5, 7) + 1; if (n > 12){ n = 1; y++; } return y + '-' + String(n).padStart(2, '0'); }
function accLastDay(m){ return new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(); }
function accLongDate(d){ return MONTHS[+d.slice(5, 7) - 1] + ' ' + (+d.slice(8, 10)) + ', ' + d.slice(0, 4); }
/* the hometown printed after the name: the person's last report, else Daet */
function accTownOf(u){ var l = (S.accomps || []).filter(function(x){ return x.username === u && x.town; }).sort(function(a, b){ return a.month < b.month ? 1 : -1; })[0]; return l ? l.town : 'Daet, Camarines Norte'; }
function accDoc(u, m){ return (S.accomps || []).filter(function(x){ return x.username === u && x.month === m; })[0] || null; }
/* one day's report: { lines, at } (at = when it was submitted); older notes were plain text */
function accDay(u, d){
  var doc = accDoc(u, d.slice(0, 7)), r = doc && doc.daily && doc.daily[d]; if (!r) return null;
  if (typeof r === 'string') return { lines: r.split(/\n+/).map(function(x){ return x.replace(/^[\s\-•*]+/, '').trim(); }).filter(Boolean), at: '' };
  return { lines: (r.lines || []).slice(), at: r.at || '' };
}
function accNoted(){ var n = S.settings && S.settings.accNoted; return Array.isArray(n) && n[0] ? n : tevCfg().sign.pio; }
function accName(u){ return String((u && u.name) || '').toUpperCase(); }
function accCap(s){ s = String(s || '').trim(); return s.charAt(0).toUpperCase() + s.slice(1); }
function accClean(s){
  return String(s || '').replace(/^to\s+(cover|document|livestream|attend|join|assist( in)?|serve as emcee (for|of)|emcee|facilitate|support)\s+(the\s+)?/i, '').replace(/[.\s]+$/, '')
    .replace(/\s+(coverage|documentation|livestream(ing)?)$/i, '').trim();
}
/* a task title without its kind in front: "Press release: livelihood caravan" is the livelihood caravan */
function accTitle(t){ return String(t || '').replace(/^(congratulatory\s+)?(pubmat|press release|photo release|photos?|video|graphics?)\s*[:\-–]\s*/i, '').trim(); }
function accKey(l){ return String(l || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function accUniq(list){ var seen = {}; return list.filter(function(l){ var k = accKey(l); if (!k || seen[k]) return false; seen[k] = 1; return true; }); }

/* ---------- what the app knows someone did on a day, one specific line each ---------- */
function accEvLine(job, title, venue){
  var t = accClean(title); if (!t) return '';
  var art = /^(the|a|an)\s/i.test(t) || /^\d/.test(t) ? '' : 'the ';
  var v = String(venue || '').trim(), place = v && t.toLowerCase().indexOf(v.split(',')[0].trim().toLowerCase()) < 0 ? ' at ' + v.replace(/,?\s*camarines norte$/i, '') : '';
  return JOB_VERB[job || ''] + ' ' + art + t + place;
}
var ACC_NOUN = { pubmat: 'pubmat', release: 'press release', photo: 'photo release', video: 'video' };
function accStepLine(t, s){
  var tt = accTitle(t.title) || String(t.title || '').trim(), n = ACC_NOUN[t.template] || 'output';
  if ((t.template || 'other') === 'other') return accCap(s.name && s.name !== 'Do the task' ? s.name + ': ' + tt : tt);
  var L = { 'Design': 'Designed the ' + n + ' for ' + tt, 'Caption': 'Wrote the caption for the ' + n + ' on ' + tt, 'Proofreading': 'Proofread the caption for the ' + n + ' on ' + tt,
    'Posting': 'Posted the ' + n + ' on ' + tt + ' on the office’s social media pages', 'Selection and editing': 'Selected and edited the photos of ' + tt,
    'Editing': 'Edited the video on ' + tt, 'Review': 'Reviewed the ' + n + ' on ' + tt };
  return L[s.name] || accCap(s.name + ' for the ' + n + ' on ' + tt);
}
function accDayItems(un, d){
  var u = userOf(un), out = [], tosDone = {}; if (!u) return out;
  S.events.forEach(function(e){
    if (e.status === 'Cancelled' || e._del || evDays(e).indexOf(d) < 0 || !evMine(e, un, d)) return;
    if (noShowDays(e, un).indexOf(d) >= 0) return;
    evLinked(e).forEach(function(t){ tosDone[t.id] = 1; });
    out.push(accEvLine(evJobs(e)[un] || '', e.title, e.venue));
  });
  (S.travelOrders || []).forEach(function(t){
    if (tosDone[t.id] || t.status === 'Cancelled' || isOffsetTO(t) || t.dateFrom > d || (t.dateTo || t.dateFrom) < d) return;
    var nm = (t.names || []).filter(function(n){ return sameName(n, u.name); })[0]; if (!nm || noShowDays(t, nm).indexOf(d) >= 0) return;
    out.push(accEvLine(toJobs(t)[nm] || '', t.event, t.destination));
  });
  (typeof tasksAll === 'function' ? tasksAll() : []).forEach(function(t){ taskStepsOf(t).forEach(function(s){ if (s.doneBy === un && taskDay(s.doneAt) === d) out.push(accStepLine(t, s)); }); });
  return accUniq(out.filter(Boolean));
}
function accDays(m){ var end = m + '-' + String(accLastDay(m)).padStart(2, '0'), stop = end < today() ? end : today(), out = []; for (var d = m + '-01'; d <= stop; d = addDays(d, 1)) out.push(d); return out; }
function accWorkday(d){ var w = pd(d).getDay(); return w !== 0 && w !== 6 && !holidayOn(d); }
function accAway(u, d){ var s = statusOn(u, d); return !!(s && s.kind !== 'to'); }
/* the month: every daily report's lines, in order; days without a report use what the app knows */
function accMonthDraft(un, m){
  var fromDaily = [], fromApp = [], n = 0, missing = [];
  accDays(m).forEach(function(d){
    var r = accDay(un, d);
    if (r && r.lines.length){ fromDaily = fromDaily.concat(r.lines); if (r.at) n++; }
    else { fromApp = fromApp.concat(accDayItems(un, d)); if (accWorkday(d) && !accAway(un, d)) missing.push(d); }
  });
  return { daily: accUniq(fromDaily), app: accUniq(fromApp), submitted: n, missing: missing };
}

/* ---------- state ---------- */
function accState(){
  var me = S.me.username, td = today();
  if (!S.acc) S.acc = { mode: 'day', u: me, d: td, m: +td.slice(8, 10) <= 7 ? accPrevM(td.slice(0, 7)) : td.slice(0, 7) };
  if (!isAdmin()) S.acc.u = me;
  var a = S.acc, key = a.mode + '|' + a.u + '|' + (a.mode === 'day' ? a.d : a.m);
  if (a.key !== key){
    var u = userOf(a.u);
    a.key = key; a.dirty = false;
    if (a.mode === 'day'){ var r = accDay(a.u, a.d); a.saved = !!(r && r.lines.length && r.at); a.at = r ? r.at : ''; a.lines = r && r.lines.length ? r.lines : a.u === me ? accDayItems(a.u, a.d) : []; }
    else { var doc = accDoc(a.u, a.m), prev = accDoc(a.u, accPrevM(a.m)), dr = accMonthDraft(a.u, a.m);
      a.saved = !!(doc && doc.lines); a.lines = a.saved ? doc.lines.slice() : accUniq(dr.daily.concat(dr.app));
      a.position = (doc && doc.position) || (prev && prev.position) || (u && u.position) || '';
      a.town = (doc && doc.town) || (prev && prev.town) || accTownOf(a.u); }
  }
  return a;
}
function accSugg(a){
  var have = {}; a.lines.forEach(function(l){ have[accKey(l)] = 1; });
  var pick = function(list){ return accUniq(list).filter(function(l){ return !have[accKey(l)]; }); };
  if (a.mode === 'day') return [['route', 'From travel orders, dispatches and tasks', pick(accDayItems(a.u, a.d))]].filter(function(g){ return g[2].length; });
  var dr = accMonthDraft(a.u, a.m), lp = accDoc(a.u, accPrevM(a.m));
  return [['edit', 'From daily reports', pick(dr.daily)], ['route', 'From travel orders, dispatches and tasks', pick(dr.app)], ['history', 'From last month', pick((lp && lp.lines) || [])]].filter(function(g){ return g[2].length; });
}

/* ---------- the page ---------- */
function accLinesHtml(a){
  if (a.u !== S.me.username) return a.lines.map(function(l){ return '<li class="ac-li ac-ro"><span class="ac-dash" aria-hidden="true">' + (a.mode === 'day' ? '•' : '–') + '</span><span class="ac-rt">' + esc(l) + '</span></li>'; }).join('');
  return a.lines.map(function(l, i){
    return '<li class="ac-li" data-i="' + i + '"><span class="ac-dash" aria-hidden="true">' + (a.mode === 'day' ? '•' : '–') + '</span><textarea class="ac-t" rows="1" enterkeyhint="enter" placeholder="' + (l ? '' : 'Type what you did, then press Enter for the next') + '" data-i="' + i + '" aria-label="Line ' + (i + 1) + '" maxlength="600">' + esc(l) + '</textarea>' +
      '</li>';
  }).join('');
}
function accTime(iso){ try { return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); } catch(e){ return ''; } }
function viewAccomp(){
  var a = accState(), adm = isAdmin(), u = userOf(a.u) || S.me, mine = a.u === S.me.username, day = a.mode === 'day', td = today();
  var people = adm ? S.users.filter(function(x){ return x.active; }).sort(function(x, y){ return x.name < y.name ? -1 : 1; }) : [];
  var atEnd = day ? a.d >= td : a.m >= td.slice(0, 7), state0 = '';
  var ctrl = '<div class="ac-ctrl"><div class="ac-tabs" role="tablist" aria-label="Report">' +
      '<button type="button" role="tab" data-act="accMode" data-v="day" aria-selected="' + day + '">Daily</button><button type="button" role="tab" data-act="accMode" data-v="month" aria-selected="' + !day + '">Monthly</button></div>' +
    '<div class="ac-mon" role="group" aria-label="' + (day ? 'Day' : 'Month') + '"><button type="button" class="icon-btn" data-act="accM" data-d="-1" aria-label="' + (day ? 'Previous day' : 'Previous month') + '">' + ic('left') + '</button>' +
      '<b>' + esc(day ? fDate(a.d, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : accMonthName(a.m)) + '</b><button type="button" class="icon-btn ac-nx" data-act="accM" data-d="1" aria-label="' + (day ? 'Next day' : 'Next month') + '"' + (atEnd ? ' disabled' : '') + '>' + ic('left') + '</button>' +
      (day && a.d !== td ? '<button type="button" class="btn btn-sm btn-ghost" data-act="accToday">Today</button>' : '') + '</div>' +
    (adm ? '<label class="ac-who"><span class="label">Whose report</span><select class="input" data-act="accWho" aria-label="Whose report">' + people.map(function(x){ return '<option value="' + esc(x.username) + '"' + (x.username === a.u ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></label>' : '') + '</div>';
  if (!mine && !day && !a.saved) state0 = '<span class="pill off">Not saved yet</span>';
  var state = state0 ? state0 : a.dirty ? '<span class="pill Pending">Not ' + (day ? 'submitted' : 'saved') + '</span>' : day ? (a.saved ? '<span class="pill Confirmed">Submitted ' + esc(accTime(a.at)) + '</span>' : '<span class="pill off">Not submitted</span>') : a.saved ? '<span class="pill Confirmed">Saved</span>' : '<span class="pill off">Draft</span>';
  if (mine && !a.lines.length) a.lines.push('');
  var lines = a.lines.length ? '<div class="ac-box' + (mine ? '' : ' is-ro') + '"><ol class="ac-list">' + accLinesHtml(a) + '</ol>' + (mine ? '<button type="button" class="ac-addrow" data-act="accAdd">' + ic('plus') + (day ? 'Add a task' : 'Add a line') + '</button>' : '') + '</div>' : '<p class="hint">' + (mine ? 'No lines yet. Write what you did' + (day ? ' that day' : '') + '.' : 'Nothing ' + (day ? 'submitted' : 'in the records') + ' for this ' + (day ? 'day' : 'month') + ' yet.') + '</p>';
  var roNote = mine ? '' : '<div class="info-note">' + ic('eye') + '<span>View only. ' + esc(shortName(u)) + ' writes and ' + (day ? 'submits' : 'saves') + ' this report from their own account.</span></div>';
  var report, side;
  if (day){
    var off = statusOn(a.u, a.d);
    report = '<section class="panel span-8 ac-rep"><div class="panel-h"><h2>' + (mine ? 'Your daily report' : esc(u.name)) + '</h2>' + state + '</div>' +
      (off && off.kind !== 'to' ? '<div class="info-note">' + ic('sun') + '<span>' + esc(off.label) + ' on this day. No report is needed unless ' + (mine ? 'you' : 'they') + ' worked.</span></div>' : '') +
      roNote +
      '<div class="label ac-lab">Tasks and accomplishments for the day</div>' + lines +
      '<div class="row-btns ac-acts">' + (mine ? '' +
      '<button type="button" class="btn btn-primary" data-act="accSave"' + (a.dirty || !a.saved ? '' : ' disabled') + '>' + ic('check') + '<span class="ac-sv">' + (!a.saved ? 'Submit' : a.dirty ? 'Submit changes' : 'Submitted') + '</span></button>' : '') +
      (a.lines.length ? '<button type="button" class="btn btn-ghost" data-act="accCopy">' + ic('copy') + 'Copy</button><button type="button" class="btn btn-ghost" data-act="accPrint">' + ic('print') + 'Print</button>' : '') + '</div></section>';
    side = (mine ? accSideSugg(a, adm) : '') + (adm ? accWhoSent(a.d) : '');
  } else {
    var dr = accMonthDraft(a.u, a.m), wd = accDays(a.m).filter(accWorkday).length;
    report = '<section class="panel span-8 ac-rep"><div class="panel-h"><h2>' + (mine ? 'Your monthly report' : esc(u.name)) + '</h2>' + state + '</div>' +
      '<p class="ac-src">' + ic('list') + '<span><b>' + dr.submitted + ' of ' + wd + '</b> working days have a daily report.</span></p>' +
      (mine ? 
      '<div class="ac-meta"><div class="field"><label for="acPos">Position</label><input class="input" id="acPos" data-k="position" value="' + esc(a.position) + '" maxlength="80" placeholder="e.g. Information Officer I"></div>' +
      '<div class="field"><label for="acTown">Hometown</label><input class="input" id="acTown" data-k="town" value="' + esc(a.town) + '" maxlength="80" placeholder="e.g. Daet, Camarines Norte"></div></div>'
      : roNote + '<div class="ac-head"><div><span class="label">Position</span><b>' + esc(a.position || '—') + '</b></div><div><span class="label">Hometown</span><b>' + esc(a.town || '—') + '</b></div></div>') +
      '<div class="label ac-lab">What ' + (mine ? 'you' : 'they') + ' did</div>' + lines +
      '<div class="row-btns ac-acts">' + (mine ? '' +
      '<button type="button" class="btn btn-primary" data-act="accSave"' + (a.dirty || !a.saved ? '' : ' disabled') + '>' + ic('check') + '<span class="ac-sv">' + (a.saved && !a.dirty ? 'Saved' : 'Save') + '</span></button>' : '') +
      (a.lines.length ? '<button type="button" class="btn btn-ghost" data-act="accPrint">' + ic('print') + 'Print</button>' : '') + '</div></section>';
    side = mine ? accSideSugg(a) : '';
  }
  var acts = adm && !day ? '<button class="btn btn-glass" data-act="accAll">' + ic('print') + 'Print everyone’s</button><button class="btn btn-glass" data-act="accNotedEdit">' + ic('edit') + 'Noted by</button>' : '';
  return { eyebrow: 'Accomplishment report', title: day ? (a.d === td ? 'Today' : fDate(a.d, { weekday: 'long', month: 'long', day: 'numeric' })) : accMonthName(a.m),
    sub: day ? 'Due by 4:30 PM.' : 'For the monthly report and payroll.',
    actions: acts, body: ctrl + '<div class="grid">' + report + '<div class="span-4 ac-side">' + side + '</div></div>' };
}
function accSideSugg(a, quiet){
  var sg = accSugg(a);
  if (!sg.length) return '';
  return '<section class="panel ac-sug"><div class="panel-h"><h2>Suggestions</h2>' + (sg.length ? '<button type="button" class="btn btn-sm btn-ghost" data-act="accAddAll">Add all</button>' : '') + '</div>' +
    (sg.length ? sg.map(function(g){ return '<div class="ac-g"><div class="label">' + ic(g[0]) + esc(g[1]) + '</div><ul class="ac-sl">' + g[2].map(function(l){ return '<li><span>' + esc(l) + '</span><button type="button" class="btn btn-sm btn-ghost" data-act="accSug" data-t="' + esc(l) + '" aria-label="Add: ' + esc(l) + '">' + ic('plus') + 'Add</button></li>'; }).join('') + '</ul></div>'; }).join('')
      : '') + '</section>';
}
/* admins: who has sent the day's report */
function accWhoSent(d){
  var ppl = S.users.filter(function(x){ return x.active; }).sort(function(x, y){ return x.name < y.name ? -1 : 1; }), sent = 0, rows = ppl.map(function(x){
    var r = accDay(x.username, d), st;
    if (r && r.at){ sent++; st = '<span class="pill Confirmed">' + esc(accTime(r.at)) + '</span>'; }
    else if (accAway(x.username, d)) st = '<span class="pill off">' + esc(statusOn(x.username, d).kind === 'leave' ? 'On leave' : 'Day off') + '</span>';
    else st = '<span class="pill Pending">Not yet</span>';
    return '<li><button type="button" class="ac-ws" data-act="accOpenU" data-u="' + esc(x.username) + '">' + avatarHtml(x, 28) + '<span>' + esc(x.name) + '</span>' + st + '</button></li>';
  }).join('');
  return '<section class="panel ac-sent"><div class="panel-h"><h2>Submitted · ' + sent + ' of ' + ppl.length + '</h2></div><ul class="ac-wl">' + rows + '</ul></section>';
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
/* tapping the 4:30 reminder opens today's daily report */
(function(){
  if (!/[?&]go=daily\b/.test(location.search)) return;
  S._goDaily = true;
  try { history.replaceState(history.state, '', location.pathname + '#accomp'); } catch(e){}
})();

/* ---------- editing ---------- */
function accTouch(){ var a = S.acc; if (!a) return; a.dirty = true; var b = document.querySelector('[data-act="accSave"]'); if (b){ b.disabled = false; var sv = b.querySelector('.ac-sv'); if (sv) sv.textContent = a.mode === 'day' ? (a.saved ? 'Submit changes' : 'Submit') : 'Save'; }
  var p = document.querySelector('.ac-rep .panel-h .pill'); if (p){ p.className = 'pill Pending'; p.textContent = a.mode === 'day' ? 'Not submitted' : 'Not saved'; } }
function accGrow(t){ t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
function accSizeAll(){ document.querySelectorAll('.ac-t').forEach(accGrow); }
function accSave(){
  var a = S.acc; if (!a || a.u !== S.me.username) return Promise.resolve();
  a.lines = a.lines.map(function(l){ return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  var p, msg;
  if (a.mode === 'day'){ if (!a.lines.length){ toast('Add at least one task first.'); render(); return Promise.resolve(); } p = { date: a.d, lines: JSON.stringify(a.lines), submit: '1' }; msg = 'Daily report submitted'; }
  else { p = { month: a.m, lines: JSON.stringify(a.lines), position: a.position, town: a.town }; msg = 'Report saved'; }
  return act(a.mode === 'day' ? 'saveDaily' : 'saveAccomp', p, msg).then(function(){ a.key = ''; render(); });
}
document.addEventListener('input', function(ev){
  var t = ev.target, a = S.acc; if (!a || !t.closest || !t.closest('.ac-rep')) return;
  if (t.classList.contains('ac-t')){ a.lines[+t.dataset.i] = t.value; accGrow(t); accTouch(); }
  else if (t.dataset.k){ a[t.dataset.k] = t.value; accTouch(); }
});
function accFocus(i, at){ var t = document.querySelector('.ac-t[data-i="' + i + '"]'); if (!t) return; t.focus(); var n = at == null ? t.value.length : at; try { t.setSelectionRange(n, n); } catch(e){} }
document.addEventListener('keydown', function(ev){
  var t = ev.target, a = S.acc; if (!a || !t.classList || !t.classList.contains('ac-t') || ev.isComposing) return;
  var i = +t.dataset.i;
  if (ev.key === 'Enter' && !ev.shiftKey){
    ev.preventDefault();
    var v = t.value, at = t.selectionStart, end = t.selectionEnd;
    a.lines[i] = v.slice(0, at).replace(/\s+$/, ''); a.lines.splice(i + 1, 0, v.slice(end).replace(/^\s+/, ''));
    accTouch(); render(); accFocus(i + 1, 0);
  } else if (ev.key === 'Backspace' && t.selectionStart === 0 && t.selectionEnd === 0 && i > 0){
    ev.preventDefault();
    var prev = a.lines[i - 1] || '', join = prev.length; a.lines[i - 1] = prev + (t.value ? (prev ? ' ' : '') + t.value : ''); a.lines.splice(i, 1);
    accTouch(); render(); accFocus(i - 1, join);
  } else if ((ev.key === 'ArrowUp' && t.selectionStart === 0 && i > 0) || (ev.key === 'ArrowDown' && t.selectionEnd === t.value.length && i < a.lines.length - 1)){
    ev.preventDefault(); accFocus(i + (ev.key === 'ArrowUp' ? -1 : 1));
  }
});
document.addEventListener('paste', function(ev){
  var t = ev.target, a = S.acc; if (!a || !t.classList || !t.classList.contains('ac-t')) return;
  var tx = (ev.clipboardData || window.clipboardData).getData('text') || '';
  var parts = tx.split(/\r?\n/).map(function(x){ return x.replace(/^\s*([-–•*]|\d+[.)])\s+/, '').trim(); }).filter(Boolean);
  if (parts.length < 2) return;
  ev.preventDefault();
  var i = +t.dataset.i, v = t.value, before = v.slice(0, t.selectionStart), after = v.slice(t.selectionEnd);
  parts[0] = before + parts[0]; parts[parts.length - 1] += after;
  a.lines.splice.apply(a.lines, [i, 1].concat(parts)); accTouch(); render(); accFocus(i + parts.length - 1);
});
document.addEventListener('change', function(ev){
  var t = ev.target; if (!t.matches || !t.matches('select[data-act="accWho"]')) return;
  accLeave(function(){ S.acc.u = t.value; S.acc.key = ''; render(); }, function(){ t.value = S.acc.u; });
});
/* unsaved changes: ask before they are thrown away */
function accLeave(go, stay){
  var a = S.acc; if (!a || !a.dirty) return go();
  var day = a.mode === 'day';
  modal(day ? 'Submit your changes?' : 'Save your changes?', '<p style="margin:0">The ' + (day ? 'daily report for ' + esc(accLongDate(a.d)) : 'report for ' + esc(accMonthName(a.m))) + ' has changes that are not ' + (day ? 'submitted' : 'saved') + ' yet.</p>',
    '<button type="button" class="btn btn-ghost" data-act="accDrop">Don’t ' + (day ? 'submit' : 'save') + '</button><button type="button" class="btn btn-primary" data-act="accKeep">' + ic('check') + (day ? 'Submit' : 'Save') + '</button>');
  M.accGo = go; M.accStay = stay;
}
window.addEventListener('beforeunload', function(ev){ if (S.acc && S.acc.dirty && S.view === 'accomp'){ ev.preventDefault(); ev.returnValue = ''; } });
/* the daily report as text, in the office format, for the group chat */
function accDailyText(a){ var u = userOf(a.u) || S.me; return u.name + '\n' + accLongDate(a.d) + '\nTasks and Accomplishments for the Day\n\n' + a.lines.filter(function(l){ return l.trim(); }).map(function(l){ return '* ' + l.trim(); }).join('\n'); }
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act]'); if (!t) return;
  var k = t.dataset.act, a = S.acc;
  if (k === 'accMode'){ if (a.mode === t.dataset.v) return; accLeave(function(){ a.mode = t.dataset.v; a.key = ''; render(); }); }
  else if (k === 'accM'){ var dir = +t.dataset.d;
    if (a.mode === 'day'){ var nd = addDays(a.d, dir); if (nd > today()) return; accLeave(function(){ a.d = nd; a.key = ''; render(); }); }
    else { var m = dir > 0 ? accNextM(a.m) : accPrevM(a.m); if (m > today().slice(0, 7)) return; accLeave(function(){ a.m = m; a.key = ''; render(); }); } }
  else if (k === 'accToday') accLeave(function(){ a.d = today(); a.key = ''; render(); });
  else if (k === 'accOpenU') accLeave(function(){ a.u = t.dataset.u; a.key = ''; render(); window.scrollTo(0, 0); });
  else if (k === 'accAdd'){ a.lines.push(''); accTouch(); render(); var ts = document.querySelectorAll('.ac-t'); if (ts.length) ts[ts.length - 1].focus(); }
  else if (k === 'accDel'){ var i = +t.dataset.i, was = a.lines[i]; a.lines.splice(i, 1); accTouch(); render();
    if (was && was.trim()) toastUndo('Line deleted', function(){ a.lines.splice(i, 0, was); accTouch(); render(); }); }
  else if (k === 'accMv'){ var j = +t.dataset.i, d = +t.dataset.d, x = a.lines[j]; if (j + d < 0 || j + d >= a.lines.length) return; a.lines[j] = a.lines[j + d]; a.lines[j + d] = x; accTouch(); render();
    var mli = document.querySelector('.ac-li[data-i="' + (j + d) + '"]'); if (mli){ mli.classList.add('is-on');
      var nb = mli.querySelector('[data-act="accMv"][data-d="' + d + '"]:not([disabled])') || mli.querySelector('[data-act="accMv"]:not([disabled])') || mli.querySelector('.ac-t'); if (nb) nb.focus(); } }
  else if (k === 'accSug'){ a.lines.push(t.dataset.t); accTouch(); render(); }
  else if (k === 'accAddAll'){ accSugg(a).forEach(function(g){ g[2].forEach(function(l){ a.lines.push(l); }); }); accTouch(); render(); }
  else if (k === 'accSave') busy(t, accSave());
  else if (k === 'accCopy'){ var tx = accDailyText(a); (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(function(){ toast('Copied. Paste it in the group chat.'); }, function(){ toast('Copying is blocked in this browser.'); }); }
  else if (k === 'accKeep'){ var go = M.accGo; closeModal(); accSave().then(function(){ if (go) go(); }); }
  else if (k === 'accDrop'){ var go2 = M.accGo; closeModal(); if (a) a.dirty = false; if (go2) go2(); }
  else if (k === 'accPrint') accPrintModal();
  else if (k === 'accAll') accAllModal();
  else if (k === 'accNotedEdit') accNotedModal();
  else if (k === 'accGo') accPrintGo();
  else if (k === 'accOpen'){ closeModal(); if (!S.acc || !S.acc.dirty){ S.acc = S.acc || null; if (S.acc){ S.acc.mode = 'day'; S.acc.d = today(); S.acc.u = S.me.username; S.acc.key = ''; } } S.view = 'accomp'; render(); window.scrollTo(0, 0); }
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
/* textareas grow to fit after every draw; the reminder link lands on today's report once signed in */
(function(){ var R = render; render = function(){
  if (S._goDaily && S.me){ S._goDaily = false; if (!S.acc || !S.acc.dirty){ S.acc = null; S.view = 'accomp'; } }
  R.apply(this, arguments); if (S.view === 'accomp') accSizeAll(); }; })();
window.addEventListener('resize', function(){ if (S.view === 'accomp') accSizeAll(); });

/* ---------- printing ---------- */
function accFmtDate(d){ return d ? accLongDate(d).toUpperCase() : ''; }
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
/* the daily report: Name, Date, Tasks and Accomplishments for the Day, then the tasks */
function accDayPage(r){
  return '<section class="ar ard"><table class="ar-h"><tr><td>NAME:</td><td>' + esc(accName(r.u)) + '</td></tr><tr><td>DATE:</td><td>' + esc(accFmtDate(r.d)) + '</td></tr></table>' +
    '<div class="ar-t">TASKS AND ACCOMPLISHMENTS FOR THE DAY</div><ul class="ar-l ar-st">' + r.lines.map(function(l){ return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></section>';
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
    '.ard .ar-h{margin-top:4mm}.ard .ar-t{margin:2mm 0 6mm}.ar-st li{margin-bottom:1.5mm}.ar-st li:before{content:"*"}' +
    '.ar-s{break-inside:avoid;line-height:1.15}.ar-pb{margin-left:100mm;width:60mm}.ar-pb span{display:block;text-align:center;width:max-content;min-width:40mm}.ar-nb{margin-top:6mm}' +
    '</style></head><body><img class="hdr" src="to-header.png" alt=""><img class="wm" src="to-watermark.jpg" alt=""><img class="ftr" src="to-footer.png" alt="">' +
    '<table class="pg"><thead><tr><td class="pc"></td></tr></thead><tfoot><tr><td class="pc"></td></tr></tfoot><tbody><tr><td class="pc">' + list.map(function(r){ return r.d ? accDayPage(r) : accPage(r); }).join('') + '</td></tr></tbody></table></body></html>';
}
function accPrint(list){
  var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  var w = f.contentWindow; w.document.open(); w.document.write(accDocHtml(list)); w.document.close();
  var imgs = [].slice.call(w.document.images), go = function(){ try { w.focus(); w.print(); } catch(e){ toast('Printing is blocked in this browser.'); } setTimeout(function(){ f.remove(); }, 60000); };
  Promise.all(imgs.map(function(im){ return im.complete ? 0 : new Promise(function(r){ im.onload = im.onerror = r; }); })).then(function(){ setTimeout(go, 150); });
}
function accPrintModal(){
  var a = S.acc, ls = a.lines.filter(function(l){ return l.trim(); }), day = a.mode === 'day';
  if (!ls.length) return toast('Add at least one line first.');
  modal(day ? 'Print the daily report' : 'Print the report', '<div class="sumbox"><b>' + esc(accName(userOf(a.u))) + '</b><span>' + esc(day ? accLongDate(a.d) : accMonthName(a.m)) + ' · ' + ls.length + ' line' + (ls.length === 1 ? '' : 's') + (day ? '' : ' · dated today, ' + esc(fDate(today()))) + '</span></div>' +
    '<p class="hint" style="margin:0">A4, on the office letterhead.' + (day ? '' : ' Noted by ' + esc(accNoted()[0]) + '.') + (a.dirty ? ' Your changes are ' + (day ? 'submitted' : 'saved') + ' first.' : '') + '</p>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button type="button" class="btn btn-primary" data-act="accGo">' + ic('print') + 'Print</button>');
  M.accPrint = 'one';
}
function accAllModal(){
  var m = S.acc.m, have = [], none = [];
  S.users.filter(function(u){ return u.active; }).sort(function(x, y){ return x.name < y.name ? -1 : 1; }).forEach(function(u){ var d = accDoc(u.username, m); if (d && d.lines && d.lines.length) have.push(u); else none.push(u); });
  modal('Print everyone’s · ' + accMonthName(m), (have.length ? '<div class="field"><span class="label">Saved reports · ' + have.length + '</span><div class="ac-pl">' + have.map(function(u){ return '<label class="check"><input type="checkbox" data-acu="' + esc(u.username) + '" checked><span>' + esc(u.name) + '</span></label>'; }).join('') + '</div></div>' : '<p class="hint">No one has saved a monthly report for ' + esc(accMonthName(m)) + ' yet.</p>') +
    (none.length ? '<p class="hint" style="margin:0">Not saved yet: ' + esc(none.map(function(u){ return shortName(u); }).join(', ')) + '. They save it from their own account. You can open a person’s monthly report to see and print the draft from their daily reports.</p>' : ''),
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
  var go = function(){ var ls = a.lines.filter(function(l){ return l.trim(); });
    accPrint([a.mode === 'day' ? { u: userOf(a.u), d: a.d, lines: ls } : { u: userOf(a.u), m: a.m, lines: ls, date: today(), position: a.position, town: a.town }]); };
  if (a.u === S.me.username && (a.dirty || !a.saved)) accSave().then(go); else go();
}
function accNotedModal(){
  var n = accNoted();
  modal('Noted by', '<p class="hint" style="margin:0 0 12px">Printed at the bottom of every monthly accomplishment report.</p><div class="field"><label for="anN">Name</label><input class="input" id="anN" name="name" value="' + esc(n[0]) + '" maxlength="80" required></div>' +
    '<div class="field"><label for="anT">Position</label><input class="input" id="anT" name="title" value="' + esc(n[1]) + '" maxlength="80"></div><p class="error" id="merr" role="alert"></p>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Save</button>', 'accNoted');
}
document.addEventListener('submit', function(ev){
  var f = ev.target; if (!f.matches || !f.matches('form[data-form="accNoted"]')) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  var b = f.querySelector('[type=submit]');
  busy(b, act('saveAccNoted', { name: f.elements.name.value, title: f.elements.title.value }, 'Saved').then(closeModal).catch(function(e){ var er = document.getElementById('merr'); if (er) er.textContent = e.message; }));
}, true);

/* ---------- Home: today's daily report ---------- */
function dailyCard(){
  var d = today(), me = S.me.username, r = accDay(me, d), sent = !!(r && r.at), nowM = new Date().getHours() * 60 + new Date().getMinutes(), due = !sent && nowM >= 16 * 60 + 30;
  var items = sent ? [] : accDayItems(me, d);
  if (!sent && ((!accWorkday(d) && !items.length) || accAway(me, d))) return '';
  var n = sent ? r.lines.length : (r && r.lines.length) || items.length;
  return '<section class="panel span-12 dn-card' + (due ? ' is-due' : '') + '" aria-labelledby="dnH"><div class="dn-row"><span class="dn-ic">' + ic(sent ? 'check' : 'edit') + '</span><div class="dn-t"><h2 id="dnH">Today’s accomplishment report</h2><span>' +
    (sent ? 'Submitted at ' + esc(accTime(r.at)) + ' · ' + n + ' task' + (n === 1 ? '' : 's') : due ? 'It’s past 4:30. Send what you did today.' : (n ? n + ' task' + (n === 1 ? '' : 's') + ' drafted from today’s work. Submit by 4:30 PM.' : 'Write what you did today. Submit by 4:30 PM.')) + '</span></div>' +
    '<button type="button" class="btn btn-sm ' + (sent ? 'btn-ghost' : 'btn-primary') + '" data-act="accOpen">' + (sent ? 'View' : 'Open and submit') + '</button></div></section>';
}
(function(){
  var VD = viewDashboard;
  viewDashboard = function(){
    var r = VD(); if (!S.me || !r || typeof r.body !== 'string') return r;
    var c = dailyCard(); if (!c) return r;
    var at = r.body.indexOf('<div class="grid dash">');
    if (at >= 0) r.body = r.body.slice(0, at + 23) + c + r.body.slice(at + 23); else r.body = c + r.body;
    return r;
  };
})();
