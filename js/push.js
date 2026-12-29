/* =====================================================================
   Phone alerts that arrive even when the app is closed.
   The app stays on Firebase; a small Cloudflare Worker (push-worker/) keeps each phone's subscription
   and sends the alerts. When someone saves a change, their app works out who now has something new
   (a dispatch, a ready travel order, their turn on a task, a caption sent back) and asks the worker to
   alert those people. Set up: PUSH-SETUP.md. Until config.js has PIO_PUSH.url, nothing here runs.
   ===================================================================== */
function pushCfg(){ var c = window.PIO_PUSH; return c && c.url && c.vapid ? c : null; }
function pushReady(){ return !!(typeof LIVE !== 'undefined' && LIVE && pushCfg() && window.navigator && navigator.serviceWorker && window.PushManager && Fire.idToken && S.me); }
function pushOnHere(){ return !!(S.me && lGet('pio_push_' + S.me.username) === '1'); }
function isIOS(){ return /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function standalone(){ return !!((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone); }

/* what each person should be alerted about, worked out from the shared data */
function pushAlertsFor(u){
  var td = today(), out = [];
  (S.events || []).forEach(function(e){
    if (e.status === 'Cancelled' || (e.dateTo || e.date) < td || !evMine(e, u)) return;
    out.push({ to: u, id: 'asg:' + e.id, title: 'New dispatch', body: e.title + ' · ' + evRelText(e), url: './#calendar' });
  });
  (S.travelOrders || []).forEach(function(t){
    if (t.status === 'Prepared' && (t.dateTo || t.dateFrom) >= td && (t.usernames || []).indexOf(u) >= 0) out.push({ to: u, id: 'to:' + t.id, title: 'Travel order ready', body: t.event, url: './#travel' });
  });
  tasksAll().forEach(function(t){
    if (t.status === 'Done') return; var c = taskCur(t); if (!c) return; var s = c.s, turn = false;
    // the design and the caption can be open together: the alert is for whichever open step is theirs
    c.open.some(function(k){ var x = c.steps[k], ok = false;
      if (c.steps.length === 1) ok = (x.who.length ? x.who : t.assignees || []).indexOf(u) >= 0;
      else if (x.type === 'post') ok = (x.who.length ? x.who.indexOf(u) >= 0 : (t.assignees || []).indexOf(u) >= 0) && divCanPost((userOf(u) || {}).division);
      else if (x.who.length) ok = x.who.indexOf(u) >= 0 && !(x.type === 'proof' && taskWriter(t, k) === u);
      else if (x.type === 'proof') ok = taskWriter(t, k) !== u && skillsOf(u).indexOf('Writer') >= 0;   // open proofreading: the writers
      if (ok){ turn = true; s = x; c = { i: k, s: x, steps: c.steps, open: c.open }; } return ok; });
    if (turn) out.push({ to: u, id: 'turn:' + t.id + ':' + c.i + ':' + (t.sentBack ? t.sentBack.at : ''),
      title: t.sentBack ? 'Sent back to you: ' + s.name : 'Your turn: ' + s.name,
      body: t.title + (t.sentBack ? ' · “' + t.sentBack.note + '”' : t.due ? ' · ' + taskDue(t).txt : ''), url: './#tasks' });
    else if ((t.assignees || []).indexOf(u) >= 0) out.push({ to: u, id: 'new:' + t.id, title: 'New task', body: t.title + ' · you’re on ' + c.steps.filter(function(x){ return x.who.indexOf(u) >= 0; }).map(function(x){ return x.name.toLowerCase(); }).join(', '), url: './#tasks' });
  });
  return out;
}
/* everyone's alerts except mine (I don't alert myself) */
function pushSnap(){ var me = S.me.username, all = []; S.users.forEach(function(u){ if (u.active && u.username !== me) all = all.concat(pushAlertsFor(u.username)); }); return all; }
/* what is new: alerts that weren't there before; "New task" only for people who weren't already alerted about that task */
function pushDiff(before, after){
  var had = {}, task = function(a){ var m = /^(?:turn|new):([^:]+)/.exec(a.id); return m ? a.to + '|task|' + m[1] : ''; };
  before.forEach(function(a){ had[a.to + '|' + a.id] = 1; var k = task(a); if (k) had[k] = 1; });
  return after.filter(function(a){ return !had[a.to + '|' + a.id] && !(/^new:/.test(a.id) && had[task(a)]); });
}

function pushPost(path, body){
  return Fire.idToken().then(function(tok){
    if (!tok) throw new Error('Please sign in again.');
    return fetch(pushCfg().url.replace(/\/$/, '') + path, { method: 'POST', keepalive: true, headers: { 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  }).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if (!r.ok) throw new Error(j.error || 'Phone alerts could not be reached.'); return j; }); });
}
function pushSend(items){ if (items.length) pushPost('/notify', { items: items.slice(0, 60) }).catch(function(){}); }

/* every save: after it lands, alert whoever has something new */
(function(){
  var A = act;
  act = function(){
    var snap = null; try { if (pushReady()) snap = pushSnap(); } catch(e){}
    return A.apply(this, arguments).then(function(r){ try { if (snap) pushSend(pushDiff(snap, pushSnap())); } catch(e){} return r; });
  };
})();

/* a submitted weekly report: the worker skips that person's Friday 4:30 reminder */
(function(){
  var A = act;
  act = function(a, p){
    var r = A.apply(this, arguments);
    if (a === 'saveWeekly' && p && p.submit && p.week && pushCfg() && typeof LIVE !== 'undefined' && LIVE)
      r.then(function(){ return pushPost('/weekdone', { week: p.week }); }).catch(function(){});
    return r;
  };
})();
/* the "You're up to date" card asks people without phone alerts on this device to turn them on */
function pushAskHtml(){
  if (!pushReady() || typeof Notification === 'undefined') return '';
  if (pushOnHere() && Notification.permission === 'granted') return '';
  var t = '<b>' + ic('bell') + 'Turn on phone alerts</b><span>Get the Friday 4:30 PM accomplishment report reminder, new dispatches and your turn on tasks, even when the app is closed.</span>';
  if (isIOS() && !standalone()) return '<div class="upd-ask">' + t + '<span>On iPhone, add PIO Overwatch to your Home Screen first (Share, then Add to Home Screen) and open it from there.</span></div>';
  var btn = '<button type="button" class="btn btn-primary btn-sm" data-act="notifOn">' + ic('bell') + 'Turn on notifications</button>';
  if (Notification.permission === 'denied') return '<div class="upd-ask">' + t + btn + '<span class="upd-ask-n">If nothing happens, notifications are blocked for this site. Allow them in your browser’s site settings, then tap again.</span></div>';
  return '<div class="upd-ask">' + t + btn + '</div>';
}
/* turning alerts on and off on this device */
function u8(b64){ var s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4)), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
function sameKey(a, b){
  if (!a || !b) return false;
  var x = new Uint8Array(a); if (x.length !== b.length) return false;
  for (var i = 0; i < x.length; i++) if (x[i] !== b[i]) return false;
  return true;
}
function pushReg(){
  return navigator.serviceWorker.getRegistration().then(function(r){ return r || navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); })
    .then(function(){ return Promise.race([navigator.serviceWorker.ready, new Promise(function(_, rej){ setTimeout(function(){ rej(new Error('Service worker is not ready yet. Reload and try again.')); }, 5000); })]); });
}
function pushOn(force){
  var wantKey = u8(pushCfg().vapid);
  return pushReg().then(function(reg){
    return reg.pushManager.getSubscription().then(function(s){
      if (s && s.options && s.options.applicationServerKey && !sameKey(s.options.applicationServerKey, wantKey)){
        return s.unsubscribe().catch(function(){}).then(function(){ return null; });
      }
      return s;
    }).then(function(s){ return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: wantKey }); });
  }).then(function(sub){
    var j = sub.toJSON(), key = 'pio_push_sync_' + S.me.username, prev = lGet(key) || '';
    var parts = prev.split('|'), same = parts[0] === j.endpoint && (Date.now() - (+parts[1] || 0)) < 86400000;
    if (!force && same) return;
    return pushPost('/subscribe', { sub: j }).then(function(){ lSet(key, j.endpoint + '|' + Date.now()); });
  }).then(function(){ lSet('pio_push_' + S.me.username, '1'); });
}
function pushOff(){
  var un = S.me && S.me.username;
  if (un){ lSet('pio_push_' + un, null); lSet('pio_push_sync_' + un, null); }
  return navigator.serviceWorker.getRegistration().then(function(reg){ return reg ? reg.pushManager.getSubscription() : null; })
    .then(function(s){ if (!s) return; return pushPost('/unsubscribe', { endpoint: s.endpoint }).catch(function(){}).then(function(){ return s.unsubscribe(); }); });
}
function pushReset(){ _pushFresh = false; }
/* the bell's "Turn on/off device notifications" also turns phone alerts on/off */
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act="notifOn"],[data-act="notifOff"],[data-act="pushTest"]'); if (!t || !pushReady()) return;
  var a = t.dataset.act;
  if (a === 'notifOff'){ pushOff().then(function(){ if (document.querySelector('#modal .push-st')) notifModal(); }).catch(function(){}); return; }
  if (a === 'pushTest'){ busy(t, pushPost('/notify', { test: true, items: [{ to: S.me.username, id: 'test:' + Date.now(), title: 'PIO Overwatch', body: 'Phone alerts work on this device.', url: './#tasks' }] }).then(function(j){
    if (j.sent) return toast('Test alert sent. It should pop up in a moment.');
    return pushOn(true).then(function(){ toast('Re-registered this device. Tap Send a test alert again.'); });
  })); return; }
  Promise.resolve(Notification.requestPermission()).then(function(p){
    if (p !== 'granted') return;
    return pushOn(true).then(function(){ toast('Phone alerts are on for this device.'); if (document.querySelector('#modal .push-st')) notifModal(); });
  }).catch(function(e){ toast(e.message || 'Phone alerts could not be turned on.'); if (document.querySelector('#modal .push-st')) notifModal(); });
});
/* the bell window says whether phone alerts are on, with a test, and the iPhone tip */
(function(){
  var N = notifModal;
  notifModal = function(){
    N.apply(this, arguments);
    if (arguments[0] === 'list') return;   // only the list was swapped; the status card is already there
    if (!pushCfg() || typeof LIVE === 'undefined' || !LIVE) return;
    var box = document.querySelector('#modal .panel-b'); if (!box) return;
    var on = pushOnHere() && typeof Notification !== 'undefined' && Notification.permission === 'granted', html;
    if (isIOS() && !standalone()) html = '<b>' + ic('bell') + 'Phone alerts on iPhone</b><span>Add PIO Overwatch to your Home Screen first (Share, then Add to Home Screen), open it from there, then turn on notifications.</span>';
    else if (!window.PushManager || !navigator.serviceWorker) html = '<b>' + ic('bell') + 'Phone alerts</b><span>This browser can’t get alerts when the app is closed.</span>';
    else if (on) html = '<b>' + ic('bell') + 'Phone alerts are on</b><span>You’ll get new dispatches, ready travel orders and your turn on tasks, even when the app is closed.</span><button type="button" class="btn btn-sm btn-ghost" data-act="pushTest">Send a test alert</button>';
    else html = '<b>' + ic('bell') + 'Phone alerts are off</b><span>Turn on notifications below to get dispatches and your turn on tasks even when the app is closed.</span>';
    var el = document.createElement('div'); el.className = 'push-st' + (on ? ' on' : ''); el.innerHTML = html;
    var anchor = box.querySelector('.dsec'); if (anchor) box.insertBefore(el, anchor.nextSibling); else box.appendChild(el);
  };
})();
/* keep this device's subscription fresh once per visit (phones sometimes renew it) */
var _pushFresh = false;
(function(){ var R = render; render = function(){ R.apply(this, arguments); if (!_pushFresh && S.me && pushReady() && pushOnHere() && typeof Notification !== 'undefined' && Notification.permission === 'granted'){ _pushFresh = true; pushOn().catch(function(){}); } }; })();
