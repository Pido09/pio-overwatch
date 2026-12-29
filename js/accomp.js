/* =====================================================================
   v133: job tags and the accomplishment report.
   - In Assign people and travel orders, each person can carry a job (Photo, Video, Livestream,
     Write-up, Emcee). Tapping a job shows only the people with that skill.
   - Every month each person has an accomplishment report, drafted from their travel orders,
     dispatches, finished task steps and daily notes. They edit it, save it and print it in the
     office format. Admins can edit and print anyone's.
   ===================================================================== */
var JOB_SHORT = { 'Photo Documentation': 'Photo', 'Video Documentation': 'Video', 'Livestreaming': 'Livestream', 'News and Write-up': 'Write-up', 'Emcee or Hosting': 'Emcee' };
var JOB_VERB = { 'Photo Documentation': 'Conducted photo documentation of', 'Video Documentation': 'Conducted video documentation of', 'Livestreaming': 'Conducted livestreaming coverage of',
  'News and Write-up': 'Wrote and prepared news articles and write-ups on', 'Emcee or Hosting': 'Served as emcee and host for', '': 'Attended and covered' };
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
/* who does what on an event: event tags first, then travel order overrides */
function evJobs(e){
  var out = {};
  Object.keys(e.jobs || {}).forEach(function(u){ if (e.jobs[u]) out[u] = e.jobs[u]; });
  evLinked(e).forEach(function(t){ Object.keys(t.jobs || {}).forEach(function(n){ var u = nameToUser(n); u = u && (u.username || u); if (u && t.jobs[n]) out[u] = t.jobs[n]; }); });
  return out;
}
function toJobs(t){
  var out = {}, ev = t.eventId && S.events.filter(function(x){ return x.id === t.eventId; })[0];
  (t.names || []).forEach(function(n){ var j = (t.jobs || {})[n]; if (!j && ev && ev.jobs){ var u = nameToUser(n); u = u && (u.username || u); if (u && ev.jobs[u]) j = ev.jobs[u]; } if (j) out[n] = j; });
  return out;
}

/* ---------- the "Task by skill" bar above the people list ---------- */
function jobChips(needs, isAssign){
  var needed = (needs || []).filter(function(n){ return JOB_NEEDS.indexOf(n) >= 0; }), list = needed.slice();
  JOB_NEEDS.forEach(function(n){ if (list.indexOf(n) < 0) list.push(n); });
  return '<div class="jb-bar"><div class="jb-bar-h"><span class="jb-nl">Assign by skill</span><span class="jb-cov" aria-live="polite"></span>' +
    (isAssign && needed.length ? '<button type="button" class="btn btn-sm btn-ghost jb-auto" data-act="ppkAutoFill">' + ic('star') + 'Auto-fill</button>' : '') +
    '</div><div class="jb-chips" role="group" aria-label="Filter people by skill">' +
    '<button type="button" class="jb-chip" data-act="ppkNeed" data-n="" aria-pressed="true">All</button>' +
    list.map(function(n){
      var isN = needed.indexOf(n) >= 0;
      return '<button type="button" class="jb-chip' + (isN ? ' is-needed is-open' : '') + '" data-act="ppkNeed" data-n="' + esc(n) + '" aria-pressed="false"' + (isN ? ' title="Needed for this event"' : '') + '><span class="jb-ic" aria-hidden="true"></span>' + esc(JOB_SHORT[n]) + '<span class="jb-cnt"></span></button>';
    }).join('') + '</div></div>';
}
function jobChipsSync(box){
  if (!box) return;
  var counts = {}, isTO = !!box.closest('form[data-form="saveTO"]');
  if (isTO){
    (TO.names || []).forEach(function(n){ var j = (TO.jobs || {})[n]; if (j) counts[j] = (counts[j] || 0) + 1; });
  } else {
    box.querySelectorAll('.ppk-row input:checked').forEach(function(cb){ var j = JOBSEL[cb.value]; if (j) counts[j] = (counts[j] || 0) + 1; });
  }
  var needed = (JOBCTX.needs || []).filter(function(n){ return JOB_NEEDS.indexOf(n) >= 0; }), covN = 0;
  box.querySelectorAll('.jb-chip[data-n]').forEach(function(b){
    var n = b.dataset.n; if (!n) return;
    var c = counts[n] || 0, isN = needed.indexOf(n) >= 0;
    if (isN && c > 0) covN++;
    b.classList.toggle('is-covered', c > 0);
    b.classList.toggle('is-open', isN && c === 0);
    var icEl = b.querySelector('.jb-ic'), cntEl = b.querySelector('.jb-cnt');
    if (icEl) icEl.innerHTML = c > 0 ? ic('tick') : '';
    if (cntEl) cntEl.textContent = c > 0 ? String(c) : (isN ? 'Needed' : '');
  });
  var cov = box.querySelector('.jb-cov'), auto = box.querySelector('.jb-auto');
  if (cov){
    if (needed.length){
      cov.hidden = false;
      cov.textContent = covN === needed.length ? 'All ' + needed.length + ' needed covered' : covN + '/' + needed.length + ' needed covered';
      cov.classList.toggle('is-done', covN === needed.length);
    } else { cov.hidden = true; cov.textContent = ''; }
  }
  if (auto) auto.hidden = !needed.length || covN === needed.length;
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
    r.hidden = !hit && !on; if (!r.hidden) any = true;
    r.querySelectorAll('.ppk-sk').forEach(function(el){ el.classList.toggle('is-match', !!(need && want.indexOf(el.dataset.sk) >= 0)); });
  });
  box.querySelectorAll('.ppk-h').forEach(function(h){ var n = h.nextElementSibling, vis = false; while (n && !n.classList.contains('ppk-h')){ if (!n.hidden) vis = true; n = n.nextElementSibling; } h.hidden = !vis; });
  var none = box.querySelector('.ppk-none'); if (none){ none.hidden = any; none.textContent = need && !any ? 'No one has the ' + JOB_SHORT[need].toLowerCase() + ' skill yet. Add it in Staff skills.' : 'No one matches.'; }
};
/* the picked list on Assign people: each person with their job */
ppkPicked = function(box){
  var bar = box.querySelector('.ppk-picked');
  var on = [].slice.call(box.querySelectorAll('.ppk-row input:checked'));
  on.forEach(function(cb){ if (!Object.prototype.hasOwnProperty.call(JOBSEL, cb.value)) JOBSEL[cb.value] = box.dataset.need || jobFit(userOf(cb.value), JOBCTX.needs); });
  if (bar){
    bar.innerHTML = on.length ? '<span class="ppk-pl">Picked · ' + on.length + '</span>' + on.map(function(cb){ var u = userOf(cb.value), nm = u ? shortName(u) : cb.value;
        return '<span class="chip on jb-pick">' + esc(nm) + jobSel(cb.value, JOBSEL[cb.value] || '', u ? u.name : cb.value, 'ev') + '<button type="button" data-act="ppkDrop" data-u="' + esc(cb.value) + '" aria-label="Remove ' + esc(u ? u.name : cb.value) + '">' + ic('x') + '</button></span>'; }).join('')
      : '<span class="ppk-pl">No one picked yet</span>';
  }
  jobChipsSync(box);
};
(function(){
  var AM = assignModal;
  assignModal = function(id, preNeed){
    var e = S.events.filter(function(x){ return x.id === id; })[0];
    JOBSEL = Object.assign({}, (e && e.jobs) || {}); JOBCTX = { needs: (e && e.needs) || [] };
    AM(id);
    var box = document.querySelector('#modal form[data-form="assignEvent"] .ppk'); if (!box) return;
    jobRowsTag(box);
    var f = box.querySelector('.ppk-f'); if (f) f.insertAdjacentHTML('afterend', jobChips(JOBCTX.needs, true));
    if (preNeed && JOB_NEEDS.indexOf(preNeed) >= 0){
      box.dataset.need = preNeed;
      box.querySelectorAll('[data-act="ppkNeed"]').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.n === preNeed)); });
    }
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
    var pk = document.querySelector('#modal .ppk'), need = pk ? pk.dataset.need || '' : '';
    var box = document.getElementById('toChips');
    if (box && TO.jobs){
      box.querySelectorAll('.chip').forEach(function(ch, i){
        var n = TO.names[i]; if (!n) return;
        if (!Object.prototype.hasOwnProperty.call(TO.jobs, n)) TO.jobs[n] = need || jobFit(nameToUser(n), JOBCTX.needs);
        var b = ch.querySelector('button'); ch.classList.add('jb-pick'); if (b) b.insertAdjacentHTML('beforebegin', jobSel(n, TO.jobs[n] || '', dispName(n), 'to'));
      });
    }
    if (pk) jobChipsSync(pk);
  };
})();
function jobToChips(){
  var f = document.querySelector('#modal form[data-form="saveTO"]'); if (!f) return;
  var evIn = f.querySelector('input[name=eventId]:checked') || f.querySelector('input[type=hidden][name=eventId]');
  var e = evIn && evIn.value && S.events.filter(function(x){ return x.id === evIn.value; })[0];
  JOBCTX = { needs: (e && e.needs) || [] };
  var box = f.querySelector('.ppk'); if (!box || box.querySelector('.jb-bar')) return;
  jobRowsTag(box);
  var fl = box.querySelector('.ppk-f'); if (fl) fl.insertAdjacentHTML('afterend', jobChips(JOBCTX.needs, false));
  ppkApply(box); jobChipsSync(box);
}
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="ppkNeed"]');
  if (t){
    var box = t.closest('.ppk'), val = t.dataset.n || '', next = (!val || box.dataset.need === val) ? '' : val;
    box.dataset.need = next;
    box.querySelectorAll('[data-act="ppkNeed"]').forEach(function(b){ b.setAttribute('aria-pressed', String((b.dataset.n || '') === next)); });
    ppkApply(box); return;
  }
  t = ev.target.closest('[data-act="ppkAutoFill"]');
  if (t){
    var box2 = t.closest('.ppk'), e = S.events.filter(function(x){ return x.id === M.id; })[0];
    if (!box2 || !e) return;
    var covered = {}; box2.querySelectorAll('.ppk-row input:checked').forEach(function(cb){ var j = JOBSEL[cb.value]; if (j) covered[j] = 1; });
    var missing = (JOBCTX.needs || []).filter(function(n){ return JOB_NEEDS.indexOf(n) >= 0 && !covered[n]; });
    if (!missing.length) return;
    var LM = loadMap(), picked = {};
    box2.querySelectorAll('.ppk-row input:checked').forEach(function(cb){ picked[cb.value] = 1; });
    var L = function(u){ return LM[u.username] || { n: 0, last: '' }; };
    var fair = function(a, b){ return L(a).n - L(b).n || (L(a).last || '0').localeCompare(L(b).last || '0') || byDiv(a, b); };
    var pool = S.users.filter(function(u){ if (!u.active || u.role === 'admin' || picked[u.username]) return false; var b = busyRange(u.username, e); return !(b && b.hard); });
    var added = 0, lastCb = null;
    missing.forEach(function(n){
      var sk = NEED_SKILL[n] || [], c = pool.filter(function(u){ return !picked[u.username] && skillsOf(u).some(function(x){ return sk.indexOf(x) >= 0; }); }).sort(fair)[0];
      if (!c) return;
      var cb = box2.querySelector('.ppk-row input[name=user][value="' + c.username + '"]');
      if (cb && !cb.checked){ picked[c.username] = 1; JOBSEL[c.username] = n; cb.checked = true; lastCb = cb; added++; }
    });
    if (lastCb) lastCb.dispatchEvent(new Event('change', { bubbles: true }));
    toast(added ? 'Filled ' + added + ' skill' + (added === 1 ? '' : 's') : 'No free staff found for the remaining skills');
    return;
  }
  t = ev.target.closest('[data-act="evAssignSkill"]');
  if (t && typeof assignModal === 'function') assignModal(t.dataset.id, t.dataset.need);
});
document.addEventListener('change', function(ev){
  var s = ev.target; if (!s.classList || !s.classList.contains('jb-sel')) return;
  if (s.dataset.jc === 'to'){ TO.jobs = TO.jobs || {}; TO.jobs[s.dataset.jk] = s.value; } else JOBSEL[s.dataset.jk] = s.value;
  var pk = s.closest('.ppk') || document.querySelector('#modal .ppk'); if (pk) jobChipsSync(pk);
});
/* the chip's ✕ and the select live together; a tap on the select must not remove the person */
document.addEventListener('click', function(ev){ if (ev.target.closest && ev.target.closest('.jb-sel')) ev.stopPropagation(); }, true);

/* ---------- show the jobs on the event and the travel order ---------- */
function jobListHtml(map, nameOf){
  var keys = Object.keys(map).filter(function(k){ return map[k]; }); if (!keys.length) return '';
  return '<span class="jb-list">' + keys.map(function(k){ return '<span class="jb-tag"><b>' + esc(nameOf(k)) + '</b>' + esc(JOB_SHORT[map[k]] || map[k]) + '</span>'; }).join('') + '</span>';
}
function evSkillCoverageHtml(e){
  var jobs = evJobs(e), byJob = {}, needs = (e.needs || []).filter(function(n){ return JOB_NEEDS.indexOf(n) >= 0; }), seen = {};
  Object.keys(jobs).forEach(function(u){ var j = jobs[u]; if (!j) return; (byJob[j] = byJob[j] || []).push(shortName(userOf(u) || { name: u })); });
  var canPick = e.status !== 'Cancelled' && canSched();
  var slots = needs.map(function(n){
    seen[n] = 1;
    var who = byJob[n] || [], label = JOB_SHORT[n] || n;
    if (who.length) return '<span class="jb-slot is-covered">' + ic('tick') + '<b>' + esc(label) + '</b><span>' + esc(who.join(', ')) + '</span></span>';
    if (canPick) return '<button type="button" class="jb-slot is-open" data-act="evAssignSkill" data-id="' + esc(e.id) + '" data-need="' + esc(n) + '"><b>' + esc(label) + '</b><span>Assign</span></button>';
    return '<span class="jb-slot is-open"><b>' + esc(label) + '</b><span>Needs someone</span></span>';
  });
  Object.keys(byJob).forEach(function(n){
    if (seen[n]) return;
    slots.push('<span class="jb-slot is-covered">' + ic('tick') + '<b>' + esc(JOB_SHORT[n] || n) + '</b><span>' + esc(byJob[n].join(', ')) + '</span></span>');
  });
  if ((e.needs || []).indexOf('Other') >= 0 || e.needOther) slots.push('<span class="pill off">' + esc(e.needOther || 'Other') + '</span>');
  return slots.length ? '<div class="jb-slots">' + slots.join('') + '</div>' : '';
}
(function(){
  var EC = evCard;
  evCard = function(e){
    var h = EC(e), cov = evSkillCoverageHtml(e);
    if (cov) h = h.replace(/<dt>Needed<\/dt><dd>[\s\S]*?<\/dd>/, '<dt>Skills</dt><dd>' + cov + '</dd>');
    return h;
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
   Weekly: each person submits what they did that week (Name, Date covered, Tasks and Accomplishments for the Week).
   The app drafts it from the week's travel orders, dispatches and finished task steps; they edit and submit by Friday 4:30 PM.
   Monthly: collates the counts of video documentation, photo documentation and written articles plus other activities
   so the monthly report stays compact for payroll and year-end filing. Edited, saved and printed on the letterhead.
   ===================================================================== */
var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function accMonthName(m){ return MONTHS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4); }
function accPrevM(m){ var y = +m.slice(0, 4), n = +m.slice(5, 7) - 1; if (n < 1){ n = 12; y--; } return y + '-' + String(n).padStart(2, '0'); }
function accNextM(m){ var y = +m.slice(0, 4), n = +m.slice(5, 7) + 1; if (n > 12){ n = 1; y++; } return y + '-' + String(n).padStart(2, '0'); }
function accLastDay(m){ return new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(); }
function accCurQuarter(d){ return d.slice(0, 4) + '-Q' + (Math.floor((+d.slice(5, 7) - 1) / 3) + 1); }
function accQuarterMonths(q){
  var y = q.slice(0, 4), n = +q.slice(6), m0 = (n - 1) * 3 + 1;
  return [0, 1, 2].map(function(i){ return y + '-' + String(m0 + i).padStart(2, '0'); });
}
function accQuarterRange(q){ var ms = accQuarterMonths(q); return [ms[0] + '-01', ms[2] + '-' + String(accLastDay(ms[2])).padStart(2, '0')]; }
function accQuarterShift(q, dir){
  var y = +q.slice(0, 4), n = +q.slice(6) + dir;
  while (n < 1){ n += 4; y--; }
  while (n > 4){ n -= 4; y++; }
  return y + '-Q' + n;
}
function accQuarterLabel(q){
  var n = +q.slice(6), ms = ['Jan–Mar', 'Apr–Jun', 'Jul–Sep', 'Oct–Dec'];
  return 'Q' + n + ' ' + q.slice(0, 4) + ' (' + ms[n - 1] + ')';
}
function accYearRange(y){ return [y + '-01-01', y + '-12-31']; }
function accYearMonths(y){ var out = []; for (var i = 1; i <= 12; i++) out.push(y + '-' + String(i).padStart(2, '0')); return out; }
function accWeeksInRange(d1, d2){
  var out = [], seen = {}, stop = d2 < today() ? d2 : today();
  for (var d = d1; d <= stop; d = addDays(d, 1)){
    var ws = accWeekStart(d), we = accWeekEnd(ws);
    if (!seen[ws] && we >= d1 && ws <= d2){ seen[ws] = 1; out.push(ws); }
  }
  return out;
}
function accLongDate(d){ return MONTHS[+d.slice(5, 7) - 1] + ' ' + (+d.slice(8, 10)) + ', ' + d.slice(0, 4); }
function accWeekStart(d){ var x = pd(d), w = x.getDay(); return addDays(d, -(w === 0 ? 6 : w - 1)); }
function accWeekEnd(ws){ return addDays(ws, 6); }
function accWeekLabel(ws){ var we = accWeekEnd(ws); return fRange(ws, we, { month: 'short', day: 'numeric', year: 'numeric' }); }
/* the hometown printed after the name: the person's last report, else Daet */
function accTownOf(u){ var l = (S.accomps || []).filter(function(x){ return x.username === u && x.town; }).sort(function(a, b){ return a.month < b.month ? 1 : -1; })[0]; return l ? l.town : 'Daet, Camarines Norte'; }
function accDoc(u, m){ return (S.accomps || []).filter(function(x){ return x.username === u && x.month === m; })[0] || null; }
/* one day's report: { lines, at } */
function accDay(u, d){
  var doc = accDoc(u, d.slice(0, 7)), r = doc && doc.daily && doc.daily[d]; if (!r) return null;
  if (typeof r === 'string') return { lines: r.split(/\n+/).map(function(x){ return x.replace(/^[\s\-•*]+/, '').trim(); }).filter(Boolean), at: '' };
  return { lines: (r.lines || []).slice(), at: r.at || '' };
}
/* daily notes saved during a week (Mon-Sun), merged for weekly drafting & rollups */
function accWeekDaily(u, ws){
  var we = accWeekEnd(ws), dl = [], days = 0, at = '';
  for (var d = ws; d <= we; d = addDays(d, 1)){
    var dr = accDay(u, d);
    if (dr && dr.lines.length){ dl = dl.concat(dr.lines); days++; if (dr.at > at) at = dr.at; }
  }
  return { lines: accUniq(dl), days: days, at: at };
}
/* one week's official submitted report (keyed by Monday YYYY-MM-DD) */
function accWeek(u, ws){
  var we = accWeekEnd(ws), doc = accDoc(u, ws.slice(0, 7)), r = doc && doc.weekly && doc.weekly[ws];
  if (!r && we.slice(0, 7) !== ws.slice(0, 7)){ var doc2 = accDoc(u, we.slice(0, 7)); r = doc2 && doc2.weekly && doc2.weekly[ws]; }
  return r ? { lines: (r.lines || []).slice(), at: r.at || '' } : null;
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
  var L = { 'Design': 'Designed and prepared the ' + n + ' for ' + tt + ' for social media posting', 'Caption': 'Wrote the caption for the ' + n + ' on ' + tt + ' for social media posting', 'Proofreading': 'Proofread the caption for the ' + n + ' on ' + tt,
    'Posting': 'Posted the ' + n + ' on ' + tt + ' on the office’s official social media pages', 'Selection and editing': 'Selected, branded, and edited the photos of ' + tt,
    'Editing': 'Edited and prepared the video on ' + tt + ' for social media posting', 'Review': 'Reviewed the ' + n + ' on ' + tt };
  return L[s.name] || accCap(s.name + ' for the ' + n + ' on ' + tt);
}
function accToUser(t, un, u){
  var hit = (t.names || []).filter(function(n){ return sameName(n, u.name); })[0];
  if (hit) return hit;
  var idx = (t.usernames || []).indexOf(un);
  return idx >= 0 ? ((t.names || [])[idx] || u.name) : '';
}
function accNoShow(rec, un, nm, d){
  return noShowDays(rec, un).indexOf(d) >= 0 || (nm && noShowDays(rec, nm).indexOf(d) >= 0);
}
function accEvDone(e, un, u, d){
  if (evKind(e) === 'tasking') return assignedOn(e, un, d) && !dayOffOn(un, d) && !accNoShow(e, un, u.name, d);
  if (dayOffOn(un, d) || accNoShow(e, un, u.name, d)) return false;
  return evLinked(e).some(function(t){
    if (t.dateFrom > d || (t.dateTo || t.dateFrom) < d) return false;
    var nm = accToUser(t, un, u);
    return !!nm && !accNoShow(t, un, nm, d);
  });
}
function accDayItems(un, d){
  var u = userOf(un), out = [], tosDone = {}; if (!u) return out;
  S.events.forEach(function(e){
    if (e.status === 'Cancelled' || e._del || evDays(e).indexOf(d) < 0) return;
    evLinked(e).forEach(function(t){ tosDone[t.id] = 1; });
    if (!accEvDone(e, un, u, d)) return;
    out.push(accEvLine(evJobs(e)[un] || '', e.title, e.venue));
  });
  (S.travelOrders || []).forEach(function(t){
    if (tosDone[t.id] || t.status === 'Cancelled' || isOffsetTO(t) || t.dateFrom > d || (t.dateTo || t.dateFrom) < d) return;
    var nm = accToUser(t, un, u); if (!nm || dayOffOn(un, d) || accNoShow(t, un, nm, d)) return;
    out.push(accEvLine(toJobs(t)[nm] || '', t.event, t.destination));
  });
  (typeof tasksAll === 'function' ? tasksAll() : []).forEach(function(t){ taskStepsOf(t).forEach(function(s){ if (s.doneBy === un && taskDay(s.doneAt) === d) out.push(accStepLine(t, s)); }); });
  return accUniq(out.filter(Boolean));
}
function accWeekItems(un, ws){
  var we = accWeekEnd(ws), stop = we < today() ? we : today(), out = [];
  for (var d = ws; d <= stop; d = addDays(d, 1)) out = out.concat(accDayItems(un, d));
  return accUniq(out);
}
function accDays(m){ var end = m + '-' + String(accLastDay(m)).padStart(2, '0'), stop = end < today() ? end : today(), out = []; for (var d = m + '-01'; d <= stop; d = addDays(d, 1)) out.push(d); return out; }
function accWorkday(d){ var w = pd(d).getDay(); return w !== 0 && w !== 6 && !holidayOn(d); }
function accAway(u, d){ var s = statusOn(u, d); return !!(s && s.kind !== 'to'); }
function accWeeksOfMonth(m){
  var end = m + '-' + String(accLastDay(m)).padStart(2, '0'), stop = end < today() ? end : today();
  var out = [], seen = {};
  for (var d = m + '-01'; d <= stop; d = addDays(d, 1)){
    var ws = accWeekStart(d);
    if (!seen[ws] && addDays(ws, 4).slice(0, 7) === m){ seen[ws] = 1; out.push(ws); }
  }
  return out;
}
/* collate video documentation, photo documentation, written articles and task steps for a date range */
function accCollateRange(un, d1, d2, sumAll){
  var u = userOf(un), m1 = d1, m2 = d2 < today() ? d2 : today();
  var vidEv = 0, phoEv = 0, artEv = 0, liveEv = 0, emceeEv = 0, covEv = 0, vidEd = 0, phoEd = 0, artTk = 0, proofTk = 0, desTk = 0, postTk = 0, other = [];
  if (u && m1 <= m2){
    var tosDone = {};
    S.events.forEach(function(e){
      if (e.status === 'Cancelled' || e._del) return;
      var ds = evDays(e).filter(function(d){ return d >= m1 && d <= m2 && accEvDone(e, un, u, d); });
      if (!ds.length) return;
      var eDays = evDays(e);
      evLinked(e).forEach(function(t){
        var tFrom = t.dateFrom < m1 ? m1 : t.dateFrom, tTo = (t.dateTo || t.dateFrom) > m2 ? m2 : (t.dateTo || t.dateFrom);
        var hasUncovered = false;
        for (var td0 = tFrom; td0 <= tTo; td0 = addDays(td0, 1)){
          if (eDays.indexOf(td0) < 0 && !dayOffOn(un, td0, true)){ hasUncovered = true; break; }
        }
        if (!hasUncovered) tosDone[t.id] = 1;
      });
      var job = evJobs(e)[un] || '';
      if (job === 'Video Documentation') vidEv++;
      else if (job === 'Photo Documentation') phoEv++;
      else if (job === 'News and Write-up') artEv++;
      else if (sumAll && job === 'Livestreaming') liveEv++;
      else if (sumAll && job === 'Emcee or Hosting') emceeEv++;
      else if (sumAll) covEv++;
      else other.push(accEvLine(job, e.title, e.venue));
    });
    (S.travelOrders || []).forEach(function(t){
      if (tosDone[t.id] || t.status === 'Cancelled' || isOffsetTO(t) || t.dateFrom > m2 || (t.dateTo || t.dateFrom) < m1) return;
      var nm = accToUser(t, un, u); if (!nm) return;
      var anyDay = false;
      for (var d = (t.dateFrom < m1 ? m1 : t.dateFrom); d <= ((t.dateTo || t.dateFrom) > m2 ? m2 : (t.dateTo || t.dateFrom)); d = addDays(d, 1)){
        if (!dayOffOn(un, d) && !accNoShow(t, un, nm, d)){ anyDay = true; break; }
      }
      if (!anyDay) return;
      var job = toJobs(t)[nm] || '';
      if (job === 'Video Documentation') vidEv++;
      else if (job === 'Photo Documentation') phoEv++;
      else if (job === 'News and Write-up') artEv++;
      else if (sumAll && job === 'Livestreaming') liveEv++;
      else if (sumAll && job === 'Emcee or Hosting') emceeEv++;
      else if (sumAll) covEv++;
      else other.push(accEvLine(job, t.event, t.destination));
    });
    (typeof tasksAll === 'function' ? tasksAll() : []).forEach(function(t){
      var steps = taskStepsOf(t).filter(function(s){ var sd = taskDay(s.doneAt); return s.doneBy === un && sd >= m1 && sd <= m2; });
      if (!steps.length) return;
      var tp = t.template || 'other';
      steps.forEach(function(s){
        if (s.type === 'proof'){ proofTk++; return; }
        if (s.type === 'post'){ postTk++; return; }
        if (isCaptionStep(s)){ artTk++; return; }
        if ((tp === 'video' && s.type === 'work') || s.name === 'Editing'){ vidEd++; return; }
        if ((tp === 'photo' && s.type === 'work') || s.name === 'Selection and editing'){ phoEd++; return; }
        if (s.name === 'Design'){ desTk++; return; }
        other.push(accStepLine(t, s));
      });
    });
  }
  var summary = [];
  if (covEv) summary.push('Attended and covered ' + covEv + ' ' + (covEv === 1 ? 'event of the Provincial Government' : 'events and activities of the Provincial Government'));
  if (phoEv) summary.push('Conducted photo documentation for ' + phoEv + ' ' + (phoEv === 1 ? 'event of the Provincial Government' : 'events and activities of the Provincial Government'));
  if (vidEv) summary.push('Conducted video documentation for ' + vidEv + ' ' + (vidEv === 1 ? 'event of the Provincial Government' : 'events and activities of the Provincial Government'));
  var artTot = artEv + artTk;
  if (artTot) summary.push('Wrote and prepared ' + artTot + ' ' + (artTot === 1 ? 'article/caption' : 'articles and captions') + ' for social media and newspaper releases of the office');
  if (liveEv) summary.push('Conducted livestreaming coverage for ' + liveEv + ' ' + (liveEv === 1 ? 'event of the Provincial Government' : 'events and activities of the Provincial Government'));
  if (emceeEv) summary.push('Served as emcee and host for ' + emceeEv + ' ' + (emceeEv === 1 ? 'event of the Provincial Government' : 'events and activities of the Provincial Government'));
  if (vidEd) summary.push('Edited and prepared ' + vidEd + ' ' + (vidEd === 1 ? 'video/reel' : 'videos and reels') + ' for social media postings');
  if (phoEd) summary.push('Selected, branded, and edited ' + phoEd + ' ' + (phoEd === 1 ? 'photo set' : 'photo sets') + ' for social media postings');
  if (proofTk) summary.push('Proofread ' + proofTk + ' ' + (proofTk === 1 ? 'caption/news release' : 'captions and news releases') + ' for social media and newspaper releases of the office');
  if (desTk) summary.push('Designed ' + desTk + ' ' + (desTk === 1 ? 'pubmat/graphic' : 'pubmats, congratulatory graphics, and infographics') + ' for social media postings');
  if (postTk) summary.push('Posted ' + postTk + ' ' + (postTk === 1 ? 'output' : 'outputs') + ' on the office’s official social media pages');
  return {
    counts: { video: vidEv + vidEd, photo: phoEv + phoEd, articles: artTot, proof: proofTk, design: desTk, posted: postTk, live: liveEv, emcee: emceeEv, covered: covEv },
    summary: summary,
    other: accUniq(other.filter(Boolean))
  };
}
function accMonthCollate(un, m){
  return accCollateRange(un, m + '-01', m + '-' + String(accLastDay(m)).padStart(2, '0'), true);
}
function accAutoKeys(un, d1, d2){
  var keys = {}, stop = d2 < today() ? d2 : today();
  for (var d = d1; d <= stop; d = addDays(d, 1)) accDayItems(un, d).forEach(function(l){ keys[accKey(l)] = 1; });
  return keys;
}
/* the month: collated video/photo/article totals + non-collated activities; weekly reports remain in Suggestions */
function accMonthDraft(un, m){
  var col = accMonthCollate(un, m), wks = accWeeksOfMonth(m), fromWeekly = [], n = 0;
  var end = m + '-' + String(accLastDay(m)).padStart(2, '0');
  var akFrom = wks.length && wks[0] < m + '-01' ? wks[0] : m + '-01';
  var akTo = wks.length && accWeekEnd(wks[wks.length - 1]) > end ? accWeekEnd(wks[wks.length - 1]) : end;
  var autoKeys = accAutoKeys(un, akFrom, akTo);
  col.other.forEach(function(l){ autoKeys[accKey(l)] = 1; });
  wks.forEach(function(ws){
    var r = accWeek(un, ws), wd = !r ? accWeekDaily(un, ws) : null;
    if (r && r.lines.length){ fromWeekly = fromWeekly.concat(r.lines); if (r.at) n++; }
    else if (wd && wd.lines.length){ fromWeekly = fromWeekly.concat(wd.lines); }
  });
  var extra = fromWeekly.filter(function(l){ return !autoKeys[accKey(l)]; });
  var compact = accUniq(col.summary.concat(col.other).concat(extra));
  return { counts: col.counts, collated: col.summary, weekly: accUniq(fromWeekly), app: accUniq(col.other), compact: compact, submitted: n, totalWeeks: wks.length };
}

/* ---------- state ---------- */
function accState(){
  var me = S.me.username, td = today(), lead = typeof canLead === 'function' && canLead();
  if (!S.acc) S.acc = { mode: 'week', scope: 'one', u: me, d: td, w: accWeekStart(td), m: +td.slice(8, 10) <= 7 ? accPrevM(td.slice(0, 7)) : td.slice(0, 7), q: accCurQuarter(td), y: td.slice(0, 4) };
  if (!S.acc.d) S.acc.d = td;
  if (!S.acc.q) S.acc.q = accCurQuarter(td);
  if (!S.acc.y) S.acc.y = td.slice(0, 4);
  if (!isAdmin()){
    var sel = userOf(S.acc.u);
    if (!lead || !sel || sel.division !== S.me.division) S.acc.u = me;
  }
  if (!lead) S.acc.scope = 'one';
  if (!S.acc.scope) S.acc.scope = 'one';
  if (S.acc.scope === 'office' && S.acc.mode === 'day') S.acc.mode = 'week';
  var a = S.acc, pk = a.mode === 'day' ? a.d : a.mode === 'week' ? a.w : a.mode === 'month' ? a.m : a.mode === 'quarter' ? a.q : a.y;
  var key = a.mode + '|' + a.u + '|' + pk;
  if (a.key !== key){
    var u = userOf(a.u);
    a.key = key; a.dirty = false; a.dailyDays = 0;
    if (a.mode === 'day'){ var dr0 = accDay(a.u, a.d); a.saved = !!(dr0 && dr0.lines.length && dr0.at); a.at = dr0 ? dr0.at : ''; a.lines = dr0 && dr0.lines.length ? dr0.lines : a.u === me ? accDayItems(a.u, a.d) : []; }
    else if (a.mode === 'week'){ var r = accWeek(a.u, a.w), wd = accWeekDaily(a.u, a.w); a.saved = !!(r && r.lines.length && r.at); a.at = r ? r.at : ''; a.dailyDays = wd.days;
      a.lines = r && r.lines.length ? r.lines : a.u === me ? accUniq(wd.lines.concat(accWeekItems(a.u, a.w))) : wd.lines; }
    else if (a.mode === 'month'){ var doc = accDoc(a.u, a.m), prev = accDoc(a.u, accPrevM(a.m)), dr = accMonthDraft(a.u, a.m);
      a.saved = !!(doc && doc.lines); a.lines = a.saved ? doc.lines.slice() : dr.compact;
      a.position = (doc && doc.position) || (prev && prev.position) || (u && u.position) || '';
      a.town = (doc && doc.town) || (prev && prev.town) || accTownOf(a.u); }
  }
  return a;
}
function accSugg(a){
  var have = {}; a.lines.forEach(function(l){ have[accKey(l)] = 1; });
  var pick = function(list){ return accUniq(list).filter(function(l){ return !have[accKey(l)]; }); };
  if (a.mode === 'day') return [['route', 'From today’s dispatches and tasks', pick(accDayItems(a.u, a.d))]].filter(function(g){ return g[2].length; });
  if (a.mode === 'week') return [['edit', 'From daily notes this week', pick(accWeekDaily(a.u, a.w).lines)], ['route', 'From travel orders, dispatches and tasks', pick(accWeekItems(a.u, a.w))]].filter(function(g){ return g[2].length; });
  var dr = accMonthDraft(a.u, a.m), lp = accDoc(a.u, accPrevM(a.m));
  return [['chart', 'Collated totals for this month', pick(dr.collated)], ['edit', 'From weekly reports', pick(dr.weekly)], ['route', 'Other travel orders, dispatches and tasks', pick(dr.app)], ['history', 'From last month', pick((lp && lp.lines) || [])]].filter(function(g){ return g[2].length; });
}

/* ---------- the page ---------- */
function accLinesHtml(a){
  var bul = a.mode === 'day' || a.mode === 'week' ? '•' : '–';
  if (a.u !== S.me.username) return a.lines.map(function(l){ return '<li class="ac-li ac-ro"><span class="ac-dash" aria-hidden="true">' + bul + '</span><span class="ac-rt">' + esc(l) + '</span></li>'; }).join('');
  return a.lines.map(function(l, i){
    return '<li class="ac-li" data-i="' + i + '"><span class="ac-dash" aria-hidden="true">' + bul + '</span><textarea class="ac-t" rows="1" enterkeyhint="enter" placeholder="' + (l ? '' : 'Type what you did, then press Enter for the next') + '" data-i="' + i + '" aria-label="Line ' + (i + 1) + '" maxlength="600">' + esc(l) + '</textarea>' +
      '<span class="ac-row-acts no-print">' +
        (a.lines.length > 1 ? '<button type="button" class="icon-btn" data-act="accMv" data-i="' + i + '" data-d="-1"' + (i === 0 ? ' disabled' : '') + ' aria-label="Move line ' + (i + 1) + ' up">' + ic('up') + '</button>' +
        '<button type="button" class="icon-btn" data-act="accMv" data-i="' + i + '" data-d="1"' + (i === a.lines.length - 1 ? ' disabled' : '') + ' aria-label="Move line ' + (i + 1) + ' down">' + ic('down') + '</button>' : '') +
        '<button type="button" class="icon-btn" data-act="accDel" data-i="' + i + '" aria-label="Delete line ' + (i + 1) + '">' + ic('trash') + '</button>' +
      '</span></li>';
  }).join('');
}
function accTime(iso){ try { return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); } catch(e){ return ''; } }
function accPeriodMeta(a){
  var td = today();
  if (a.mode === 'day') return { from: a.d, to: a.d, label: fDate(a.d, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }), title: a.d === td ? 'Today' : fDate(a.d, { weekday: 'long', month: 'long', day: 'numeric' }), atEnd: a.d >= td, noun: 'day' };
  if (a.mode === 'week'){ var curW = accWeekStart(td); return { from: a.w, to: accWeekEnd(a.w), label: accWeekLabel(a.w), title: a.w === curW ? 'This week' : accWeekLabel(a.w), atEnd: a.w >= curW, noun: 'week' }; }
  if (a.mode === 'month'){ var curM = td.slice(0, 7); return { from: a.m + '-01', to: a.m + '-' + String(accLastDay(a.m)).padStart(2, '0'), label: accMonthName(a.m), title: accMonthName(a.m), atEnd: a.m >= curM, noun: 'month' }; }
  if (a.mode === 'quarter'){ var curQ = accCurQuarter(td), qr = accQuarterRange(a.q), ql = accQuarterLabel(a.q); return { from: qr[0], to: qr[1], label: ql, title: ql, atEnd: a.q >= curQ, noun: 'quarter' }; }
  var curY = td.slice(0, 4), yr = accYearRange(a.y);
  return { from: yr[0], to: yr[1], label: a.y, title: 'Year ' + a.y, atEnd: a.y >= curY, noun: 'year' };
}
function accMuniReqStats(from, to, un){
  var munis = {}, reqs = {}, u = un ? userOf(un) : null, td = today(), stop = to < td ? to : td;
  if (from > stop) return { munis: munis, reqs: reqs, coveredN: 0 };
  (S.travelOrders || []).forEach(function(t){
    if (t.status === 'Cancelled' || isOffsetTO(t) || t.dateFrom > stop || (t.dateTo || t.dateFrom) < from) return;
    if (u){
      var nm = accToUser(t, un, u); if (!nm) return;
      var a = t.dateFrom < from ? from : t.dateFrom, b = (t.dateTo || t.dateFrom) > stop ? stop : (t.dateTo || t.dateFrom), ok = false;
      for (var d = a; d <= b; d = addDays(d, 1)){ if (!dayOffOn(un, d, true) && !accNoShow(t, un, nm, d)){ ok = true; break; } }
      if (!ok) return;
    }
    var m = typeof muniOf === 'function' ? muniOf(t) : (t.municipality || '');
    if (m) munis[m] = (munis[m] || 0) + 1;
    if (t.reqType) reqs[t.reqType] = (reqs[t.reqType] || 0) + 1;
  });
  (typeof tasksAll === 'function' ? tasksAll() : []).forEach(function(tk){
    if (!tk.reqType) return;
    var hit = taskStepsOf(tk).some(function(s){ var sd = taskDay(s.doneAt); return sd >= from && sd <= stop && (!un || s.doneBy === un); });
    if (hit) reqs[tk.reqType] = (reqs[tk.reqType] || 0) + 1;
  });
  var coveredN = (typeof CN_MUNIS !== 'undefined' ? CN_MUNIS.slice(0, 12) : []).filter(function(m){ return munis[m] > 0; }).length;
  return { munis: munis, reqs: reqs, coveredN: coveredN };
}
function accMuniReqHtml(geo){
  var mKeys = Object.keys(geo.munis).sort(function(a, b){ return geo.munis[b] - geo.munis[a]; });
  var rKeys = Object.keys(geo.reqs).sort(function(a, b){ return geo.reqs[b] - geo.reqs[a]; });
  if (!mKeys.length && !rKeys.length) return '';
  return '<div class="ac-geo">' +
    (mKeys.length ? '<div><div class="label ac-lab">Municipalities covered · ' + geo.coveredN + ' of 12 in Camarines Norte</div><div class="ac-geo-grid">' + mKeys.map(function(m){ return '<span class="ac-muni-chip"><b>' + esc(m) + '</b><span class="num">' + geo.munis[m] + '</span></span>'; }).join('') + '</div></div>' : '') +
    (rKeys.length ? '<div><div class="label ac-lab">By requester</div><div class="ac-geo-grid">' + rKeys.map(function(r){ return '<span class="ac-muni-chip"><b>' + esc(r) + '</b><span class="num">' + geo.reqs[r] + '</span></span>'; }).join('') + '</div></div>' : '') +
    '</div>';
}
function viewAccomp(){
  var a = accState(), adm = isAdmin(), lead = typeof canLead === 'function' && canLead(), off = lead && a.scope === 'office', u = userOf(a.u) || S.me, mine = a.u === S.me.username, day = a.mode === 'day', wk = a.mode === 'week', mon = a.mode === 'month', roll = a.mode === 'quarter' || a.mode === 'year', td = today(), curW = accWeekStart(td);
  var pm = accPeriodMeta(a);
  var people = adm ? S.users.filter(function(x){ return x.active; }).sort(function(x, y){ return x.name < y.name ? -1 : 1; })
    : lead ? S.users.filter(function(x){ return x.active && x.division === S.me.division; }).sort(function(x, y){ return x.name < y.name ? -1 : 1; }) : [];
  var state0 = '';
  var ctrl = '<div class="ac-ctrl no-print"><div class="ac-tabs" role="group" aria-label="Report period">' +
      (!off ? '<button type="button" data-act="accMode" data-v="day" aria-pressed="' + day + '">Daily</button>' : '') +
      '<button type="button" data-act="accMode" data-v="week" aria-pressed="' + wk + '">Weekly</button>' +
      '<button type="button" data-act="accMode" data-v="month" aria-pressed="' + mon + '">Monthly</button>' +
      '<button type="button" data-act="accMode" data-v="quarter" aria-pressed="' + (a.mode === 'quarter') + '">Quarterly</button>' +
      '<button type="button" data-act="accMode" data-v="year" aria-pressed="' + (a.mode === 'year') + '">Yearly</button></div>' +
    (lead ? '<div class="ac-tabs" role="group" aria-label="Report scope">' +
      '<button type="button" data-act="accScope" data-v="one" aria-pressed="' + !off + '">Individual</button><button type="button" data-act="accScope" data-v="office" aria-pressed="' + off + '">Office summary</button></div>' : '') +
    '<div class="ac-mon" role="group" aria-label="' + esc(pm.noun) + '"><button type="button" class="icon-btn" data-act="accM" data-d="-1" aria-label="Previous ' + esc(pm.noun) + '">' + ic('left') + '</button>' +
      '<b>' + esc(pm.label) + '</b><button type="button" class="icon-btn ac-nx" data-act="accM" data-d="1" aria-label="Next ' + esc(pm.noun) + '"' + (pm.atEnd ? ' disabled' : '') + '>' + ic('left') + '</button>' +
      (day && a.d !== td ? '<button type="button" class="btn btn-sm btn-ghost" data-act="accToday">Today</button>' : '') +
      (wk && a.w !== curW ? '<button type="button" class="btn btn-sm btn-ghost" data-act="accToday">This week</button>' : '') + '</div>' +
    (lead && !off ? '<label class="ac-who"><span class="label">Whose report</span><select class="input" data-act="accWho" aria-label="Whose report">' + people.map(function(x){ return '<option value="' + esc(x.username) + '"' + (x.username === a.u ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></label>' : '') + '</div>';
  if (off){
    return { eyebrow: 'Accomplishment report', title: pm.title,
      sub: wk ? 'Office-wide weekly summary.' : mon ? 'Office-wide monthly summary.' : a.mode === 'quarter' ? 'Office-wide quarterly summary.' : 'Office-wide yearly summary.',
      actions: '<button class="btn btn-glass no-print" data-act="accExportCsv">' + ic('download') + 'Export CSV</button><button class="btn btn-primary no-print" data-act="print">' + ic('print') + 'Print</button>',
      body: ctrl + '<div class="grid">' + accOfficeSummary(a) + '</div>' };
  }
  if (roll){
    var colR = accCollateRange(a.u, pm.from, pm.to, true), ctR = colR.counts, msR = a.mode === 'quarter' ? accQuarterMonths(a.q) : accYearMonths(a.y);
    var tallyR = '<div class="ac-tally" aria-label="Totals"><span><b>' + ctR.video + '</b> video doc' + (ctR.video === 1 ? '' : 's') + '</span><span><b>' + ctR.photo + '</b> photo doc' + (ctR.photo === 1 ? '' : 's') + '</span><span><b>' + ctR.articles + '</b> written ' + (ctR.articles === 1 ? 'article' : 'articles') + '</span>' +
      (ctR.proof ? '<span><b>' + ctR.proof + '</b> proofread' + (ctR.proof === 1 ? '' : 's') + '</span>' : '') +
      (ctR.design ? '<span><b>' + ctR.design + '</b> design' + (ctR.design === 1 ? '' : 's') + '</span>' : '') +
      (ctR.posted ? '<span><b>' + ctR.posted + '</b> posted</span>' : '') + '</div>';
    var mRows = msR.map(function(mm){
      var mc = accMonthCollate(a.u, mm).counts;
      return '<tr><td><b>' + esc(MONTHS[+mm.slice(5, 7) - 1]) + '</b></td><td class="r num">' + mc.video + '</td><td class="r num">' + mc.photo + '</td><td class="r num">' + mc.articles + '</td><td class="r num">' + mc.proof + '</td><td class="r num">' + mc.design + '</td><td class="r num">' + mc.posted + '</td><td class="r num">' + (mc.live + mc.emcee + mc.covered) + '</td></tr>';
    }).join('');
    var geoR = accMuniReqStats(pm.from, pm.to, a.u);
    var rollBody = '<section class="panel span-12 ac-rep"><div class="panel-h"><h2>' + esc(u.name) + ' · ' + esc(pm.label) + '</h2></div>' +
      tallyR + accMuniReqHtml(geoR) +
      '<div class="label ac-lab">Month-by-month breakdown</div><div class="table-wrap"><table class="cards ac-roll-tbl"><thead><tr><th>Month</th><th class="r">Video</th><th class="r">Photo</th><th class="r">Articles</th><th class="r">Proofreads</th><th class="r">Designs</th><th class="r">Posted</th><th class="r">Other</th></tr></thead><tbody>' + mRows + '</tbody></table></div>' +
      (colR.summary.length || colR.other.length ? '<div class="label ac-lab">Summary</div><ul class="rp-l">' + colR.summary.concat(colR.other).map(function(l){ return '<li>' + ic('tick') + '<span><b>' + esc(l) + '</b></span></li>'; }).join('') + '</ul>' : '<p class="hint">Nothing recorded in this ' + esc(pm.noun) + ' yet.</p>') +
      '<div class="row-btns ac-acts no-print"><button type="button" class="btn btn-ghost" data-act="accExportCsv">' + ic('download') + 'Export CSV</button><button type="button" class="btn btn-primary" data-act="accRollPrint">' + ic('print') + 'Print</button></div></section>';
    return { eyebrow: 'Accomplishment report', title: pm.title,
      sub: a.mode === 'quarter' ? 'Quarterly rollup from coverages, tasks, and weekly reports.' : 'Year-end rollup from coverages, tasks, and weekly reports.',
      actions: '<button class="btn btn-glass no-print" data-act="accExportCsv">' + ic('download') + 'Export CSV</button><button class="btn btn-primary no-print" data-act="accRollPrint">' + ic('print') + 'Print</button>',
      body: ctrl + '<div class="grid">' + rollBody + '</div>' };
  }
  if (!mine && !wk && !day && !a.saved) state0 = '<span class="pill off">Not saved yet</span>';
  var state = state0 ? state0 : a.dirty ? '<span class="pill Pending">Not ' + (wk ? 'submitted' : 'saved') + '</span>' : day ? (a.saved ? '<span class="pill Confirmed">Saved ' + esc(fDate(taskDay(a.at), { month: 'short', day: 'numeric' })) + '</span>' : '<span class="pill off">Optional</span>') : wk ? (a.saved ? '<span class="pill Confirmed">Submitted ' + esc(fDate(taskDay(a.at), { month: 'short', day: 'numeric' })) + '</span>' : '<span class="pill off">Not submitted</span>') : a.saved ? '<span class="pill Confirmed">Saved</span>' : '<span class="pill off">Draft</span>';
  if (mine && !a.lines.length) a.lines.push('');
  var lines = a.lines.length ? '<div class="ac-box' + (mine ? '' : ' is-ro') + '"><ol class="ac-list">' + accLinesHtml(a) + '</ol>' + (mine ? '<button type="button" class="ac-addrow" data-act="accAdd">' + ic('plus') + (day || wk ? 'Add a task' : 'Add a line') + '</button>' : '') + '</div>' : '<p class="hint">' + (mine ? 'No lines yet. Write what you did' + (day ? ' today' : wk ? ' this week' : '') + '.' : 'Nothing ' + (wk ? 'submitted' : day ? 'noted' : 'in the records') + ' for this ' + (day ? 'day' : wk ? 'week' : 'month') + ' yet.') + '</p>';
  var roNote = mine ? '' : '<div class="info-note">' + ic('eye') + '<span>View only. ' + esc(shortName(u)) + ' writes and ' + (wk ? 'submits' : 'saves') + ' this report from their own account.</span></div>';
  var report, side;
  if (day){
    report = '<section class="panel span-8 ac-rep"><div class="panel-h"><h2>' + (mine ? 'Daily note' : esc(u.name)) + '</h2>' + state + '</div>' +
      roNote +
      '<div class="info-note" style="margin-bottom:10px">' + ic('edit') + '<span>Optional daily noting. Notes saved here automatically carry into your <b>Weekly</b> report for evaluation.</span></div>' +
      '<div class="label ac-lab">What ' + (mine ? 'you' : 'they') + ' did on ' + esc(fDate(a.d, { month: 'short', day: 'numeric' })) + '</div>' + lines +
      '<div class="row-btns ac-acts">' + (mine ? '' +
      '<button type="button" class="btn btn-primary" data-act="accSave"' + (a.dirty || !a.saved ? '' : ' disabled') + '>' + ic('check') + '<span class="ac-sv">' + (a.saved && !a.dirty ? 'Saved' : 'Save daily note') + '</span></button>' : '') +
      (a.lines.length ? '<button type="button" class="btn btn-ghost" data-act="accCopy">' + ic('copy') + 'Copy</button>' : '') +
      '<button type="button" class="btn btn-ghost" data-act="accMode" data-v="week">Open weekly report</button></div></section>';
    side = mine ? accSideSugg(a, adm) : '';
  } else if (wk){
    report = '<section class="panel span-8 ac-rep"><div class="panel-h"><h2>' + (mine ? 'Your weekly report' : esc(u.name)) + '</h2>' + state + '</div>' +
      roNote +
      (a.dailyDays ? '<p class="ac-src">' + ic('edit') + '<span><b>' + a.dailyDays + '</b> daily ' + (a.dailyDays === 1 ? 'note' : 'notes') + ' logged this week (included in your weekly draft / Suggestions).</span></p>' : '') +
      '<div class="label ac-lab">Tasks and accomplishments for the week</div>' + lines +
      '<div class="row-btns ac-acts">' + (mine ? '' +
      '<button type="button" class="btn btn-primary" data-act="accSave"' + (a.dirty || !a.saved ? '' : ' disabled') + '>' + ic('check') + '<span class="ac-sv">' + (!a.saved ? 'Submit' : a.dirty ? 'Submit changes' : 'Submitted') + '</span></button>' : '') +
      (a.lines.length ? '<button type="button" class="btn btn-ghost" data-act="accCopy">' + ic('copy') + 'Copy</button><button type="button" class="btn btn-ghost" data-act="accPrint">' + ic('print') + 'Print</button>' : '') + '</div></section>';
    side = (mine ? accSideSugg(a, adm) : '') + (lead ? accWhoSent(a.w, !adm ? S.me.division : '') : '');
  } else {
    var dr = accMonthDraft(a.u, a.m), ct = dr.counts;
    var tally = '<div class="ac-tally" aria-label="Monthly totals"><span><b>' + ct.video + '</b> video doc' + (ct.video === 1 ? '' : 's') + '</span><span><b>' + ct.photo + '</b> photo doc' + (ct.photo === 1 ? '' : 's') + '</span><span><b>' + ct.articles + '</b> written ' + (ct.articles === 1 ? 'article' : 'articles') + '</span>' +
      (ct.proof ? '<span><b>' + ct.proof + '</b> proofread' + (ct.proof === 1 ? '' : 's') + '</span>' : '') +
      (ct.design ? '<span><b>' + ct.design + '</b> design' + (ct.design === 1 ? '' : 's') + '</span>' : '') +
      (ct.posted ? '<span><b>' + ct.posted + '</b> posted</span>' : '') + '</div>';
    report = '<section class="panel span-8 ac-rep"><div class="panel-h"><h2>' + (mine ? 'Your monthly report' : esc(u.name)) + '</h2>' + state + '</div>' +
      '<p class="ac-src">' + ic('list') + '<span><b>' + dr.submitted + ' of ' + dr.totalWeeks + '</b> weeks have a weekly report.</span></p>' + tally +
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
  var acts = adm && !wk && !day && !roll ? '<button class="btn btn-glass" data-act="accAll">' + ic('print') + 'Print everyone’s</button><button class="btn btn-glass" data-act="accNotedEdit">' + ic('edit') + 'Noted by</button>' : '';
  return { eyebrow: 'Accomplishment report', title: pm.title,
    sub: day ? 'Optional daily noting — carries into your weekly report.' : wk ? 'Due Fridays by 4:30 PM. Visible for weekly evaluation.' : 'Collated for the monthly report and payroll.',
    actions: acts, body: ctrl + '<div class="grid">' + report + '<div class="span-4 ac-side">' + side + '</div></div>' };
}
function accSideSugg(a, quiet){
  var sg = accSugg(a);
  if (!sg.length) return '';
  return '<section class="panel ac-sug"><div class="panel-h"><h2>Suggestions</h2>' + (sg.length ? '<button type="button" class="btn btn-sm btn-ghost" data-act="accAddAll">Add all</button>' : '') + '</div>' +
    (sg.length ? sg.map(function(g){ return '<div class="ac-g"><div class="label">' + ic(g[0]) + esc(g[1]) + '</div><ul class="ac-sl">' + g[2].map(function(l){ return '<li><span>' + esc(l) + '</span><button type="button" class="btn btn-sm btn-ghost" data-act="accSug" data-t="' + esc(l) + '" aria-label="Add: ' + esc(l) + '">' + ic('plus') + 'Add</button></li>'; }).join('') + '</ul></div>'; }).join('')
      : '') + '</section>';
}
/* admins & leaders: who has sent the week's report, grouped by division */
function accWhoSent(ws, divId){
  var ppl = S.users.filter(function(x){ return x.active && (!divId || x.division === divId); }).sort(function(x, y){ return x.name < y.name ? -1 : 1; }), sent = 0;
  var groups = [], byDivId = {};
  (S.divisions || []).forEach(function(d){ var g = { name: d.name || d.short, list: [] }; byDivId[d.id] = g; groups.push(g); });
  var otherG = { name: 'Other', list: [] };
  ppl.forEach(function(x){
    var r = accWeek(x.username, ws); if (r && r.at) sent++;
    (byDivId[x.division] || otherG).list.push({ u: x, r: r });
  });
  if (otherG.list.length) groups.push(otherG);
  var rows = groups.filter(function(g){ return g.list.length; }).map(function(g){
    var gSent = g.list.filter(function(it){ return it.r && it.r.at; }).length;
    return '<li class="ac-wdiv"><span>' + esc(g.name) + '</span><b>' + gSent + '/' + g.list.length + '</b></li>' +
      g.list.map(function(it){
        var st = it.r && it.r.at ? '<span class="pill Confirmed">' + esc(fDate(taskDay(it.r.at), { month: 'short', day: 'numeric' })) + '</span>' : '<span class="pill Pending">Not yet</span>';
        return '<li><button type="button" class="ac-ws" data-act="accOpenU" data-u="' + esc(it.u.username) + '">' + avatarHtml(it.u, 28) + '<span>' + esc(it.u.name) + '</span>' + st + '</button></li>';
      }).join('');
  }).join('');
  var remind = sent < ppl.length && typeof pushReady === 'function' && pushReady() ? '<button type="button" class="btn btn-sm btn-ghost" data-act="accRemind" data-w="' + esc(ws) + '" data-div="' + esc(divId || '') + '">' + ic('bell') + 'Remind</button>' : '';
  return '<section class="panel ac-sent"><div class="panel-h"><h2>Submitted · ' + sent + ' of ' + ppl.length + '</h2>' + remind + '</div><ul class="ac-wl">' + rows + '</ul></section>';
}
function accOfficeSummary(a){
  var wk = a.mode === 'week', td = today(), pm = accPeriodMeta(a);
  var from = pm.from, to = pm.to, label = pm.label;
  var allT = typeof tasksAll === 'function' ? tasksAll() : [];
  var open = allT.filter(function(t){ return t.status !== 'Done'; }), late = open.filter(function(t){ return t.due && t.due < td; }).length;
  var tot = { video: 0, photo: 0, articles: 0, proof: 0, design: 0, posted: 0, live: 0, emcee: 0, covered: 0 };
  var wks = wk ? [a.w] : accWeeksInRange(from, to);
  var akFrom = wks.length && wks[0] < from ? wks[0] : from, akTo = wks.length && accWeekEnd(wks[wks.length - 1]) > to ? accWeekEnd(wks[wks.length - 1]) : to;
  var people = S.users.filter(function(u){ return u.active; }).sort(byDiv).map(function(u){
    var col = accCollateRange(u.username, from, to, true), autoKeys = accAutoKeys(u.username, akFrom, akTo);
    col.other.forEach(function(l){ autoKeys[accKey(l)] = 1; });
    var man = [];
    wks.forEach(function(ws){ var r = accWeek(u.username, ws), wd = !r ? accWeekDaily(u.username, ws) : null;
      var src = r && r.lines ? r.lines : (wd && wd.lines ? wd.lines : []);
      src.forEach(function(l){ if (!autoKeys[accKey(l)]) man.push(l); }); });
    var lines = accUniq(col.summary.concat(col.other).concat(man));
    Object.keys(tot).forEach(function(k){ tot[k] += col.counts[k] || 0; });
    return { u: u, counts: col.counts, lines: lines };
  });
  var active = people.filter(function(p){ return p.lines.length; }), quiet = people.length - active.length;
  var tile = function(n, l){ return '<div class="mm-t"><b>' + n + '</b><span>' + l + '</span></div>'; };
  var covTot = tot.live + tot.emcee + tot.covered;
  var tiles = [
    tile(tot.video, 'Video docs'),
    tile(tot.photo, 'Photo docs'),
    tile(tot.articles, 'Written articles'),
    tile(tot.proof, 'Proofreads'),
    tile(tot.design, 'Designs'),
    tile(tot.posted, 'Posted')
  ];
  if (covTot) tiles.push(tile(covTot, 'Other coverages'));
  var rows = active.map(function(p){
    var dv = divOf(p.u.division), c = p.counts;
    var sub = [
      c.video ? c.video + ' video' : '',
      c.photo ? c.photo + ' photo' : '',
      c.articles ? c.articles + ' article' + (c.articles === 1 ? '' : 's') : '',
      c.proof ? c.proof + ' proofread' + (c.proof === 1 ? '' : 's') : '',
      c.design ? c.design + ' design' + (c.design === 1 ? '' : 's') : '',
      c.posted ? c.posted + ' posted' : ''
    ].filter(Boolean).join(' · ');
    return '<div class="rp-p"><div class="rp-who">' + avatarHtml(p.u, 40) + '<div><b>' + esc(p.u.name) + '</b><div class="hint">' + esc([dv ? dv.short : '', sub].filter(Boolean).join(' · ')) + '</div></div></div>' +
      '<ul class="rp-l">' + p.lines.map(function(l){ return '<li>' + ic('tick') + '<span><b>' + esc(l) + '</b></span></li>'; }).join('') + '</ul></div>';
  }).join('');
  var head = '<div class="print-head"><img src="' + LOGO + '" alt=""><div><b>Provincial Information Office · Camarines Norte</b><div>' + (wk ? 'Weekly accomplishment summary · ' : a.mode === 'month' ? 'Monthly accomplishment report · ' : a.mode === 'quarter' ? 'Quarterly accomplishment report · ' : 'Yearly accomplishment report · ') + esc(label) + '</div></div></div>';
  var geoOff = accMuniReqStats(from, to, '');
  return panel((wk ? 'Weekly summary' : a.mode === 'month' ? 'Monthly summary' : a.mode === 'quarter' ? 'Quarterly summary' : 'Yearly summary') + ' · ' + esc(label), 'chart',
    '<div class="panel-b">' + head +
      '<div class="mm-tiles rp-tiles">' + tiles.join('') + '</div>' + accMuniReqHtml(geoOff) +
      '<p class="hint rp-kinds">' + open.length + ' task' + (open.length === 1 ? '' : 's') + ' still open' + (late ? ', ' + late + ' overdue' : '') + '</p>' +
      (rows ? '<div class="rp-list">' + rows + '</div>' : empty('chart', 'Nothing recorded yet', wk ? 'Finished tasking, proofreading and coverages for this week show here.' : 'Finished tasking, proofreading and coverages for this month show here.')) +
      (quiet && rows ? '<p class="hint" style="margin-top:12px">' + quiet + ' other ' + (quiet === 1 ? 'person has' : 'people have') + ' no tallied accomplishments ' + (wk ? 'this week' : 'this month') + '.</p>' : '') +
    '</div>', '', 'span-12 rp-panel');
}
(function(){
  var NI = navItems;
  navItems = function(){
    var n = NI(), canSee = isAdmin() || (typeof canLead === 'function' && canLead());
    var it = ['accomp', 'flag', canSee ? 'Accomplishments' : 'My accomplishments', canSee ? 'Field work' : 'More'];
    var at = -1; n.forEach(function(x, i){ if (x[0] === 'tev') at = i; });
    if (at >= 0 && canSee) n.splice(at + 1, 0, it); else n.push(it);
    return n;
  };
})();
/* tapping the Friday 4:30 reminder opens this week's report */
(function(){
  if (!/[?&]go=(?:weekly|daily)\b/.test(location.search)) return;
  S._goWeekly = true;
  try { history.replaceState(history.state, '', location.pathname + '#accomp'); } catch(e){}
})();

/* ---------- editing ---------- */
function accTouch(){ var a = S.acc; if (!a) return; a.dirty = true; var b = document.querySelector('[data-act="accSave"]'); if (b){ b.disabled = false; var sv = b.querySelector('.ac-sv'); if (sv) sv.textContent = a.mode === 'day' ? 'Save daily note' : a.mode === 'week' ? (a.saved ? 'Submit changes' : 'Submit') : 'Save'; }
  var p = document.querySelector('.ac-rep .panel-h .pill'); if (p){ p.className = 'pill Pending'; p.textContent = a.mode === 'week' ? 'Not submitted' : 'Not saved'; } }
function accGrow(t){ t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
function accSizeAll(){ document.querySelectorAll('.ac-t').forEach(accGrow); }
function accSave(){
  var a = S.acc; if (!a || a.u !== S.me.username) return Promise.resolve();
  a.lines = a.lines.map(function(l){ return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  var p, msg;
  if (a.mode === 'day'){ if (!a.lines.length){ toast('Add at least one note first.'); render(); return Promise.resolve(); } p = { date: a.d, lines: JSON.stringify(a.lines), submit: '1' }; msg = 'Daily note saved'; }
  else if (a.mode === 'week'){ if (!a.lines.length){ toast('Add at least one task first.'); render(); return Promise.resolve(); } p = { week: a.w, lines: JSON.stringify(a.lines), submit: '1' }; msg = 'Weekly report submitted'; }
  else { p = { month: a.m, lines: JSON.stringify(a.lines), position: a.position, town: a.town }; msg = 'Report saved'; }
  return act(a.mode === 'day' ? 'saveDaily' : a.mode === 'week' ? 'saveWeekly' : 'saveAccomp', p, msg).then(function(){ a.key = ''; render(); });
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
  var wk = a.mode === 'week', dy = a.mode === 'day';
  modal(wk ? 'Submit your changes?' : 'Save your changes?', '<p style="margin:0">The ' + (dy ? 'daily note for ' + esc(fDate(a.d, { month: 'short', day: 'numeric' })) : wk ? 'weekly report for ' + esc(accWeekLabel(a.w)) : 'report for ' + esc(accMonthName(a.m))) + ' has changes that are not ' + (wk ? 'submitted' : 'saved') + ' yet.</p>',
    '<button type="button" class="btn btn-ghost" data-act="accDrop">Don’t ' + (wk ? 'submit' : 'save') + '</button><button type="button" class="btn btn-primary" data-act="accKeep">' + ic('check') + (wk ? 'Submit' : 'Save') + '</button>');
  M.accGo = go; M.accStay = stay;
}
window.addEventListener('beforeunload', function(ev){ if (S.acc && S.acc.dirty && S.view === 'accomp'){ ev.preventDefault(); ev.returnValue = ''; } });
/* the weekly report as text, in the office format, for the group chat */
function accWeeklyText(a){ var u = userOf(a.u) || S.me; return u.name + '\n' + (a.mode === 'day' ? fDate(a.d, { month: 'short', day: 'numeric', year: 'numeric' }) + '\nDaily Accomplishment Note' : accWeekLabel(a.w) + '\nTasks and Accomplishments for the Week') + '\n\n' + a.lines.filter(function(l){ return l.trim(); }).map(function(l){ return '* ' + l.trim(); }).join('\n'); }
function accExportCsv(a){
  var pm = accPeriodMeta(a), off = typeof canLead === 'function' && canLead() && a.scope === 'office';
  if (off){
    var rows = [['Name', 'Division', 'Video docs', 'Photo docs', 'Written articles', 'Proofreads', 'Designs', 'Posted', 'Other coverages']];
    S.users.filter(function(u){ return u.active; }).sort(byDiv).forEach(function(u){
      var c = accCollateRange(u.username, pm.from, pm.to, true).counts, dv = divOf(u.division);
      rows.push([u.name, dv ? (dv.short || dv.name) : '', c.video, c.photo, c.articles, c.proof, c.design, c.posted, c.live + c.emcee + c.covered]);
    });
    download('office-accomplishments-' + pm.from + '.csv', csv(rows), 'text/csv');
    toast('CSV downloaded'); return;
  }
  var ms = a.mode === 'quarter' ? accQuarterMonths(a.q) : a.mode === 'year' ? accYearMonths(a.y) : [a.m];
  var rows2 = [['Month', 'Video docs', 'Photo docs', 'Written articles', 'Proofreads', 'Designs', 'Posted', 'Other coverages']];
  ms.forEach(function(mm){
    var c = accMonthCollate(a.u, mm).counts;
    rows2.push([MONTHS[+mm.slice(5, 7) - 1] + ' ' + mm.slice(0, 4), c.video, c.photo, c.articles, c.proof, c.design, c.posted, c.live + c.emcee + c.covered]);
  });
  download('accomplishments-' + a.u + '-' + pm.from + '.csv', csv(rows2), 'text/csv');
  toast('CSV downloaded');
}
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act]'); if (!t) return;
  var k = t.dataset.act, a = S.acc;
  if (k === 'accMode'){ if (a.mode === t.dataset.v) return; accLeave(function(){ a.mode = t.dataset.v; a.key = ''; render(); }); }
  else if (k === 'accScope'){ if (!a || a.scope === t.dataset.v) return; accLeave(function(){ a.scope = t.dataset.v; if (a.scope === 'office' && a.mode === 'day'){ a.mode = 'week'; a.key = ''; } render(); }); }
  else if (k === 'goAccSummary'){ S.acc = S.acc || { mode: 'week', scope: 'office', u: S.me.username, d: today(), w: accWeekStart(today()), m: today().slice(0, 7), q: accCurQuarter(today()), y: today().slice(0, 4) }; if (S.acc.mode === 'day') S.acc.mode = 'week'; S.acc.scope = 'office'; S.view = 'accomp'; render(); window.scrollTo(0, 0); }
  else if (k === 'accM'){ var dir = +t.dataset.d, td = today();
    if (a.mode === 'day'){ var nd = addDays(a.d, dir); if (nd > td) return; accLeave(function(){ a.d = nd; a.key = ''; render(); }); }
    else if (a.mode === 'week'){ var nw = addDays(a.w, dir * 7); if (nw > accWeekStart(td)) return; accLeave(function(){ a.w = nw; a.key = ''; render(); }); }
    else if (a.mode === 'month'){ var m = dir > 0 ? accNextM(a.m) : accPrevM(a.m); if (m > td.slice(0, 7)) return; accLeave(function(){ a.m = m; a.key = ''; render(); }); }
    else if (a.mode === 'quarter'){ var nq = accQuarterShift(a.q, dir); if (nq > accCurQuarter(td)) return; accLeave(function(){ a.q = nq; a.key = ''; render(); }); }
    else { var ny = String(+a.y + dir); if (ny > td.slice(0, 4)) return; accLeave(function(){ a.y = ny; a.key = ''; render(); }); } }
  else if (k === 'accRemind'){
    if (typeof pushReady !== 'function' || !pushReady()) return toast('Phone alerts are not enabled.');
    var ws = t.dataset.w, dId = t.dataset.div || '', me = S.me.username;
    var items = S.users.filter(function(u){ return u.active && u.username !== me && (!dId || u.division === dId) && !(accWeek(u.username, ws) && accWeek(u.username, ws).at); })
      .map(function(u){ return { to: u.username, id: 'weekly-nudge:' + ws + ':' + today(), title: 'Weekly accomplishment report', body: 'Please submit your accomplishment report for ' + accWeekLabel(ws) + '.', url: './?go=weekly#accomp' }; });
    if (!items.length) return toast('Everyone already submitted for this week.');
    var chunks = []; for (var ci = 0; ci < items.length; ci += 60) chunks.push(items.slice(ci, ci + 60));
    busy(t, chunks.reduce(function(ch, c){ return ch.then(function(tot){ return pushPost('/notify', { items: c }).then(function(j){ return tot + (j.sent || 0); }); }); }, Promise.resolve(0))
      .then(function(sent){ toast(sent ? 'Reminder sent (' + sent + ' delivered).' : 'No phones subscribed yet for those staff.'); })
      .catch(function(e){ toast(e.message || 'Could not send reminder.'); }));
  }
  else if (k === 'accRollPrint'){
    var pmR = accPeriodMeta(a), colP = accCollateRange(a.u, pmR.from, pmR.to, true), rWks = accWeeksInRange(pmR.from, pmR.to);
    var akFromP = rWks.length && rWks[0] < pmR.from ? rWks[0] : pmR.from, akToP = rWks.length && accWeekEnd(rWks[rWks.length - 1]) > pmR.to ? accWeekEnd(rWks[rWks.length - 1]) : pmR.to;
    var akP = accAutoKeys(a.u, akFromP, akToP), manP = [];
    colP.other.forEach(function(l){ akP[accKey(l)] = 1; });
    rWks.forEach(function(ws){ var r = accWeek(a.u, ws), wd = !r ? accWeekDaily(a.u, ws) : null;
      var src = r && r.lines ? r.lines : (wd && wd.lines ? wd.lines : []);
      src.forEach(function(l){ if (!akP[accKey(l)]) manP.push(l); }); });
    var linesP = accUniq(colP.summary.concat(colP.other).concat(manP));
    if (!linesP.length) return toast('Nothing recorded to print for this period.');
    var uP = userOf(a.u);
    accPrint([{ u: uP, periodLabel: a.mode === 'quarter' ? accQuarterLabel(a.q).toUpperCase() : 'JANUARY 1-DECEMBER 31, ' + a.y, lines: linesP, date: today(), position: (uP && uP.position) || '', town: accTownOf(a.u) }]);
  }
  else if (k === 'accExportCsv') accExportCsv(a);
  else if (k === 'accToday') accLeave(function(){ if (a.mode === 'day') a.d = today(); else a.w = accWeekStart(today()); a.key = ''; render(); });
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
  else if (k === 'accCopy'){ var tx = accWeeklyText(a); (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(function(){ toast('Copied. Paste it in the group chat.'); }, function(){ toast('Copying is blocked in this browser.'); }); }
  else if (k === 'accKeep'){ var go = M.accGo; closeModal(); accSave().then(function(){ if (go) go(); }); }
  else if (k === 'accDrop'){ var go2 = M.accGo; closeModal(); if (a) a.dirty = false; if (go2) go2(); }
  else if (k === 'accPrint') accPrintModal();
  else if (k === 'accAll') accAllModal();
  else if (k === 'accNotedEdit') accNotedModal();
  else if (k === 'accGo') accPrintGo();
  else if (k === 'accOpen'){ closeModal(); if (!S.acc || !S.acc.dirty){ S.acc = S.acc || null; if (S.acc){ S.acc.mode = 'week'; S.acc.scope = 'one'; S.acc.w = accWeekStart(today()); S.acc.u = S.me.username; S.acc.key = ''; } } S.view = 'accomp'; render(); window.scrollTo(0, 0); }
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
  if (S._goWeekly && S.me){ S._goWeekly = false; if (!S.acc || !S.acc.dirty){ S.acc = null; S.view = 'accomp'; } }
  R.apply(this, arguments); if (S.view === 'accomp') accSizeAll(); }; })();
window.addEventListener('resize', function(){ if (S.view === 'accomp') accSizeAll(); });

/* ---------- printing ---------- */
function accFmtDate(d){ return d ? accLongDate(d).toUpperCase() : ''; }
function accPage(r){
  var nm = accName(r.u), nb = accNoted();
  return '<section class="ar"><div class="ar-t">ACCOMPLISHMENT REPORT</div>' +
    '<table class="ar-h"><tr><td>NAME:</td><td>' + esc(nm) + '</td></tr><tr><td>POSITION:</td><td>' + esc(String(r.position || '').toUpperCase()) + '</td></tr><tr><td>DATE:</td><td>' + esc(accFmtDate(r.date)) + '</td></tr></table>' +
    '<div class="ar-p"><u>' + esc(r.periodLabel || (MONTHS[+r.m.slice(5, 7) - 1].toUpperCase() + ' 1-' + accLastDay(r.m) + ', ' + r.m.slice(0, 4))) + '</u><br>DATE COVERED</div>' +
    '<p class="ar-i">The following activities enumerated below were performed by the hereunder <b>' + esc(nm) + '</b>' + (r.town ? ' of ' + esc(r.town) : '') + ', under the Provincial Information Office, to wit:</p>' +
    '<ul class="ar-l">' + r.lines.map(function(l){ return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' +
    '<div class="ar-s"><div class="ar-pb"><b>Prepared by:</b><br><br><br><b>' + esc(nm) + '</b><br><span>Employee</span></div>' +
    '<div class="ar-nb"><b>Noted by:</b><br><br><br><b>' + esc(nb[0]) + '</b><br>' + esc(nb[1]) + '</div></div></section>';
}
/* the weekly report: Name, Date covered, Tasks and Accomplishments for the Week, then the tasks */
function accWeekPage(r){
  return '<section class="ar ard"><table class="ar-h"><tr><td>NAME:</td><td>' + esc(accName(r.u)) + '</td></tr><tr><td>DATE:</td><td>' + esc(accWeekLabel(r.w).toUpperCase()) + '</td></tr></table>' +
    '<div class="ar-t">TASKS AND ACCOMPLISHMENTS FOR THE WEEK</div><ul class="ar-l ar-st">' + r.lines.map(function(l){ return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></section>';
}
function accDocHtml(list){
  var base = location.href.replace(/[#?].*$/, '').replace(/[^\/]*$/, '');
  // the letterhead repeats on every page; the empty table head and foot keep the text clear of it
  return '<!doctype html><html><head><meta charset="utf-8"><base href="' + base + '"><title>Accomplishment report</title><style>' +
    '@page{size:210mm 297mm;margin:0}html,body{margin:0;padding:0}' +
    'body{font-family:"Times New Roman",Times,serif;font-size:12pt;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.hdr{position:fixed;left:0;top:0;width:210mm;height:47.12mm}.wm{position:fixed;left:4.25mm;top:47mm;width:201.5mm;height:201.6mm;opacity:.05}.ftr{position:fixed;left:3.35mm;bottom:1mm;width:203.3mm;height:29.11mm}' +
    'table.pg{width:100%;border-collapse:collapse}td.pc{padding:0 25.4mm}thead td.pc{height:42mm}tfoot td.pc{height:34mm}' +
    '.ar{break-after:page;page-break-after:always}.ar:last-child{break-after:auto;page-break-after:auto}' +
    '.ar-t{text-align:center;font-weight:bold;margin:4mm 0 9mm}.ar-h{border-collapse:collapse;font-weight:bold;margin-bottom:6mm}.ar-h td{padding:0;vertical-align:top;line-height:1.15}.ar-h td:first-child{width:28mm}' +
    '.ar-p{text-align:center;font-weight:bold;line-height:1.15;margin-bottom:6mm}.ar-i{text-indent:12.7mm;text-align:justify;line-height:1.15;margin:0 0 5mm}' +
    '.ar-l{list-style:none;margin:0 0 8mm;padding:0 0 0 6.35mm}.ar-l li{position:relative;padding-left:6.35mm;line-height:1.15;break-inside:avoid}.ar-l li:before{content:"-";position:absolute;left:0}' +
    '.ard .ar-h{margin-top:4mm}.ard .ar-t{margin:2mm 0 6mm}.ar-st li{margin-bottom:1.5mm}.ar-st li:before{content:"*"}' +
    '.ar-s{break-inside:avoid;line-height:1.15}.ar-pb{margin-left:100mm;width:60mm}.ar-pb span{display:block;text-align:center;width:max-content;min-width:40mm}.ar-nb{margin-top:6mm}' +
    '</style></head><body><img class="hdr" src="to-header.png" alt=""><img class="wm" src="to-watermark.jpg" alt=""><img class="ftr" src="to-footer.png" alt="">' +
    '<table class="pg"><thead><tr><td class="pc"></td></tr></thead><tfoot><tr><td class="pc"></td></tr></tfoot><tbody><tr><td class="pc">' + list.map(function(r){ return r.w ? accWeekPage(r) : accPage(r); }).join('') + '</td></tr></tbody></table></body></html>';
}
function accPrint(list){
  var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  var w = f.contentWindow; w.document.open(); w.document.write(accDocHtml(list)); w.document.close();
  var imgs = [].slice.call(w.document.images), go = function(){ try { w.focus(); w.print(); } catch(e){ toast('Printing is blocked in this browser.'); } setTimeout(function(){ f.remove(); }, 60000); };
  Promise.all(imgs.map(function(im){ return im.complete ? 0 : new Promise(function(r){ im.onload = im.onerror = r; }); })).then(function(){ setTimeout(go, 150); });
}
function accPrintModal(){
  var a = S.acc, ls = a.lines.filter(function(l){ return l.trim(); }), wk = a.mode === 'week';
  if (!ls.length) return toast('Add at least one line first.');
  modal(wk ? 'Print the weekly report' : 'Print the report', '<div class="sumbox"><b>' + esc(accName(userOf(a.u))) + '</b><span>' + esc(wk ? accWeekLabel(a.w) : accMonthName(a.m)) + ' · ' + ls.length + ' line' + (ls.length === 1 ? '' : 's') + (wk ? '' : ' · dated today, ' + esc(fDate(today()))) + '</span></div>' +
    '<p class="hint" style="margin:0">A4, on the office letterhead.' + (wk ? '' : ' Noted by ' + esc(accNoted()[0]) + '.') + (a.dirty ? ' Your changes are ' + (wk ? 'submitted' : 'saved') + ' first.' : '') + '</p>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button type="button" class="btn btn-primary" data-act="accGo">' + ic('print') + 'Print</button>');
  M.accPrint = 'one';
}
function accAllModal(){
  var m = S.acc.m, have = [], none = [];
  S.users.filter(function(u){ return u.active; }).sort(function(x, y){ return x.name < y.name ? -1 : 1; }).forEach(function(u){ var d = accDoc(u.username, m); if (d && d.lines && d.lines.length) have.push(u); else none.push(u); });
  modal('Print everyone’s · ' + accMonthName(m), (have.length ? '<div class="field"><span class="label">Saved reports · ' + have.length + '</span><div class="ac-pl">' + have.map(function(u){ return '<label class="check"><input type="checkbox" data-acu="' + esc(u.username) + '" checked><span>' + esc(u.name) + '</span></label>'; }).join('') + '</div></div>' : '<p class="hint">No one has saved a monthly report for ' + esc(accMonthName(m)) + ' yet.</p>') +
    (none.length ? '<p class="hint" style="margin:0">Not saved yet: ' + esc(none.map(function(u){ return shortName(u); }).join(', ')) + '. They save it from their own account. You can open a person’s monthly report to see and print the collated draft.</p>' : ''),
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
    accPrint([a.mode === 'week' ? { u: userOf(a.u), w: a.w, lines: ls } : { u: userOf(a.u), m: a.m, lines: ls, date: today(), position: a.position, town: a.town }]); };
  if (a.u === S.me.username && (a.dirty || !a.saved)) accSave().then(go); else go();
}
function accNotedModal(){
  var n = accNoted();
  modal('Noted by', '<p class="hint" style="margin:0 0 12px">Printed at the bottom of every monthly accomplishment report.</p><div class="field"><label for="anN">Name</label><input class="input" id="anN" name="name" value="' + esc(n[0]) + '" maxlength="80" required></div>' +
    '<div class="field"><label for="anT">Position</label><input class="input" id="anT" name="title" value="' + esc(n[1]) + '" maxlength="80"></div>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Save</button>', 'accNoted');
}
document.addEventListener('submit', function(ev){
  var f = ev.target; if (!f.matches || !f.matches('form[data-form="accNoted"]')) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  var b = f.querySelector('[type=submit]');
  busy(b, act('saveAccNoted', { name: f.elements.name.value, title: f.elements.title.value }, 'Saved').then(closeModal).catch(function(e){ var er = document.getElementById('merr'); if (er) er.textContent = e.message; }));
}, true);

/* ---------- Home: this week's accomplishment report ---------- */
function weeklyCard(){
  var td = today(), ws = accWeekStart(td), me = S.me.username, r = accWeek(me, ws), sent = !!(r && r.at);
  var now = new Date(), wd = now.getDay(), nowM = now.getHours() * 60 + now.getMinutes();
  var due = !sent && ((wd === 5 && nowM >= 16 * 60 + 30) || wd === 6 || wd === 0);
  var items = sent ? [] : accWeekItems(me, ws);
  var n = sent ? r.lines.length : (r && r.lines.length) || items.length;
  return '<section class="panel span-12 dn-card' + (due ? ' is-due' : '') + '" aria-labelledby="dnH"><div class="dn-row"><span class="dn-ic">' + ic(sent ? 'check' : 'edit') + '</span><div class="dn-t"><h2 id="dnH">This week’s accomplishment report</h2><span>' +
    (sent ? 'Submitted ' + esc(fDate(taskDay(r.at), { weekday: 'short', month: 'short', day: 'numeric' })) + ' · ' + n + ' task' + (n === 1 ? '' : 's')
      : due ? 'It’s due. Send what you did this week (' + esc(accWeekLabel(ws)) + ').'
      : (n ? n + ' task' + (n === 1 ? '' : 's') + ' drafted from this week’s work. Due Friday by 4:30 PM.' : 'Write what you did this week. Due Friday by 4:30 PM.')) + '</span></div>' +
    '<button type="button" class="btn btn-sm ' + (sent ? 'btn-ghost' : 'btn-primary') + '" data-act="accOpen">' + (sent ? 'View' : 'Open and submit') + '</button></div></section>';
}
(function(){
  var VD = viewDashboard;
  viewDashboard = function(){
    var r = VD(); if (!S.me || !r || typeof r.body !== 'string') return r;
    var c = weeklyCard(); if (!c) return r;
    var at = r.body.indexOf('<div class="grid dash">');
    if (at >= 0) r.body = r.body.slice(0, at + 23) + c + r.body.slice(at + 23); else r.body = c + r.body;
    return r;
  };
})();
