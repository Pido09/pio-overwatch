/* Automatic checks for PIO Overwatch. Run with:  node tests/run.js   (or: npm test)
   Loads the app's own code (js/*.js) in a sandbox with a tiny fake browser, then checks the rules the office relies on:
   offsets and day offs, travel orders, events, availability, day counts, duplicates and names.
   No data is read or written anywhere: everything runs on sample data in memory. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0; const fails = [];
function check(name, ok, detail){ if (ok){ pass++; } else { fail++; fails.push(name + (detail !== undefined ? '  →  ' + JSON.stringify(detail) : '')); } }

/* ---------- 1. files and versions ---------- */
const order = ['core.js', 'views.js', 'events.js', 'documents.js', 'data.js', 'tasks.js', 'pub.js', 'push.js', 'app.js', 'accomp.js'];
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const srcs = order.map(function(f){ return fs.readFileSync(path.join(root, 'js', f), 'utf8'); });
srcs.forEach(function(src, i){ try { new Function(src); check('parses: js/' + order[i], true); } catch (e) { check('parses: js/' + order[i], false, e.message); } });
const tagOrder = (html.match(/<script src="js\/([a-z]+\.js)\?v=v\d+"><\/script>/g) || []).map(function(t){ return t.match(/js\/([a-z]+\.js)/)[1]; });
check('index.html loads the files in order', JSON.stringify(tagOrder) === JSON.stringify(order), tagOrder);
const appVer = (srcs.join('').match(/var APP_VER = '(v\d+)'/) || [])[1];
const jsonVer = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')).ver;
const swVer = (fs.readFileSync(path.join(root, 'sw.js'), 'utf8').match(/pio-offsets-(v\d+)/) || [])[1];
const tagVers = (html.match(/\?v=(v\d+)/g) || []).map(function(x){ return x.slice(3); });
check('version markers match (APP_VER, version.json, sw.js, index.html)', appVer && appVer === jsonVer && appVer === swVer && tagVers.every(function(v){ return v === appVer; }), { appVer: appVer, jsonVer: jsonVer, swVer: swVer, tagVers: tagVers });
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
check('offline cache lists every code file', order.every(function(f){ return sw.indexOf("'js/" + f + "'") >= 0; }) && sw.indexOf("'app.css'") >= 0);

/* ---------- 2. load the app in a sandbox ---------- */
function el(){ const e = { style: {}, dataset: {}, children: [], innerHTML: '', textContent: '', value: '', hidden: false,
  classList: { _s: {}, add(){ for (const c of arguments) this._s[c] = 1; }, remove(){ for (const c of arguments) delete this._s[c]; }, toggle(c, on){ if (on === undefined) on = !this._s[c]; if (on) this._s[c] = 1; else delete this._s[c]; return on; }, contains(c){ return !!this._s[c]; } },
  setAttribute(){}, getAttribute(){ return null; }, removeAttribute(){}, appendChild(c){ this.children.push(c); return c; }, insertBefore(c){ return c; }, remove(){},
  querySelector(){ return null; }, querySelectorAll(){ return []; }, closest(){ return null; }, addEventListener(){}, removeEventListener(){}, focus(){}, click(){},
  getBoundingClientRect(){ return { top: 0, left: 0, width: 0, height: 0, right: 0, bottom: 0 }; }, animate(){ return { finished: Promise.resolve(), addEventListener(){}, cancel(){}, finish(){} }; },
  getAnimations(){ return []; } }; return e; }
const store = {}; const storage = { getItem(k){ return k in store ? store[k] : null; }, setItem(k, v){ store[k] = String(v); }, removeItem(k){ delete store[k]; } };
const app = el(), docEl = el(), errs = [];
const sandbox = {
  console: { log(){}, warn(){}, error(){ errs.push([].slice.call(arguments).join(' ')); } }, CFG: {}, Intl, Date, Math, JSON, Promise, URL, Blob: function(){},
  setTimeout(){ return 0; }, clearTimeout(){}, setInterval(){ return 0; }, clearInterval(){}, requestAnimationFrame(){ return 0; },
  localStorage: storage, sessionStorage: storage, navigator: { userAgent: 'node' }, location: { protocol: 'http:', hash: '', search: '', reload(){} },
  matchMedia(){ return { matches: false, addEventListener(){}, addListener(){} }; }, fetch(){ return Promise.reject(new Error('offline')); },
  innerWidth: 1280, innerHeight: 800, scrollY: 0, scrollTo(){}, addEventListener(){}, removeEventListener(){}, getComputedStyle(){ return {}; }, MutationObserver: function(){ this.observe = function(){}; },
  document: { documentElement: docEl, body: el(), head: el(), createElement: el, getElementById(id){ return id === 'app' ? app : null; }, querySelector(){ return null; }, querySelectorAll(){ return []; },
    addEventListener(){}, removeEventListener(){}, activeElement: null, hidden: false, startViewTransition: undefined, getAnimations(){ return []; } }
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
let loaded = true;
order.forEach(function(f, i){ try { vm.runInContext(srcs[i], sandbox, { filename: 'js/' + f }); } catch (e) { loaded = false; check('loads in order: js/' + f, false, e.message); } });
check('app code loads', loaded);
if (!loaded){ report(); }
const G = sandbox;
const T = G.today(), D = function(n){ return G.addDays(T, n); };

/* ---------- 3. rules, checked on the engine (the same code that saves real data) ---------- */
function engine(seed){
  const base = { users: [{ username: 'adm', name: 'Admin One', role: 'admin', active: true, division: 'd1', empType: 'Regular' },
                         { username: 'lead', name: 'Lead Two', role: 'scheduler', active: true, division: 'd1', empType: 'JO' },
                         { username: 'bob', name: 'Bob Cruz', role: 'employee', active: true, division: 'd1', empType: 'JO' }],
    entries: [], divisions: [{ id: 'd1', name: 'Division', short: 'Div' }], holidays: [], settings: {}, activity: [], tos: [], events: [], inventory: [], leaves: [], credits: [], tevs: [] };
  const d = Object.assign(base, JSON.parse(JSON.stringify(seed || {})));
  G.Mock.engine.load(d); return G.Mock.engine;
}
function run(E, who, a, p){ const r = E.run(who, a, p); return r.ok ? 'ok' : (r.error || r.message || 'failed'); }

// offsets: a day-off travel order takes only the ticked days, and never takes a requested day twice
(function(){
  const E = engine({ entries: [{ id: 'earn', username: 'bob', type: 'EARN', date: D(-45), days: 5, status: 'Confirmed', category: 'Weekend' },
                               { id: 'req', username: 'bob', type: 'USE', date: D(2), days: 1, status: 'Pending', createdBy: 'bob' }],
    tos: [{ id: 'T', status: 'Filed', toType: 'dayoff', names: ['BOB CRUZ'], usernames: ['bob'], dateFrom: D(2), dateTo: D(3), event: 'Day off', destination: 'Day off', createdBy: 'adm' }] });
  const r = E.run('adm', 'setTOStatus', { id: 'T', status: 'Prepared', tev: 'No', dayoffDays: JSON.stringify(['bob|' + D(2)]) });
  const uses = E.dump().entries.filter(function(e){ return e.type === 'USE'; });
  check('day-off travel order uses only the ticked day', r.ok && r.data.offsetUsed === 1 && uses.length === 1 && uses[0].status === 'Confirmed', uses);
  E.run('adm', 'setTOStatus', { id: 'T', status: 'Cancelled', tev: 'No' });
  const after = E.dump().entries.filter(function(e){ return e.type === 'USE'; });
  check('cancelling it puts the request back to waiting', after.length === 1 && after[0].status === 'Pending', after);
})();

// offsets on a travel order: names typed loosely still match, and the person must be on it
(function(){
  check('names match without case, extra spaces, periods or accents', G.sameName('Juan D. Dela  Cruz', 'JUAN D DELA CRUZ') && G.sameName('Ma. Peña', 'MA PENA') && !G.sameName('', '') && !G.sameName('Bob Cruz', 'Bob Cruzado'));
  const wk = D(-3), E = engine({ tos: [{ id: 'T1', status: 'Prepared', toType: 'regular', names: ['BOB  CRUZ.'], usernames: [], dateFrom: wk, dateTo: wk, event: 'Coastal cleanup', destination: 'Mercedes', createdBy: 'adm' },
                                      { id: 'T2', status: 'Prepared', toType: 'regular', names: ['LEAD TWO'], usernames: [], dateFrom: wk, dateTo: wk, event: 'Other trip', destination: 'Labo', createdBy: 'adm' },
                                      { id: 'T3', status: 'Filed', toType: 'dayoff', names: ['BOB CRUZ'], usernames: [], dateFrom: wk, dateTo: wk, event: 'Day off (offset use)', destination: 'Day off', createdBy: 'adm' }] });
  const f = { date: wk, category: 'Travel order', days: '1', event: 'Coastal cleanup', venue: 'Mercedes', notInPayroll: 'on' };
  check('a travel order typed with extra spaces is linked to the person', (function(){ const r = E.run('bob', 'logEarn', Object.assign({ toId: 'T1' }, f)); return r.ok && r.fresh.travelOrders.filter(function(t){ return t.id === 'T1'; })[0].usernames.indexOf('bob') >= 0; })());
  check('an offset cannot use a travel order the person is not on', run(E, 'adm', 'logEarn', Object.assign({ username: 'bob', toId: 'T2' }, f, { date: D(-4) })) !== 'ok');
  check('a day-off travel order is not work, so no offset is earned on it', run(E, 'adm', 'logEarn', Object.assign({ username: 'bob', toId: 'T3' }, f, { category: 'Travel order', date: wk })) !== 'ok');
  const mine = E.dump().entries.filter(function(e){ return e.username === 'bob' && e.toId === 'T1'; })[0];
  check('an admin can attach the travel order when editing a staff offset', !!mine && E.run('adm', 'editEntry', Object.assign({ id: mine.id, toId: 'T1' }, f, { days: '0.5' })).ok && E.dump().entries.filter(function(e){ return e.id === mine.id; })[0].days === 0.5);
})();

// Publication: related posts compiled into one article
(function(){
  const E = engine({ divisions: [{ id: 'b', name: 'Bantayog Division', short: 'Bantayog' }],
    users: [{ username: 'adm', name: 'Admin One', role: 'admin', active: true, division: 'b' }, { username: 'ana', name: 'Ana Board', role: 'employee', active: true, division: 'b', board: true }, { username: 'bob', name: 'Bob Cruz', role: 'employee', active: true, division: 'b' }],
    pubs: [{ id: 'm1', title: 'Dec', from: D(-20), to: D(5), stage: 'vote', auto: true }],
    pubItems: [{ id: 'A', issueId: 'm1', title: 'COCO FAIR OPENS', fbId: '1_1', pick: '' }, { id: 'B', issueId: 'm1', title: 'COCO FAIR DAY TWO', fbId: '1_2', pick: 'in' },
               { id: 'H', issueId: 'm1', title: 'COCO FAIR WINNERS', fbId: '1_3', skip: true, hold: 'comp' }, { id: 'C', issueId: 'm1', title: 'OTHER NEWS', fbId: '1_4' }] });
  const it = function(id){ return E.dump().pubItems.filter(function(x){ return x.id === id; })[0]; };
  check('someone not on the board cannot compile', run(E, 'bob', 'pubCompile', { id: 'A', with: ['B'] }) !== 'ok');
  check('a board member compiles related posts into one article', E.run('ana', 'pubCompile', { id: 'A', with: ['B', 'H'] }).ok && it('B').compileInto === 'A' && it('H').compileInto === 'A' && !it('H').skip && it('B').pick === '');
  check('a compiled post cannot lead another compilation', run(E, 'ana', 'pubCompile', { id: 'B', with: ['C'] }) !== 'ok');
  check('separating a kept post sends it back to For compilation', E.run('ana', 'pubCompile', { id: 'A', with: ['B'] }).ok && it('H').skip === true && it('H').hold === 'comp' && !it('H').compileInto);
  check('skipping the article lets its compiled posts go', E.run('ana', 'deletePubItem', { id: 'A' }).ok && !it('B').compileInto && it('A').skip === true);
  E.run('adm', 'setPubStage', { id: 'm1', stage: 'final' });
  check('related headlines look related, others do not', G.pubRelScore(G.pubWordsOf('COCONUT FARMERS RECEIVE HYBRID SEEDLINGS IN LABO', ''), G.pubWordsOf('MORE HYBRID COCONUT SEEDLINGS DISTRIBUTED TO LABO FARMERS', '')) >= G.PUB_REL &&
    G.pubRelScore(G.pubWordsOf('COCONUT FARMERS RECEIVE HYBRID SEEDLINGS IN LABO', ''), G.pubWordsOf('PROVINCIAL BOARD PASSES 2027 BUDGET OF CAMARINES NORTE', '')) < G.PUB_REL);
})();

// no-shows: someone on an order who did not report for work
(function(){
  const E = engine({ tos: [{ id: 'T1', event: 'Coverage in Labo', destination: 'Labo', dateFrom: D(-3), dateTo: D(-1), names: ['BOB CRUZ', 'ANN LEE'], usernames: ['bob', 'ann'], status: 'Prepared', toType: 'regular', tev: '', createdBy: 'adm' },
                           { id: 'T2', event: 'Next week', destination: 'Daet', dateFrom: D(5), dateTo: D(6), names: ['BOB CRUZ'], usernames: ['bob'], status: 'Filed', toType: 'regular', tev: '', createdBy: 'bob' }],
    events: [{ id: 'X', title: 'Capitol rites', venue: 'Capitol', date: D(-2), dateTo: D(-2), status: 'Confirmed', kind: 'tasking', assigned: ['bob'] }] });
  const to = function(){ return E.dump().tos.filter(function(t){ return t.id === 'T1'; })[0]; };
  check('staff cannot mark a no-show', run(E, 'bob', 'markNoShow', { kind: 'to', id: 'T1', list: [{ who: 'ANN LEE', days: [D(-2)] }] }) !== 'ok');
  check('an admin marks who did not report on a travel order', E.run('adm', 'markNoShow', { kind: 'to', id: 'T1', list: [{ who: 'BOB CRUZ', days: [D(-2), D(-3)] }], why: 'Did not come' }).ok && JSON.stringify(G.noShowDays(to(), 'BOB CRUZ')) === JSON.stringify([D(-3), D(-2)]) && to().noShow[0].why === 'Did not come');
  check('a day that has not come cannot be marked', run(E, 'adm', 'markNoShow', { kind: 'to', id: 'T2', list: [{ who: 'BOB CRUZ', days: [D(5)] }] }) !== 'ok');
  check('someone not on the order cannot be marked', run(E, 'adm', 'markNoShow', { kind: 'to', id: 'T1', list: [{ who: 'ZED', days: [D(-2)] }] }) !== 'ok');
  check('a no-show day earns no offset', /not reporting/.test(run(E, 'adm', 'logEarn', { username: 'bob', category: 'Travel order', toId: 'T1', date: D(-2), event: 'Coverage', venue: 'Labo', notInPayroll: true, days: 1 })) && run(E, 'adm', 'logEarn', { username: 'bob', category: 'Travel order', toId: 'T1', date: D(-1), event: 'Coverage', venue: 'Labo', notInPayroll: true, days: 1 }) === 'ok');
  check('a dispatch order no-show is kept by username', E.run('adm', 'markNoShow', { kind: 'ev', id: 'X', list: [{ who: 'bob', days: [D(-2)] }] }).ok && G.noShowDays(E.dump().events[0], 'bob')[0] === D(-2));
  E.run('adm', 'markNoShow', { kind: 'ev', id: 'X', list: [{ who: 'bob', days: [D(-2)] }] });
  E.run('adm', 'assignEvent', { id: 'X', users: [] });
  check('a mark can be taken back after the person came off the order', E.run('adm', 'markNoShow', { kind: 'ev', id: 'X', list: [{ who: 'bob', days: [] }] }).ok && !G.noShowDays(E.dump().events[0], 'bob').length);
  check('clearing the days removes the mark', E.run('adm', 'markNoShow', { kind: 'to', id: 'T1', list: [{ who: 'BOB CRUZ', days: [] }] }).ok && !G.noShowDays(to(), 'BOB CRUZ').length);
})();

// staff report a no-show; an admin confirms it before it counts
(function(){
  const E = engine({ tos: [{ id: 'T1', event: 'Coverage in Labo', destination: 'Labo', dateFrom: D(-3), dateTo: D(-1), names: ['BOB CRUZ', 'ANN LEE'], usernames: ['bob', 'ann'], status: 'Prepared', toType: 'regular', tev: '', createdBy: 'adm' }] });
  const to = function(){ return E.dump().tos[0]; }, rep = function(){ return E.dump().nsReports; };
  check('staff report someone who did not report for work', E.run('lead', 'reportNoShow', { kind: 'to', id: 'T1', list: [{ who: 'BOB CRUZ', days: [D(-2)] }], why: 'Not there' }).ok && rep().length === 1 && rep()[0].status === 'Pending' && rep()[0].username === 'lead');
  check('a report does not count until an admin confirms it', !G.noShowDays(to(), 'BOB CRUZ').length);
  check('staff cannot confirm a report', run(E, 'bob', 'reviewNoShow', { id: rep()[0].id, ok: true }) !== 'ok');
  check('an admin confirms the report and the day is marked', E.run('adm', 'reviewNoShow', { id: rep()[0].id, ok: true }).ok && G.noShowDays(to(), 'BOB CRUZ')[0] === D(-2) && rep()[0].status === 'Confirmed' && to().noShow[0].reportedBy === 'lead');
  const r2 = E.run('lead', 'reportNoShow', { kind: 'to', id: 'T1', list: [{ who: 'BOB CRUZ', days: [D(-1)] }] });
  check('a report an admin finds untrue is set aside', E.run('adm', 'reviewNoShow', { id: rep()[1].id, ok: false }).ok && rep()[1].status === 'Dismissed' && G.noShowDays(to(), 'BOB CRUZ').length === 1);
})();

// events added by division leaders are confirmed right away
(function(){
  const E = engine({ events: [] });
  check('a division leader’s new event is confirmed', E.run('lead', 'saveEvent', { title: 'Capitol rites', venue: 'Capitol', date: D(3), kind: 'travel' }).ok && E.dump().events[0].status === 'Confirmed');
})();

// the same story posted twice (a post and its reel) becomes one article
(function(){
  const E = engine({ divisions: [{ id: 'b', name: 'Bantayog Division', short: 'Bantayog' }],
    users: [{ username: 'adm', name: 'Admin One', role: 'admin', active: true, division: 'b' }],
    pubs: [{ id: 'm1', title: 'Oct', from: D(-20), to: D(5), stage: 'collect', auto: true }] });
  const H = 'ALM EXPO AND BRIDAL FAIR 2026 HATID ANG MGA NEGOSYO';
  E.run('adm', 'savePubItem', { issueId: 'm1', title: H, fbId: '1_1', postedOn: D(-3), link: 'https://www.facebook.com/a/posts/1' });
  E.run('adm', 'savePubItem', { issueId: 'm1', title: H, fbId: '1_2', postedOn: D(-2), link: 'https://www.facebook.com/reel/2' });
  E.run('adm', 'savePubItem', { issueId: 'm1', title: 'VERSE OF THE DAY', fbId: '1_3', postedOn: D(-2) });
  E.run('adm', 'savePubItem', { issueId: 'm1', title: 'VERSE OF THE DAY', fbId: '1_4', postedOn: D(-1) });
  const it = E.dump().pubItems;
  check('a story posted twice joins the first post', it[1].compileInto === it[0].id && !it[0].compileInto);
  check('short everyday headlines are not combined', !it[3].compileInto);
})();

// division leaders cannot file travel orders
(function(){
  const E = engine();
  check('division leaders cannot file travel orders', run(E, 'lead', 'saveTO', { names: 'BOB CRUZ', event: 'x', destination: 'y', dateFrom: D(1) }) !== 'ok');
})();

// events: reschedule, cancel with a reason, merge duplicates
(function(){
  const E = engine({ events: [
    { id: 'A', title: 'Media Appreciation Day', venue: 'UMA', date: D(5), dateTo: D(5), status: 'Confirmed', needs: ['Photo Documentation'] },
    { id: 'B', title: 'To cover Media Appreciation Day', venue: '', date: D(5), dateTo: D(5), status: 'Confirmed', time: '08:00', needs: ['Video Documentation'], assigned: ['bob'] },
    { id: 'C', title: 'Quarterly meeting', venue: 'PPO', date: D(8), dateTo: D(8), status: 'Confirmed' }],
    tos: [{ id: 'T', status: 'Filed', toType: 'regular', names: ['BOB CRUZ'], usernames: ['bob'], dateFrom: D(5), dateTo: D(5), event: 'x', destination: 'y', eventId: 'B', createdBy: 'adm' }] });
  check('leaders cannot merge a duplicate that has travel orders', run(E, 'lead', 'mergeEvent', { id: 'B', into: 'A' }) !== 'ok');
  check('admin merges a duplicate', run(E, 'adm', 'mergeEvent', { id: 'B', into: 'A' }) === 'ok');
  const d = E.dump(), A = d.events.filter(function(e){ return e.id === 'A'; })[0];
  check('merging moves travel orders, people, needs and missing details', d.events.length === 2 && d.tos[0].eventId === 'A' && A.assigned.indexOf('bob') >= 0 && A.needs.length === 2 && A.time === '08:00', A);
  check('rescheduling records the move', run(E, 'lead', 'rescheduleEvent', { id: 'C', date: D(9), note: 'per letter' }) === 'ok');
  const C = E.dump().events.filter(function(e){ return e.id === 'C'; })[0];
  check('a leader’s move goes back for confirmation', C.date === D(9) && C.status === 'Pending' && C.moves.length === 1, C);
  check('rescheduling to the same date is refused', run(E, 'adm', 'rescheduleEvent', { id: 'C', date: D(9) }) !== 'ok');
  check('cancelling keeps the reason', run(E, 'adm', 'setEventStatus', { id: 'C', status: 'Cancelled', note: 'typhoon' }) === 'ok' && E.dump().events.filter(function(e){ return e.id === 'C'; })[0].removeNote === 'typhoon');
})();

// a week-long fair that runs over a weekend can still be a dispatch order for its weekdays
const MON = function(n){ let d = T; while (new Date(d + 'T00:00:00').getDay() !== 1) d = G.addDays(d, 1); return G.addDays(d, n); };   // next Monday + n
(function(){
  const E = engine({ events: [{ id: 'F', title: 'Trade fair', venue: 'SM City Daet', date: MON(0), dateTo: MON(6), status: 'Confirmed', kind: 'travel', assigned: ['bob'], createdBy: 'lead' },
                              { id: 'W', title: 'Weekend fun run', venue: 'Capitol', date: MON(5), dateTo: MON(6), status: 'Confirmed', kind: 'travel', assigned: [], createdBy: 'lead' }] });
  const f = { id: 'F', title: 'Trade fair', venue: 'SM City Daet', date: MON(0), dateTo: MON(6), kind: 'tasking' };
  check('an event running over a weekend can be made a dispatch order', E.run('adm', 'saveEvent', f).ok && E.dump().events[0].kind === 'tasking');
  check('people on it are dispatched on the weekdays only', JSON.stringify(E.dump().events[0].assignDays.bob) === JSON.stringify([MON(0), MON(1), MON(2), MON(3), MON(4)]), E.dump().events[0].assignDays);
  check('a weekend-only event still needs a travel order', E.run('adm', 'saveEvent', { id: 'W', title: 'Weekend fun run', venue: 'Capitol', date: MON(5), dateTo: MON(6), kind: 'tasking' }).ok && E.dump().events[1].kind === 'travel');
  check('someone picked only for the weekend is refused', run(E, 'lead', 'assignEvent', { id: 'F', users: ['bob'], open: '0', days: JSON.stringify({ bob: [MON(5)] }) }) !== 'ok');
})();

// per-day assignment on multi-day dispatch orders
(function(){
  const E = engine({ users: [{ username: 'adm', name: 'Admin One', role: 'admin', active: true }, { username: 'bob', name: 'Bob Cruz', role: 'employee', active: true }, { username: 'ann', name: 'Ann Reyes', role: 'employee', active: true }],
    events: [{ id: 'D', title: 'Capitol week', venue: 'Capitol', date: MON(0), dateTo: MON(2), status: 'Confirmed', kind: 'tasking', assigned: [] }] });
  run(E, 'adm', 'assignEvent', { id: 'D', users: ['bob', 'ann'], open: '0', days: JSON.stringify({ ann: [MON(1)] }) });
  const ev = E.dump().events[0];
  check('only people not going every day get a day list', ev.assignDays && !ev.assignDays.bob && JSON.stringify(ev.assignDays.ann) === JSON.stringify([MON(1)]), ev.assignDays);
})();

// photos: only pictures, and only your own unless you are an admin
(function(){
  const E = engine();
  check('staff cannot change someone else’s photo', run(E, 'bob', 'setPhoto', { username: 'lead', photo: '' }) !== 'ok');
  check('a photo must be a picture', run(E, 'adm', 'setPhoto', { username: 'bob', photo: 'data:text/html;base64,PGI+' }) !== 'ok');
})();

/* ---------- 4. screen rules, checked on the shared state ---------- */
function withState(st, fn){ const keep = {}; Object.keys(st).forEach(function(k){ keep[k] = G.S[k]; G.S[k] = st[k]; }); try { fn(); } finally { Object.keys(keep).forEach(function(k){ G.S[k] = keep[k]; }); } }
const users = [{ username: 'adm', name: 'Admin One', role: 'admin', active: true, division: 'd1' }, { username: 'bob', name: 'Bob Cruz', role: 'employee', active: true, division: 'd1' },
               { username: 'ann', name: 'Ann Reyes', role: 'employee', active: true, division: 'd1' }, { username: 'ann2', name: 'Ann Santos', role: 'employee', active: true, division: 'd1' }];
const base = { users: users, me: users[0], entries: [], board: [], leaves: [], holidays: [], divisions: [{ id: 'd1', name: 'Division' }], tevs: [], inventory: [] };

withState(Object.assign({}, base, {
  events: [{ id: 'A', title: 'Two-day caravan', venue: 'Daet', date: D(1), dateTo: D(2), status: 'Confirmed', kind: 'travel' },
           { id: 'B', title: 'Other event', venue: 'Labo', date: D(2), dateTo: D(2), status: 'Confirmed', kind: 'travel' }],
  travelOrders: [{ id: 'T', status: 'Prepared', toType: 'regular', names: ['BOB CRUZ'], usernames: ['bob'], dateFrom: D(1), dateTo: D(1), event: 'x', destination: 'Daet', eventId: 'A' },
                 { id: 'O', status: 'Filed', toType: 'dayoff', names: ['ANN REYES'], usernames: ['ann'], dateFrom: D(2), dateTo: D(2), event: 'Day off', destination: 'Day off', eventId: '' }]
}), function(){
  const A = G.S.events[0];
  check('a one-day travel order shows the person on that day only', G.evPeople(A, D(1)).length === 1 && G.evPeople(A, D(2)).length === 0);
  check('they are free for another event on the other day', G.busyOn('bob', D(2), 'B') === null);
  check('the uncovered day of the event is marked', JSON.stringify(G.evGaps(A)) === JSON.stringify([D(2)]), G.evGaps(A));
  const st = G.statusOn('ann', D(2));
  check('a planned day-off travel order counts as out', st && st.kind === 'off', st);
});

withState(Object.assign({}, base, {
  entries: [{ id: 'q', username: 'bob', type: 'USE', date: D(4), days: 1, status: 'Pending' }], events: [], travelOrders: []
}), function(){
  const b = G.busyOn('bob', D(4));
  check('a pending day-off request makes them unavailable', b && b.hard, b);
});

(function(){
  // day counts: travel orders are field days; dispatch orders count as office days
  const ym = T.slice(0, 7), y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1;
  const wk = []; for (let d = 1; d <= 28 && wk.length < 3; d++){ const s = G.ymd(new Date(y, m, d)); const w = new Date(y, m, d).getDay(); if (w > 0 && w < 6) wk.push(s); }
  withState(Object.assign({}, base, {
    events: [{ id: 'C', title: 'Flag ceremony', date: wk[1], dateTo: wk[2], status: 'Confirmed', kind: 'tasking', assigned: ['bob'] }],
    travelOrders: [{ id: 'T', status: 'Prepared', toType: 'regular', names: ['BOB CRUZ'], usernames: ['bob'], dateFrom: wk[0], dateTo: wk[0], event: 'x', destination: 'y' }]
  }), function(){
    const r = G.staffDays('bob', ym);
    check('day counts: travel orders are field, dispatch orders are office', r.field === 1 && r.office === r.work - 1 && r.off === 0, r);
  });
})();

withState(Object.assign({}, base), function(){
  check('people sharing a first name get a last-name initial', G.shortName('ann') === 'Ann R.' && G.shortName('ann2') === 'Ann S.' && G.shortName('bob') === 'Bob');
  check('likely duplicates are found by name and date', G.evDupScore({ title: 'DOJ quarterly meeting', date: D(3) }, { title: 'Quarterly Meeting of Department of Justice', date: D(3) }) >= 0.75);
  check('a weekly session a week apart is not a duplicate', G.evDupScore({ title: 'PB regular session', date: D(1) }, { title: 'Provincial Board regular session', date: D(8) }) === 0);
});

/* ---------- 5. menus per role ---------- */
withState(Object.assign({}, base, { me: { username: "bob", name: "Bob Cruz", role: "employee", empType: "JO" } }), function(){
  const nav = G.navItems(), main = nav.filter(G.navMain).map(function(n){ return n[0]; });
  check("staff see four main places", JSON.stringify(main) === JSON.stringify(["dashboard", "calendar", "tasks", "travel"]), main);
  check("folded pages stay reachable under More", ["log", "tev", "monthly", "records"].every(function(v){ return nav.some(function(n){ return n[0] === v && !G.navMain(n); }); }));
});
withState(Object.assign({}, base, { me: users[0] }), function(){
  check("admins keep the full menu", G.navItems().every(G.navMain) && G.navItems().length >= 9);
});

/* ---------- 6. tasks: templates, people per step, who may do what ---------- */
(function(){
  const E = engine({ divisions: [{ id: 'd1', name: 'Social Media and Production Division', short: 'Social Media' }] }), find = function(id){ return E.dump().tasks.filter(function(t){ return t.id === id; })[0]; };
  // a congratulatory pubmat: design (bob), caption (lead), proofreading (anyone but the writer), posting (adm)
  let r = E.run('lead', 'saveTask', { title: 'Congratulatory pubmat: board exam passers', template: 'pubmat', who: [['bob'], ['lead'], [], ['adm']], due: D(2) });
  const id = r.ok && r.data.id, t0 = r.ok && find(id);
  check('a task follows its template, with people per step', r.ok && t0.steps.length === 4 && t0.steps[0].who[0] === 'bob' && t0.steps[1].who[0] === 'lead' && t0.template === 'pubmat', r.error || t0);
  check('everyone on any step is on the task', r.ok && ['bob', 'lead', 'adm'].every(function(u){ return t0.assignees.indexOf(u) >= 0; }), t0 && t0.assignees);
  check('a task keeps its due date', r.ok && t0.due === D(2));
  check('a work step needs someone', !E.run('lead', 'saveTask', { title: 'Pubmat for the job fair', template: 'pubmat', who: [[], [], [], []] }).ok);
  check('steps go in order: the caption waits for the layout', !E.run('bob', 'taskStep', { id: id, step: 'undo' }).ok && G.taskStepsOf(find(id)).every(function(x){ return !x.doneAt; }));
  check('a multi-step task cannot be ticked done at once', !E.run('bob', 'setTaskDone', { id: id, done: '1' }).ok);
  r = E.run('bob', 'taskStep', { id: id, step: 'done' });
  check('the person on a step finishes it', r.ok && find(id).steps[0].doneBy === 'bob' && find(id).status === 'Open', r.error);
  check('a step is only for its people', !E.run('bob', 'taskStep', { id: id, step: 'done' }).ok);
  check('the caption step needs the caption', !E.run('lead', 'taskStep', { id: id, step: 'done' }).ok);
  E.run('lead', 'taskStep', { id: id, step: 'done', text: 'Congratulations to our new board passers!' });
  check('the caption is kept on the task', find(id).caption === 'Congratulations to our new board passers!');
  check('the writer cannot proofread their own caption', !E.run('lead', 'taskStep', { id: id, step: 'done' }).ok);
  check('sending back needs a note', !E.run('bob', 'taskStep', { id: id, step: 'back' }).ok);
  r = E.run('bob', 'taskStep', { id: id, step: 'back', note: 'Spell out the names' });
  check('a proofreader sends it back to the caption', r.ok && !find(id).steps[1].doneAt && find(id).steps[0].doneAt && find(id).sentBack.step === 'Caption', find(id).sentBack);
  E.run('lead', 'taskStep', { id: id, step: 'done', text: 'Congratulations to our new board passers!' });
  r = E.run('bob', 'taskStep', { id: id, step: 'done', text: 'Congratulations to our new passers!', note: 'Shortened it' });
  const pf = find(id).steps[2];
  check('the proofreader and their edits are recorded', r.ok && pf.doneBy === 'bob' && pf.edits === true && pf.note === 'Shortened it', pf);
  check('the proofread caption is what gets posted', find(id).caption === 'Congratulations to our new passers!');
  check('posting is for the person on that step', !E.run('bob', 'taskStep', { id: id, step: 'done' }).ok);
  r = E.run('adm', 'taskStep', { id: id, step: 'done' });
  check('the last step finishes the task', r.ok && find(id).status === 'Done' && find(id).doneBy === 'adm');
  check('only the person who did a step can undo it', !E.run('bob', 'taskStep', { id: id, step: 'undo' }).ok && E.run('adm', 'taskStep', { id: id, step: 'undo' }).ok && find(id).status === 'Open');
  // the design and the caption run side by side; proofreading waits for both
  r = E.run('lead', 'saveTask', { title: 'Pubmat: road safety week', template: 'pubmat', who: [['bob'], ['lead'], [], ['adm']], due: D(3) });
  const pid = r.ok && r.data.id;
  r = E.run('lead', 'taskStep', { id: pid, step: 'done', text: 'Drive safe this week.' });
  check('the caption can be written before the design is done', r.ok && find(pid).steps[1].doneBy === 'lead' && !find(pid).steps[0].doneAt, r.error);
  check('proofreading opens as soon as the caption is done, even while design is pending', E.run('adm', 'taskStep', { id: pid, step: 'done', si: 2, text: 'Drive safe this week!' }).ok && find(pid).steps[2].doneBy === 'adm' && !find(pid).steps[0].doneAt);
  check('posting still waits for the design even after proofreading is done', !E.run('adm', 'taskStep', { id: pid, step: 'done', si: 3 }).ok && find(pid).status === 'Open');
  { const w0 = Date.now(); while (Date.now() - w0 < 3); }   // a later time, so undo can tell which step was finished last
  check('the designer can still finish the design', E.run('bob', 'taskStep', { id: pid, step: 'done' }).ok && find(pid).steps[0].doneBy === 'bob');
  check('undo takes back the step finished last', E.run('bob', 'taskStep', { id: pid, step: 'undo' }).ok && !find(pid).steps[0].doneAt && find(pid).steps[1].doneAt);
  check('a step picked by number must be open', !E.run('bob', 'taskStep', { id: pid, step: 'done', si: 3 }).ok || !find(pid).steps[3].doneAt);
  // staff: tasks for themselves only
  r = E.run('bob', 'saveTask', { title: 'Caption for the clean-up drive', template: 'release', who: [['lead'], [], ['lead']] });
  const own = r.ok && find(r.data.id);
  check('staff can only give tasks to themselves', r.ok && JSON.stringify(own.assignees) === JSON.stringify(['bob']), own && own.assignees);
  check('staff cannot change a task someone gave them', !E.run('bob', 'saveTask', { id: id, title: 'Renamed', template: 'pubmat', who: [['bob'], ['bob'], [], ['bob']] }).ok);
  check('staff cannot remove a task someone gave them', !E.run('bob', 'deleteTask', { id: id }).ok);
  check('staff can remove their own task', E.run('bob', 'deleteTask', { id: own.id }).ok);
  // a photo task ends with proofreading
  r = E.run('lead', 'saveTask', { title: 'Photos: job fair', template: 'photo', who: [['bob'], ['lead'], []] });
  const ph = r.ok && r.data.id; E.run('bob', 'taskStep', { id: ph, step: 'done' }); E.run('lead', 'taskStep', { id: ph, step: 'done', text: 'Scenes from the job fair' });
  check('a photo task is finished by its proofreading', r.ok && E.run('bob', 'taskStep', { id: ph, step: 'done' }).ok && find(ph).status === 'Done', find(ph) && find(ph).status);
  // posting: the designer by default; only the posting divisions
  r = E.run('lead', 'saveTask', { title: 'Pubmat: road safety', template: 'pubmat', who: [['bob'], ['lead'], [], []] });
  check('posting goes to the designer when left empty', r.ok && JSON.stringify(find(r.data.id).steps[3].who) === JSON.stringify(['bob']), r.ok && find(r.data.id).steps[3].who);
  // one-step tasks still use the round check
  r = E.run('lead', 'saveTask', { title: 'Edit the Bayanihan video clips', template: 'other', who: [['bob']] });
  check('a one-step task is ticked done', r.ok && E.run('bob', 'setTaskDone', { id: r.data.id, done: '1' }).ok && find(r.data.id).status === 'Done');
  // older tasks (before steps) still work
  const E2 = engine({ tasks: [{ id: 'old', title: 'Old task', kind: 'Caption', assignees: ['bob'], status: 'Open', createdBy: 'lead', createdAt: new Date().toISOString() }] });
  check('tasks from before templates can still be finished', E2.run('bob', 'setTaskDone', { id: 'old', done: '1' }).ok && E2.dump().tasks[0].status === 'Done');
  // (this loads its own office, so it runs last)
  const E3 = engine({ divisions: [{ id: 'd1', name: 'Admin and Support Division', short: 'Admin' }, { id: 'd2', name: 'Bantayog Division', short: 'Bantayog' }],
    users: [{ username: 'adm', name: 'Admin One', role: 'admin', active: true, division: 'd1' }, { username: 'bob', name: 'Bob Cruz', role: 'employee', active: true, division: 'd2' }] });
  check('only Bantayog, Social Media and Special Projects staff can post', !E3.run('adm', 'saveTask', { title: 'Pubmat: flag day', template: 'pubmat', who: [['bob'], ['bob'], [], ['adm']] }).ok && E3.run('adm', 'saveTask', { title: 'Pubmat: flag day', template: 'pubmat', who: [['bob'], ['bob'], [], ['bob']] }).ok);
  // proofreading lock: one reader at a time so edits are not overwritten
  const E4 = engine({ divisions: [{ id: 'd1', name: 'Social Media Division', short: 'Social Media' }],
    users: [{ username: 'adm', name: 'Admin One', role: 'admin', active: true, division: 'd1' },
            { username: 'lead', name: 'Lead Two', role: 'scheduler', active: true, division: 'd1' },
            { username: 'bob', name: 'Bob Cruz', role: 'employee', active: true, division: 'd1' },
            { username: 'ana', name: 'Ana Cruz', role: 'employee', active: true, division: 'd1' }] });
  const lkId = E4.run('lead', 'saveTask', { title: 'Pubmat: lock test', template: 'pubmat', who: [['bob'], ['lead'], [], ['adm']] }).data.id;
  E4.run('bob', 'taskStep', { id: lkId, step: 'done' });
  E4.run('lead', 'taskStep', { id: lkId, step: 'done', text: 'First caption' });
  const c1 = E4.run('bob', 'taskStep', { id: lkId, step: 'claim' });
  const stLk = E4.dump().tasks[0].steps[2];
  check('claiming a proof step records readingBy and readingAt', c1.ok && stLk.readingBy === 'bob' && !!stLk.readingAt, c1.error || stLk);
  check('another proofreader cannot claim, finish or send back a locked proof step',
    !E4.run('ana', 'taskStep', { id: lkId, step: 'claim' }).ok &&
    !E4.run('ana', 'taskStep', { id: lkId, step: 'done', text: 'Overwrite' }).ok &&
    !E4.run('ana', 'taskStep', { id: lkId, step: 'back', note: 'Nope' }).ok);
  check('submitting proofread with a stale caption is refused',
    !E4.run('bob', 'taskStep', { id: lkId, step: 'done', origCaption: 'Old caption', text: 'Edited' }).ok);
  check('releasing the lock lets another proofreader claim and finish it',
    E4.run('bob', 'taskStep', { id: lkId, step: 'release' }).ok &&
    E4.run('ana', 'taskStep', { id: lkId, step: 'claim' }).ok &&
    E4.run('ana', 'taskStep', { id: lkId, step: 'done', origCaption: 'First caption', text: 'Edited by Ana' }).ok &&
    E4.dump().tasks[0].caption === 'Edited by Ana');
  // leader take-over on a locked proof step
  const lkId2 = E4.run('lead', 'saveTask', { title: 'Pubmat: takeover', template: 'pubmat', who: [['bob'], ['lead'], [], ['adm']] }).data.id;
  E4.run('bob', 'taskStep', { id: lkId2, step: 'done' });
  E4.run('lead', 'taskStep', { id: lkId2, step: 'done', text: 'Draft' });
  E4.run('bob', 'taskStep', { id: lkId2, step: 'claim' });
  check('a leader can force-claim a locked proof step',
    E4.run('adm', 'taskStep', { id: lkId2, step: 'claim', force: '1' }).ok &&
    E4.dump().tasks[1].steps[2].readingBy === 'adm');
})();

/* ---------- 8. phone alerts: who is alerted when something changes ---------- */
(function(){
  const T = G.taskTpl('pubmat'), mk = function(done){ return [{ id: 'P', title: 'Pubmat: flag day', template: 'pubmat', kind: 'Pubmat', status: 'Open', createdBy: 'adm', createdAt: new Date().toISOString(), assignees: ['bob', 'ann'],
    steps: T.steps.map(function(x, i){ return { id: 's' + i, name: x[0], skill: x[1], type: x[2], who: i === 0 || i === 3 ? ['bob'] : i === 1 ? ['ann'] : [], doneBy: i < done ? (i === 1 ? 'ann' : 'bob') : '', doneAt: i < done ? new Date().toISOString() : '' }; }) }]; };
  const st = Object.assign({}, base, { divisions: [{ id: 'd1', name: 'Social Media and Production Division', short: 'Social Media' }], events: [], travelOrders: [] });
  let before, after;
  withState(Object.assign({}, st, { tasks: mk(0) }), function(){ before = G.pushSnap(); });
  check('a new task alerts the designer and the caption writer at once (they work side by side)', before.some(function(a){ return a.to === 'bob' && /^turn:P:0/.test(a.id); }) && before.some(function(a){ return a.to === 'ann' && /^turn:P:1/.test(a.id); }), before);
  withState(Object.assign({}, st, { tasks: mk(1) }), function(){ after = G.pushSnap(); });
  const d = G.pushDiff(before, after);
  check('finishing the design alerts nobody new while the caption is still open', d.length === 0, d);
  withState(Object.assign({}, st, { tasks: mk(2) }), function(){ after = G.pushSnap(); });
  check('nobody is alerted about their own change', G.pushSnap && after.every(function(a){ return a.to !== 'adm'; }));
  withState(Object.assign({}, st, { events: [{ id: 'E', title: 'Board session', date: D(1), dateTo: D(1), status: 'Confirmed', kind: 'tasking', assigned: ['bob'] }], tasks: [] }), function(){ after = G.pushSnap(); });
  check('a new dispatch alerts the person', after.some(function(a){ return a.to === 'bob' && a.id === 'asg:E'; }));
})();
/* the push encryption matches the standard's worked example, and our signature verifies */
(function(){
  let r = {}; try { r = JSON.parse(require('child_process').execFileSync(process.execPath, [require('path').join(root, 'tests', 'webpush.mjs')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n').pop()); } catch (e) { r = { error: String(e) }; }
  check('phone alert encryption matches the web push standard (RFC 8291)', r.rfc === true, r);
  check('phone alert signature verifies (VAPID)', r.vapid === true, r);
})();

/* ---------- 9. Bantayog Publication: board scores 1–5, the Bantayog leader locks the lineup ---------- */
(function(){
  const E = engine({ divisions: [{ id: 'b', name: 'Bantayog Division', short: 'Bantayog' }, { id: 'o', name: 'Admin and Support Division', short: 'Admin' }],
    users: [{ username: 'adm', name: 'Admin One', role: 'admin', active: true, division: 'o' },
            { username: 'lead', name: 'Lead Two', role: 'scheduler', active: true, division: 'b' },
            { username: 'olead', name: 'Other Lead', role: 'scheduler', active: true, division: 'o' },
            { username: 'ana', name: 'Ana Writer', role: 'employee', active: true, division: 'b' },
            { username: 'bob', name: 'Bob Cruz', role: 'employee', active: true, division: 'o' }] });
  const D0 = function(n){ return D(n); }, pub = function(){ return E.dump().pubs[0]; }, items = function(){ return E.dump().pubItems; }, votes = function(){ return E.dump().pubVotes; };
  check('only an admin picks the editorial board', !E.run('lead', 'setBoard', { usernames: ['ana'] }).ok && E.run('adm', 'setBoard', { usernames: ['ana', 'bob'] }).ok && E.dump().users.filter(function(u){ return u.board; }).length === 2);
  check('only the Bantayog leader or an admin starts an issue', !E.run('olead', 'savePub', { title: 'Bantayog, Dec', from: D0(0), to: D0(20) }).ok && E.run('lead', 'savePub', { title: 'Bantayog, Dec', from: D0(0), to: D0(20) }).ok);
  const pid = pub().id;
  let r = E.run('ana', 'savePubItem', { issueId: pid, title: 'Caravan reaches Labo', link: 'https://facebook.com/post/1', postedOn: D0(1) });
  check('board members add articles', r.ok, r.error);
  const a1 = r.data.id;
  check('people not on the board cannot add articles', !E.run('olead', 'savePubItem', { issueId: pid, title: 'Something else' }).ok);
  check('the same post is not added twice', !E.run('bob', 'savePubItem', { issueId: pid, title: 'Caravan again', link: 'https://facebook.com/post/1' }).ok);
  check('links must be web links', !E.run('bob', 'savePubItem', { issueId: pid, title: 'Bad link', link: 'facebook post' }).ok);
  const a2 = E.run('bob', 'savePubItem', { issueId: pid, title: 'Budget approved' }).data.id;
  check('scoring waits for voting to open', !E.run('ana', 'scorePub', { itemId: a1, score: 4 }).ok);
  E.run('lead', 'pubStage', { id: pid, stage: 'vote' });
  check('scores go from 1 to 5', !E.run('ana', 'scorePub', { itemId: a1, score: 6 }).ok && !E.run('ana', 'scorePub', { itemId: a1, score: 2.5 }).ok);
  check('only board members score', !E.run('lead', 'scorePub', { itemId: a1, score: 5 }).ok);
  E.run('ana', 'scorePub', { itemId: a1, score: 5 }); E.run('bob', 'scorePub', { itemId: a1, score: 4 }); E.run('ana', 'scorePub', { itemId: a1, score: 3 });
  const v1 = votes().filter(function(v){ return v.itemId === a1; });
  check('each board member has one score per article (re-scoring replaces it)', v1.length === 2 && v1.some(function(v){ return v.username === 'ana' && v.score === 3; }), v1);
  check('the average is worked out from the scores', G.pubAvg && G.pubAvg(v1) === 3.5, G.pubAvg && G.pubAvg(v1));
  check('locking needs at least one article included', !E.run('lead', 'pubStage', { id: pid, stage: 'final' }).ok);
  check('only the Bantayog leader or an admin decides the lineup', !E.run('ana', 'pubPick', { id: a1, pick: 'in' }).ok && E.run('lead', 'pubPick', { id: a1, pick: 'in' }).ok && E.run('lead', 'pubPick', { id: a2, pick: 'out' }).ok);
  r = E.run('lead', 'pubStage', { id: pid, stage: 'final' });
  check('the leader locks the final lineup', r.ok && pub().stage === 'final' && pub().finalBy === 'lead', r.error);
  // the monthly issue makes itself; once its month is over it moves to voting
  const ym = T.slice(0, 7);
  check('the monthly issue opens by itself for board members', E.run('ana', 'ensurePubMonth', { ym: ym }).ok && E.dump().pubs.some(function(x){ return x.id === 'm' + ym && x.auto && x.stage === 'collect'; }));
  check('the monthly issue is made only once', E.run('bob', 'ensurePubMonth', { ym: ym }).ok && E.dump().pubs.filter(function(x){ return x.id === 'm' + ym; }).length === 1);
  check('people not on the board cannot open it', !E.run('olead', 'ensurePubMonth', { ym: '2031-01' }).ok);
  E.run('ana', 'ensurePubMonth', { ym: '2020-01' });
  E.run('ana', 'pubAutoVote', { id: 'm' + ym }); E.run('ana', 'pubAutoVote', { id: 'm2020-01' });
  check('a month that is over moves to voting; the current month keeps collecting', E.dump().pubs.filter(function(x){ return x.id === 'm2020-01'; })[0].stage === 'vote' && E.dump().pubs.filter(function(x){ return x.id === 'm' + ym; })[0].stage === 'collect');
  // posts brought in from the Facebook Page
  E.run('lead', 'pubStage', { id: pid, stage: 'collect' });
  r = E.run('ana', 'savePubItem', { issueId: pid, title: 'Flag ceremony', fbId: '123_456', link: 'https://www.facebook.com/piocamnorte/posts/1', image: 'https://scontent.example/p.jpg' });
  const fbi = r.ok && items().filter(function(x){ return x.id === r.data.id; })[0];
  check('a Facebook post keeps its post id and photo', r.ok && fbi.fbId === '123_456' && fbi.image === 'https://scontent.example/p.jpg', r.error || fbi);
  check('the same Facebook post is not added twice', !E.run('bob', 'savePubItem', { issueId: pid, title: 'Flag ceremony', fbId: '123_456' }).ok);
  check('removing a Facebook post skips it instead of deleting it (so the scan won’t re-add it)', E.run('bob', 'deletePubItem', { id: fbi.id }).ok && items().filter(function(x){ return x.id === fbi.id; })[0].skip === true);
  check('a skipped post can be brought back', E.run('ana', 'pubUnskip', { id: fbi.id }).ok && !items().filter(function(x){ return x.id === fbi.id; })[0].skip);
  E.run('lead', 'pubStage', { id: pid, stage: 'final' });
  check('a locked lineup takes no more scores or articles', !E.run('bob', 'scorePub', { itemId: a2, score: 5 }).ok && !E.run('ana', 'savePubItem', { issueId: pid, title: 'Late article' }).ok);
  // once the lineup is locked, the leader may clear the issue out (with its posts and scores) to make room
  check('board members cannot delete an issue', !E.run('ana', 'deletePub', { id: pid }).ok);
  check('the Bantayog leader deletes a locked issue with its posts and scores', E.run('lead', 'deletePub', { id: pid }).ok && !E.dump().pubs.some(function(x){ return x.id === pid; }) && !items().some(function(x){ return x.issueId === pid; }) && !E.dump().pubVotes.some(function(v){ return v.issueId === pid; }));
  check('an issue still being worked on is only deleted by an admin', !E.run('lead', 'deletePub', { id: 'm' + ym }).ok);
})();

/* ---------- 10. Facebook export file (Meta Business Suite → Insights → Content → Export data) ---------- */
(function(){
  const csv = '﻿Post ID,Page ID,Page name,Title,Description,Publish time,Permalink,Post type,Reach\r\n' +
    '111_222,111,PIO Camarines Norte,,"Livelihood caravan reaches 120 families in Labo\nStarter kits for three barangays, with ""skills"" training",11/03/2026 09:30,https://www.facebook.com/piocamnorte/posts/222,Photos,5400\r\n' +
    '111_333,111,PIO Camarines Norte,,Coastal clean-up in Mercedes,2026-11-15T08:00:00+0800,https://www.facebook.com/piocamnorte/posts/333,Photos,3100\r\n' +
    '111_333,111,PIO Camarines Norte,,Coastal clean-up in Mercedes,2026-11-15T08:00:00+0800,https://www.facebook.com/piocamnorte/posts/333,Photos,3100\r\n' +
    ',,,,,,,,\r\n' +
    '111_444,111,PIO Camarines Norte,,Happy Bonifacio Day!,12/01/2026 07:00,https://www.facebook.com/piocamnorte/posts/444,Photos,9000\r\n';
  const rows = G.fbExportRows(csv);
  check('an export file is read: one row per post, blank rows ignored', rows.length === 3, rows.length);
  check('text with commas, quotes and line breaks stays whole', rows[0] && rows[0].text === 'Livelihood caravan reaches 120 families in Labo\nStarter kits for three barangays, with "skills" training', rows[0] && rows[0].text);
  check('both date styles Meta uses are understood', rows[0].day === '2026-11-03' && rows[1].day === '2026-11-15' && rows[2].day === '2026-12-01', rows.map(function(r){ return r.day; }));
  check('each post keeps its id and link', rows[0].id === '111_222' && rows[0].link === 'https://www.facebook.com/piocamnorte/posts/222');
  check('a headline is the first line of the post', G.fbTitle(rows[0].text) === 'Livelihood caravan reaches 120 families in Labo');
  check('a file that is not an export is refused', G.fbExportRows('Name,Amount\nJuan,100\n').length === 0);
})();

/* ---------- 11. Which Facebook posts are full articles ---------- */
(function(){
  const para = 'The provincial government distributed starter kits and skills training to families in three barangays this week, with support from partner agencies, the municipal government and volunteers who helped set up the venue and register the beneficiaries.';
  const article = 'LIVELIHOOD CARAVAN REACHES 120 FAMILIES IN LABO\n\n' + para + '\n\n' + para + '\n\n' + para + '\n\n#CamNorte #PIO';
  check('an ALL CAPS headline with three paragraphs is an article', G.fbArticleWhy(article) === '', G.fbArticleWhy(article));
  check('a Sentence case first line is left out', G.fbArticleWhy(article.replace('LIVELIHOOD CARAVAN REACHES 120 FAMILIES IN LABO', 'Livelihood caravan reaches 120 families in Labo')) === 'headline');
  check('Verse of the Day is left out', G.fbArticleWhy('VERSE OF THE DAY\n\n' + para + '\n\n' + para + '\n\n' + para) === 'verse');
  check('shared posts with no text are left out', G.fbArticleWhy('') === 'shared' && G.fbArticleWhy('Facebook post') === 'shared');
  check('two paragraphs or less is left out', G.fbArticleWhy('RETAIL TREASURY BONDS NOW AVAILABLE\n\n' + para + '\n\n' + para) === 'short');
  check('a very short caps post is left out', G.fbArticleWhy('HAPPY BONIFACIO DAY!\n\nShort line one here.\nShort line two.\nThree.') === 'short');
  check('hashtag lines don’t count as paragraphs', G.fbArticleWhy('BIG NEWS FOR CAMARINES NORTE\n\n' + para + '\n\n' + para + '\n\n#CamNorte #PIO #Bantayog #News #Province #Update #Today') === 'short');
  check('bold Facebook letters count as ALL CAPS', G.fbArticleWhy(article.replace('LIVELIHOOD CARAVAN REACHES 120 FAMILIES IN LABO', '𝐋𝐈𝐕𝐄𝐋𝐈𝐇𝐎𝐎𝐃 𝐂𝐀𝐑𝐀𝐕𝐀𝐍')) === '');
  check('status updates count as shared posts', G.fbArticleWhy('Camarines Norte Provincial Information Office updated their status.') === 'shared');
  const two = G.fbSplit('MAKULAY AT MASAYANG PARADA, PALATANDAAN NG OPISYAL\nNA PAGBUBUKAS NG UNIVERSITY OF CAMARINES NORTE\n\nMasigla at makulay ang parada.');
  check('a headline that wraps onto two lines stays whole', two.head === 'MAKULAY AT MASAYANG PARADA, PALATANDAAN NG OPISYAL NA PAGBUBUKAS NG UNIVERSITY OF CAMARINES NORTE' && two.rest === 'Masigla at makulay ang parada.', two);
  check('bold headline letters are saved as plain letters', G.fbSplit('\u{1D40F}\u{1D400}\u{1D411}\u{1D400}\u{1D403}\u{1D400}\nText').head === 'PARADA');
  const old = G.pubHead({ fbId: '1_2', title: 'MAKULAY AT MASAYANG PARADA NG…', summary: 'UNIVERSITY OF CAMARINES NORTE\n\nMasigla ang parada.' });
  check('headlines cut short in earlier uploads are put back together', old.head === 'MAKULAY AT MASAYANG PARADA NG UNIVERSITY OF CAMARINES NORTE' && old.rest === 'Masigla ang parada.', old);
  check('posts already in an issue are judged the same way', G.pubItemWhy({ fbId: '1_2', title: 'Happy Friday everyone', summary: '' }) === 'headline' && G.pubItemWhy({ fbId: '1_3', title: 'Facebook post', summary: '' }) === 'shared' && G.pubItemWhy({ title: 'Added by hand', summary: '' }) === '');
})();

/* ---------- recap: places count by town ---------- */
(function(){
  const T = G.wrapTown;
  check('recap: a venue with the town name counts as that town', T('Daet Town Plaza') === 'Daet' && T('Sta. Elena Gym') === 'Santa Elena' && T('Brgy. Hall, J. Panganiban') === 'Jose Panganiban');
  check('recap: a barangay tells the town', T('Bagasbas Beach') === 'Daet' && T('Talobatib Covered Court') === 'Labo' && T('Barangay Hall, Dahican') === 'Jose Panganiban');
  check('recap: the capitol counts as Daet', T('Provincial Capitol Grounds') === 'Daet' && T('Sangguniang Panlalawigan Hall') === 'Daet');
  check('recap: everyday words are not mistaken for barangays', T('Rizal Park') === 'Rizal Park' && T('Mabini Hall') === 'Mabini Hall' && T('Laboratory school') === 'Laboratory school');
  check('recap: places outside the province keep their name', T('Naga City, Camarines Sur') === 'Naga City');
  check('recap: a travel order\'s town is used when the venue says nothing', T('Covered Court', 'Labo') === 'Labo');
})();

/* ---------- 12. weekly accomplishment report ---------- */
(function(){
  const E = engine({ users: [{ username: 'adm', name: 'Admin One', role: 'admin', active: true },
    { username: 'bob', name: 'Bob Cruz', role: 'employee', active: true },
    { username: 'ana', name: 'Ana Cruz', role: 'employee', active: true }] });
  const ws = G.accWeekStart(D(0)), fut = G.accWeekStart(D(14));
  const r = E.run('bob', 'saveWeekly', { week: ws, lines: JSON.stringify(['Video documentation: Flag ceremony']), submit: '1' });
  const doc = E.dump().accomps && E.dump().accomps[0];
  check('staff can save their weekly accomplishment report', r.ok && doc && doc.weekly && doc.weekly[ws] && doc.weekly[ws].lines[0] === 'Video documentation: Flag ceremony', r.error || doc);
  check('future weekly reports are refused', !E.run('bob', 'saveWeekly', { week: fut, lines: ['Future item'] }).ok);
  check('staff cannot edit another person\'s weekly report', !E.run('bob', 'saveWeekly', { username: 'ana', week: ws, lines: ['Other user'] }).ok);
  check('an invalid week date is refused', !E.run('bob', 'saveWeekly', { week: 'not-a-date', lines: ['Bad week'] }).ok);
  // monthly collation: counts each finished task step accurately without misclassifying or dropping
  const nowIso = new Date().toISOString(), ym = T.slice(0, 7);
  withState({
    users: [{ username: 'vid', name: 'Vid Editor', role: 'employee', active: true },
            { username: 'wri', name: 'Cap Writer', role: 'employee', active: true },
            { username: 'des', name: 'Art Designer', role: 'employee', active: true },
            { username: 'prf', name: 'Proof Reader', role: 'employee', active: true }],
    events: [], travelOrders: [],
    tasks: [
      { id: 't1', title: 'Video: Charter Day', template: 'video', status: 'Done', steps: [
        { id: 's1', name: 'Editing', skill: 'Videographer', type: 'work', who: ['vid'], doneBy: 'vid', doneAt: nowIso },
        { id: 's2', name: 'Caption', skill: 'Writer', type: 'work', who: ['wri'], doneBy: 'wri', doneAt: nowIso },
        { id: 's3', name: 'Proofreading', skill: 'Writer', type: 'proof', who: ['prf'], doneBy: 'prf', doneAt: nowIso },
        { id: 's4', name: 'Posting', skill: '', type: 'post', who: ['des'], doneBy: 'des', doneAt: nowIso }
      ] },
      { id: 't2', title: 'Pubmat: Road safety', template: 'pubmat', status: 'Open', steps: [
        { id: 's1', name: 'Design', skill: 'Graphic artist', type: 'work', who: ['des'], doneBy: 'des', doneAt: nowIso }
      ] }
    ]
  }, function(){
    const cw = G.accMonthCollate('wri', ym), cv = G.accMonthCollate('vid', ym), cp = G.accMonthCollate('prf', ym), cd = G.accMonthCollate('des', ym);
    check('a caption written on a video task counts as a written article, not video', cw.counts.articles === 1 && cw.counts.video === 0, cw.counts);
    check('editing a video task counts as video', cv.counts.video === 1 && cv.counts.articles === 0, cv.counts);
    check('proofreading, design and posting steps are tallied and summarized',
      cp.counts.proof === 1 && cp.summary.some(function(s){ return /Proofread 1/i.test(s); }) &&
      cd.counts.design === 1 && cd.counts.posted === 1 &&
      cd.summary.some(function(s){ return /Designed 1/i.test(s); }) &&
      cd.summary.some(function(s){ return /Posted 1/i.test(s); }), { cp: cp, cd: cd });
  });
})();

/* ---------- 13. expert review regression checks ---------- */
(function(){
  withState({
    users: [{ username: 'bob', name: 'Bob Cruz', role: 'employee', empType: 'Regular', active: true }],
    holidays: [], travelOrders: [],
    entries: [
      { id: 'a5', username: 'bob', type: 'EARN', category: 'After 5 PM', date: '2026-12-16', days: 1, status: 'Confirmed' },
      { id: 'u2', username: 'bob', type: 'USE', category: 'Used', date: '2026-12-18', days: 2, status: 'Confirmed' }
    ]
  }, function(){
    check('weekday After 5 PM offsets do not require a travel order', !G.needsTO({ username: 'bob', type: 'EARN', category: 'After 5 PM', date: '2026-12-16', days: 1, status: 'Confirmed' }));
    check('multi-day day-off starting Friday spans Friday and Monday (skipping weekend)',
      !!G.dayOffOn('bob', '2026-12-18') && !G.dayOffOn('bob', '2026-12-19') && !!G.dayOffOn('bob', '2026-12-21'));
    // 2026-03-30 (Mon) -> Friday is 2026-04-03 (April), so it belongs to April only, not March
    check('cross-month week is assigned to Friday\'s month only',
      G.accWeeksOfMonth('2026-03').indexOf('2026-03-30') < 0 && G.accWeeksOfMonth('2026-04').indexOf('2026-03-30') >= 0);
  });
  const E = engine({
    settings: {},
    users: [
      { username: 'adm', name: 'Admin One', role: 'admin', empType: 'Regular', active: true },
      { username: 'bob', name: 'Bob Cruz', role: 'employee', empType: 'Regular', active: true },
      { username: 'ana', name: 'Ana Cruz', role: 'employee', empType: 'Regular', active: true }
    ],
    tos: [{ id: 'to1', event: 'Summit', destination: 'Naga', dateFrom: '2026-12-10', dateTo: '2026-12-10', status: 'Prepared', tev: 'Yes', names: ['BOB CRUZ', 'ANA CRUZ'], usernames: ['bob', 'ana'] }],
    tevs: [
      { id: 'v1', toId: 'to1', name: 'BOB CRUZ', username: 'bob', status: 'To prepare', transpo: 0, food: 0, lodging: 0, other: 0, total: 0, days: [{ date: '2026-12-10', b: true, l: true, d: true, lodge: false, inc: true }] },
      { id: 'v2', toId: 'to1', name: 'ANA CRUZ', username: 'ana', status: 'To prepare', transpo: 0, food: 0, lodging: 0, other: 0, total: 0, days: [{ date: '2026-12-10', b: true, l: true, d: true, lodge: false, inc: true }] }
    ]
  });
  check('wellness leave enforces 5-day default cap even when settings.wellnessDays is unset',
    !E.run('adm', 'recordLeave', { username: 'bob', type: 'WL', dateFrom: '2026-12-01', dateTo: '2026-12-08', days: 6 }).ok);
  const sv = E.run('adm', 'saveTEV', { id: 'v1', toId0: 'to1', status: 'Submitted', transpo: 0, food: 600, lodging: 0, other: 150, days: [{ date: '2026-12-10', b: true, l: true, d: true, lodge: false, inc: true }], trip: { scope: 'bicol', far: false, gov: false, dep: '07:00', arr: '18:00' } });
  const v2 = E.dump().tevs.filter(function(v){ return v.id === 'v2'; })[0];
  check('saving shared TEV trip recalculates sibling TEVs on the same travel order', sv.ok && v2 && v2.total > 0, v2);
  // COS staff: no offsets, can request day offs directly (admin approves, no offset balance needed)
  const Ec = engine({
    users: [
      { username: 'adm', name: 'Admin One', role: 'admin', empType: 'Regular', active: true },
      { username: 'cos1', name: 'Carlo Santos', role: 'employee', empType: 'COS', active: true }
    ]
  });
  check('COS staff cannot earn offsets (self or admin-added)',
    !Ec.run('cos1', 'logEarn', { date: D(-1), category: 'Weekend', event: 'Coverage', venue: 'Daet', days: 1 }).ok &&
    !Ec.run('adm', 'logEarn', { username: 'cos1', date: D(-1), category: 'Weekend', event: 'Coverage', venue: 'Daet', days: 1 }).ok);
  const cr = Ec.run('cos1', 'requestUse', { date: D(2), days: 1 });
  const ce = Ec.dump().entries[0];
  check('COS staff with 0 offset balance can request a day off', cr.ok && ce && ce.type === 'USE' && ce.status === 'Pending' && ce.category === 'Day off', cr.error || ce);
  check('admin can approve a COS day-off request without override',
    Ec.run('adm', 'review', { id: ce.id, decision: 'Confirmed' }).ok && Ec.dump().entries[0].status === 'Confirmed');
  check('admin can record a day off for COS staff without offset balance',
    Ec.run('adm', 'recordUse', { username: 'cos1', date: D(4), days: 1 }).ok && Ec.dump().entries.length === 2);

  // Accomplishment detection & wiring
  const Ea = engine({
    divisions: [{ id: 'd1', name: 'Bantayog', short: 'Bantayog' }],
    users: [
      { username: 'adm', name: 'Admin One', role: 'admin', division: 'd1', empType: 'Regular', active: true },
      { username: 'lead', name: 'Leader One', role: 'scheduler', division: 'd1', empType: 'Regular', active: true },
      { username: 'staff1', name: 'Juan Dela Cruz', role: 'employee', division: 'd1', empType: 'JO', active: true }
    ],
    events: [
      { id: 'ev1', title: 'Summit', venue: 'Naga', date: '2026-12-10', dateTo: '2026-12-10', kind: 'travel', status: 'Confirmed', assigned: ['staff1'], jobs: { staff1: 'Photo Documentation' } },
      { id: 'ev2', title: 'Briefing', venue: 'Capitol', date: '2026-12-11', dateTo: '2026-12-11', kind: 'tasking', status: 'Confirmed', assigned: ['staff1'], jobs: { staff1: 'Video Documentation' } }
    ],
    tos: [
      { id: 'to1', eventId: 'ev1', event: 'To cover Summit', destination: 'Naga', dateFrom: '2026-12-10', dateTo: '2026-12-10', status: 'Prepared', names: ['JUAN DELA CRUZ'], usernames: ['staff1'], jobs: { 'JUAN DELA CRUZ': 'News and Write-up' }, noShow: [{ who: 'JUAN DELA CRUZ', days: ['2026-12-10'] }] }
    ],
    entries: [
      { id: 'u1', username: 'staff1', type: 'USE', date: '2026-12-11', category: 'Used', days: 1, status: 'Confirmed' }
    ],
    accomps: [
      { id: 'staff1_2026-12', username: 'staff1', month: '2026-12', weekly: { '2026-12-07': { lines: ['Wrote a letter to the Governor'], at: '2026-12-11T10:00:00Z' } } }
    ]
  });
  const dLead = Ea.data('lead');
  G.S.users = dLead.users; G.S.events = dLead.events; G.S.travelOrders = dLead.travelOrders; G.S.entries = dLead.entries; G.S.board = dLead.board; G.S.accomps = dLead.accomps; G.S.divisions = dLead.divisions; G.S.holidays = dLead.holidays; G.S.tasks = dLead.tasks; G.S.leaves = dLead.leaves;
  check('division leader receives accomps in engine data', dLead.accomps && dLead.accomps.length === 1);
  check('travel order job overrides event job in evJobs', G.evJobs(dLead.events[0]).staff1 === 'News and Write-up');
  check('linked travel order no-show is excluded from accDayItems', G.accDayItems('staff1', '2026-12-10').length === 0);
  check('approved day off on dispatch order is excluded from evMine and accDayItems',
    !G.evMine(dLead.events[1], 'staff1', '2026-12-11') && G.accDayItems('staff1', '2026-12-11').length === 0);
  const md = G.accMonthDraft('staff1', '2026-12');
  check('manual weekly line starting with Wrote is preserved in accMonthDraft',
    md.compact.indexOf('Wrote a letter to the Governor') >= 0, md.compact);

  // Recurring events + Quarterly rollup
  const rec = Ea.run('adm', 'saveEvent', { title: 'Board Session', venue: 'Capitol', date: '2026-12-07', kind: 'tasking', repeat: 'weekly', repeatN: 3 });
  const recEvs = Ea.dump().events.filter(function(x){ return x.title === 'Board Session'; });
  check('recurring weekly event creates 3 events spaced 7 days apart with shared seriesId',
    rec.ok && recEvs.length === 3 && recEvs[0].seriesId && recEvs[0].seriesId === recEvs[2].seriesId && recEvs[1].date === '2026-12-14' && recEvs[2].date === '2026-12-21', recEvs);
  const qr = G.accQuarterRange('2026-Q4');
  check('accQuarterRange and accQuarterShift compute Q4 and next quarter',
    qr[0] === '2026-10-01' && qr[1] === '2026-12-31' && G.accQuarterShift('2026-Q4', 1) === '2027-Q1');

  // Municipality dropdown, Requester tracking, and Travel Order <-> Task linking
  check('muniOf detects Camarines Norte municipalities and Outside Camarines Norte',
    G.muniOf({ destination: 'Brgy. Gubat, Daet, Camarines Norte' }) === 'Daet' &&
    G.muniOf({ destination: 'Naga City' }) === 'Outside Camarines Norte');
  const sto = Ea.run('adm', 'saveTO', { dateFrom: '2026-12-15', dateTo: '2026-12-15', event: 'To cover Caravan', municipality: 'Labo', destination: 'Municipal Gym', reqType: 'LGU', reqName: 'Labo LGU', names: 'JUAN DELA CRUZ' });
  const toRec = Ea.dump().tos.filter(function(t){ return t.event === 'To cover Caravan'; })[0];
  check('saveTO stores municipality, combined destination, reqType, and reqName',
    sto.ok && toRec && toRec.municipality === 'Labo' && /Labo/.test(toRec.destination) && toRec.reqType === 'LGU' && toRec.reqName === 'Labo LGU', toRec);
  const stk = Ea.run('adm', 'saveTask', { title: 'Video: Caravan', template: 'video', toId: toRec.id, reqType: 'LGU', reqName: 'Labo LGU', who: [['staff1'], ['staff1'], [], []] });
  const tkRec = Ea.dump().tasks.filter(function(t){ return t.title === 'Video: Caravan'; })[0];
  check('saveTask stores toId, reqType, and reqName',
    stk.ok && tkRec && tkRec.toId === toRec.id && tkRec.reqType === 'LGU' && tkRec.reqName === 'Labo LGU', tkRec);
  G.S.travelOrders = Ea.dump().tos;
  const geo = G.accMuniReqStats('2026-12-01', '2026-12-31', '');
  check('accMuniReqStats tallies municipalities covered and requester counts',
    geo.munis.Labo === 1 && geo.reqs.LGU === 1 && geo.coveredN >= 1, geo);
  const stoMuniOnly = Ea.run('adm', 'saveTO', { dateFrom: '2026-12-16', dateTo: '2026-12-16', event: 'To cover Market', municipality: 'Daet', destination: '', names: 'JUAN DELA CRUZ' });
  const toDaet = Ea.dump().tos.filter(function(t){ return t.event === 'To cover Market'; })[0];
  check('saveTO accepts municipality-only location and rejects blank Outside Camarines Norte',
    stoMuniOnly.ok && toDaet && toDaet.destination === 'Daet, Camarines Norte' &&
    !Ea.run('adm', 'saveTO', { dateFrom: '2026-12-16', dateTo: '2026-12-16', event: 'Trip', municipality: 'Outside Camarines Norte', destination: '', names: 'JUAN DELA CRUZ' }).ok, toDaet);
  const b0 = Ea.dump().events.filter(function(x){ return x.title === 'Board Session'; })[0];
  const sc = Ea.run('adm', 'setEventStatus', { id: b0.id, status: 'Cancelled', allSeries: '1' });
  const bAfter = Ea.dump().events.filter(function(x){ return x.title === 'Board Session'; });
  check('setEventStatus with allSeries cancels this and all following recurring events',
    sc.ok && sc.data.count === 3 && bAfter.every(function(x){ return x.status === 'Cancelled'; }), bAfter);

  // Batch 1-3 audit fixes
  const csvOut = G.csv([['=SUM(A1)', '+1', '-2', '@cmd', 'a\rb', 'ok']]);
  check('csv escapes formula prefixes and quotes carriage returns',
    csvOut.indexOf("'=SUM(A1)") >= 0 && csvOut.indexOf("'+1") >= 0 && csvOut.indexOf("'-2") >= 0 && csvOut.indexOf("'@cmd") >= 0 && csvOut.indexOf('"a\rb"') >= 0, csvOut);
  check('pesoWords rounds integer centavos cleanly without 100/100',
    G.pesoWords(100.996) === 'ONE HUNDRED ONE PESOS' && G.pesoWords(100.99) === 'ONE HUNDRED PESOS AND 99/100', G.pesoWords(100.996));
  check('fbDay swaps DD/MM/YYYY when day > 12',
    G.fbDay('28/11/2026 09:30') === '2026-11-28' && G.fbDay('11/28/2026 09:30') === '2026-11-28', G.fbDay('28/11/2026 09:30'));

  G.S.me = { username: 'lead', name: 'Lead Two', role: 'scheduler', division: 'd1' };
  const pfTask = { id: 'tkpf1', title: 'Pubmat', status: 'Open', assignees: ['staff1', 'adm'],
    steps: [
      { name: 'Design', type: 'work', who: ['staff1'], doneAt: '' },
      { name: 'Caption', type: 'work', who: ['adm'], doneAt: '2026-12-10T01:00:00Z', doneBy: 'adm' },
      { name: 'Proofread', type: 'proof', who: [], doneAt: '' }
    ] };
  const curPf = G.taskCur(pfTask);
  check('taskCur picks unassigned Proofread for leader while Design is assigned & open',
    curPf && curPf.i === 2 && G.myTurn(pfTask), curPf);

  G.S.entries = [{ id: 'ep1', username: 'staff1', type: 'USE', date: '2026-12-16', days: 1, status: 'Pending' }];
  G.S.board = [];
  check('dayOffOn ignores Pending requests when confirmedOnly is true',
    !!G.dayOffOn('staff1', '2026-12-16') && !G.dayOffOn('staff1', '2026-12-16', true));

  const invAdd = Ea.run('adm', 'saveItem', { name: 'Sony FX3', category: 'Camera' });
  const invItem = Ea.dump().inventory.filter(function(x){ return x.name === 'Sony FX3'; })[0];
  const invOut = invItem && Ea.run('adm', 'checkoutItem', { id: invItem.id, holder: 'staff1', dueBack: '2026-12-20' });
  const invIn = invItem && Ea.run('adm', 'checkinItem', { id: invItem.id });
  check('inventory add, checkout, and checkin succeed',
    invAdd.ok && invItem && invOut.ok && invIn.ok && Ea.dump().inventory.filter(function(x){ return x.id === invItem.id; })[0].status === 'Available');

  const delTo = Ea.run('adm', 'deleteTO', { id: toDaet.id });
  check('deleteTO removes travel order', delTo.ok && !Ea.dump().tos.some(function(t){ return t.id === toDaet.id; }));

  const evMuniOk = Ea.run('adm', 'saveEvent', { title: 'Town Fiesta', date: '2026-12-18', municipality: 'Labo', venue: 'Town Plaza', kind: 'travel' });
  const evMuniRec = Ea.dump().events.filter(function(x){ return x.title === 'Town Fiesta'; })[0];
  check('saveEvent stores municipality, combines venue, and rejects blank Outside Camarines Norte',
    evMuniOk.ok && evMuniRec && evMuniRec.municipality === 'Labo' && /Town Plaza, Labo/.test(evMuniRec.venue) &&
    !Ea.run('adm', 'saveEvent', { title: 'Naga Trip', date: '2026-12-18', municipality: 'Outside Camarines Norte', venue: '', kind: 'travel' }).ok, evMuniRec);

  const sd1 = Ea.run('staff1', 'saveDaily', { date: '2026-12-14', lines: JSON.stringify(['Edited Monday reel']), submit: '1' });
  const sd2 = Ea.run('staff1', 'saveDaily', { date: '2026-12-15', lines: JSON.stringify(['Covered Tuesday briefing']), submit: '1' });
  G.S.accomps = Ea.dump().accomps;
  const wdOut = G.accWeekDaily('staff1', '2026-12-14');
  const mdDaily = G.accMonthDraft('staff1', '2026-12');
  check('saveDaily stores daily notes without marking weekly submitted, and carries into accWeekDaily & accMonthDraft',
    sd1.ok && sd2.ok && !G.accWeek('staff1', '2026-12-14') && wdOut.days === 2 && wdOut.lines.length === 2 &&
    mdDaily.compact.indexOf('Edited Monday reel') >= 0 && mdDaily.compact.indexOf('Covered Tuesday briefing') >= 0, { wdOut: wdOut, mdDaily: mdDaily });

  const cosE = engine({ users: [
    { username: 'adm', name: 'Admin One', role: 'admin', active: true, division: 'd1', empType: 'Regular' },
    { username: 'cos1', name: 'Cos Worker', role: 'staff', active: true, division: 'd1', empType: 'COS' }
  ] });
  cosE.run('adm', 'saveTO', { dateFrom: '2026-12-15', dateTo: '2026-12-15', event: 'Day off', toType: 'dayoff', municipality: 'Daet', destination: 'Daet', names: 'COS WORKER' });
  const cosTo = cosE.dump().tos[0];
  const cosPrep = cosE.run('adm', 'setTOStatus', { id: cosTo.id, status: 'Prepared', tev: 'No' });
  check('setTOStatus skips offset deduction for COS staff on day-off TO',
    cosPrep.ok && cosPrep.data.offsetUsed === 0 && cosE.dump().entries.length === 0, cosPrep);

  check('no unexpected console.error during test run', errs.length === 0, errs);
})();

report();
function report(){
  console.log('');
  fails.forEach(function(f){ console.log('  ✗ ' + f); });
  console.log((fail ? '✗ ' : '✓ ') + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
}
