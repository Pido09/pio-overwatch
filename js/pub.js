/* =====================================================================
   Bantayog Publication: pick the news for each issue.
   An issue covers a date range and moves Collecting → Voting → Final.
   Articles come from the PIO Facebook Page: the monthly export file from Meta Business Suite (uploaded here),
   the optional read-only scan (push-worker/fb.js), or a pasted post link.
   Editorial board members (chosen by an admin) add articles and score
   each one from 1 to 5; the app averages the scores. The Bantayog division leader or an admin picks what
   goes in and locks the final lineup, which prints for layout.
   ===================================================================== */
var PUB_STAGES = [['collect', 'Collecting'], ['vote', 'Voting'], ['final', 'Final lineup']];

/* ---------- Facebook's monthly export (Meta Business Suite → Insights → Content → Export data, CSV) ---------- */
/* a CSV reader that copes with quotes, commas and line breaks inside a post's text */
function parseCsv(txt){
  var rows = [], row = [], cell = '', q = false, s = String(txt || '').replace(/^﻿/, '');
  for (var i = 0; i < s.length; i++){
    var c = s[i];
    if (q){ if (c === '"'){ if (s[i + 1] === '"'){ cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true;
    else if (c === ','){ row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r'){ if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length){ row.push(cell); rows.push(row); }
  return rows.filter(function(r){ return r.some(function(x){ return String(x).trim(); }); });
}
/* the date a post went up, as YYYY-MM-DD: "2026-11-28T09:30:00+0800", "11/28/2026 09:30" (US order, as Meta exports) */
function fbDay(v){
  var s = String(v || '').trim(), m;
  if (/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d\d:?\d\d)$/i.test(s)){
    var ms = Date.parse(s);
    if (!isNaN(ms)) return new Date(ms + 8 * 3600 * 1000).toISOString().slice(0, 10);
  }
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s))) return m[3] + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2);
  var t = Date.parse(s); return isNaN(t) ? '' : ymd(new Date(t));
}
/* the posts in an export file: finds the text, date, link and id columns even if Meta renames them a little */
function fbExportRows(txt){
  var rows = parseCsv(txt); if (rows.length < 2) return [];
  var head = rows[0].map(function(h){ return String(h).trim().toLowerCase(); });
  var col = function(names){ for (var i = 0; i < names.length; i++){ var k = head.indexOf(names[i]); if (k >= 0) return k; } for (var j = 0; j < head.length; j++) if (names.some(function(n){ return head[j].indexOf(n) >= 0; })) return j; return -1; };
  var cText = col(['description', 'message', 'post message', 'caption', 'text']), cTitle = col(['title']), cDate = col(['publish time', 'published', 'created time', 'date']), cLink = col(['permalink', 'link', 'url']), cId = col(['post id', 'id']);
  if (cText < 0 && cTitle < 0 && cLink < 0) return [];
  var seen = {}, out = [];
  rows.slice(1).forEach(function(r){
    var text = String((cText >= 0 ? r[cText] : '') || (cTitle >= 0 ? r[cTitle] : '') || '').trim(), link = String(cLink >= 0 ? r[cLink] || '' : '').trim();
    var id = String(cId >= 0 ? r[cId] || '' : '').replace(/[^0-9_]/g, '') || (/(\d{6,})\/?(?:\?|$)/.exec(link) || [])[1] || '';
    if (!text && !link) return;
    var key = id || link || text.slice(0, 80); if (seen[key]) return; seen[key] = 1;   // one row per post
    out.push({ id: id, text: text, day: fbDay(cDate >= 0 ? r[cDate] : ''), link: /^https?:\/\//i.test(link) ? link : '' });
  });
  return out;
}
/* ---------- which posts are full articles worth compiling ----------
   A Bantayog article has an ALL CAPS headline and at least three real paragraphs.
   Left out: shared posts (no text of their own), Verse of the Day, captions with a Sentence case first line,
   and short posts of two paragraphs or less (announcements, reminders). */
var PUB_NOT_NEWS = /verse of the day|bible verse|daily verse|word of the day|quote of the day/i;
var PUB_WHY = { shared: 'shared posts', verse: 'Verse of the Day', headline: 'captions without an ALL CAPS headline', short: 'posts of two paragraphs or less' };
function capsHeadline(h){
  var L = String(h || '').replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, ''); if (L.length < 6) return false;
  return L.replace(/[^A-ZÀ-ÖØ-Þ]/g, '').length / L.length >= 0.8;
}
function bodyParas(text){
  // the lines after the headline that read like paragraphs (not hashtags, credits or one-word lines)
  return String(text || '').split(/\n+/).map(function(l){ return l.trim(); }).filter(Boolean).slice(1)
    .filter(function(l){ return l.length >= 40 && !/^(#\S+[\s,]*)+$/.test(l) && !/^(photo|photos|video|layout|text|words)\s*(by|:)/i.test(l); });
}
/* '' when the post is a full article, otherwise why not (a key of PUB_WHY). cut = the text was shortened when saved */
function fbArticleWhy(text, cut){
  // Facebook headlines are often in bold Unicode letters (𝐋𝐈𝐊𝐄 𝐓𝐇𝐈𝐒): read them as plain letters
  var t = String(text || '').normalize('NFKC').replace(/[​-‏﻿]/g, '').trim();
  if (!t || /^(facebook|photo) post$/i.test(t) || / updated (their|his|her) (status|cover photo|profile picture)\.?$/i.test(fbTitle(t))) return 'shared';
  if (PUB_NOT_NEWS.test(t.slice(0, 400))) return 'verse';
  if (!capsHeadline(fbTitle(t))) return 'headline';
  var paras = bodyParas(t), words = paras.join(' ').split(/\s+/).filter(Boolean).length;
  // (a text that was cut short when saved is long by definition, so only its paragraphs are counted)
  if ((!cut && words < 100) || (paras.length < 3 && !(cut && paras.length >= 2))) return 'short';
  return '';
}
/* the same check for a post already in an issue (only posts that came from Facebook are judged) */
function pubItemWhy(it){
  if (!it || !it.fbId) return '';
  var sum = String(it.summary || '');
  if (/^(facebook|photo) post$/i.test(it.title) && !sum) return 'shared';
  var hd = pubHead(it);
  return fbArticleWhy(hd.head + '\n\n' + hd.rest, sum.length >= 590);
}
/* add an export's posts: each goes to its month's issue (opened if needed); posts already there are left alone.
   prog(done, total, title) is told how far along it is. */
function pubImportFile(file, prog){
  prog = prog || function(){};
  return file.text().then(function(txt){
    var all = fbExportRows(txt);
    if (!all.length) throw new Error('This file doesn’t look like a Facebook export (no post text or link). In Meta Business Suite use Insights, then Content, then Export data, as CSV.');
    var res = { added: 0, already: 0, locked: 0, nodate: 0, months: {}, left: {}, leftN: 0 };
    var shorts = [], held = {}; res.held = 0;
    var posts = all.filter(function(p){ var why = fbArticleWhy(p.text); if (why === 'short') shorts.push(p); else if (why){ res.left[why] = (res.left[why] || 0) + 1; res.leftN++; } return !why; });
    // short posts that tell part of a story another post tells are kept "for compilation"; the rest stay out
    var wOf = function(p){ if (!p._w){ var sp = fbSplit(p.text); p._w = pubWordsOf(sp.head, sp.rest); } return p._w; };
    var pool = posts.concat(shorts);
    shorts.forEach(function(p){
      if (pool.some(function(q){ return q !== p && pubNear(p.day, q.day) && pubRelScore(wOf(p), wOf(q)) >= PUB_REL; })){ held[p.id] = 1; res.held++; posts.push(p); }
      else { res.left.short = (res.left.short || 0) + 1; res.leftN++; }
    });
    var total = posts.length, done = 0; prog(0, total, '');
    var byMonth = {}; posts.forEach(function(p){ if (!p.day){ res.nodate++; return; } (byMonth[p.day.slice(0, 7)] = byMonth[p.day.slice(0, 7)] || []).push(p); });
    return Object.keys(byMonth).sort().reduce(function(chain, ym){ return chain.then(function(){
      return call('ensurePubMonth', { ym: ym }).catch(function(){}).then(function(){
        var iss = pubIssues().filter(function(x){ return x.id === 'm' + ym; })[0] || pubIssues().filter(function(x){ return x.from <= ym + '-01' && x.to >= ym + '-28'; })[0];
        if (!iss){ res.locked += byMonth[ym].length; done += byMonth[ym].length; prog(done, total, ''); return; }
        res.months[iss.title] = 0;
        return byMonth[ym].sort(function(a, b){ return a.day < b.day ? -1 : 1; }).reduce(function(c2, p){ return c2.then(function(){
          var sp = fbSplit(p.text), title = sp.head || 'Facebook post';
          return call('savePubItem', { issueId: iss.id, title: title, link: p.link, postedOn: p.day, summary: sp.rest.slice(0, 1200), fbId: p.id, hold: held[p.id] ? 'comp' : '' })
            .then(function(){ res.added++; res.months[iss.title]++; }, function(e){ if (/already/i.test(e.message)) res.already++; else res.locked++; })
            .then(function(){ done++; prog(done, total, title); });
        }); }, Promise.resolve());
      });
    }); }, Promise.resolve()).then(function(){ return res; });
  });
}
function isBantayog(div){ var d = divOf(div); return !!(d && /bantayog/i.test(d.name + ' ' + (d.short || ''))); }
function pubMgr(){ return isAdmin() || (S.me && S.me.role === 'scheduler' && isBantayog(S.me.division)); }
function onBoard(u){ var x = userOf(u || S.me.username) || (u ? null : S.me); return !!(x && x.board === true); }
function pubCanSee(){ return !!S.me && (pubMgr() || onBoard()); }
function pubAvg(votes){ if (!votes || !votes.length) return null; return Math.round(votes.reduce(function(s, v){ return s + v.score; }, 0) / votes.length * 100) / 100; }
function pubIssues(){ return (S.pubs || []).filter(function(x){ return !x._del; }).sort(function(a, b){ return a.from < b.from ? 1 : -1; }); }
/* the articles of an issue; posts compiled into another article are part of it, not rows of their own */
function pubItemsOf(id){ var all = (S.pubItems || []).filter(function(x){ return !x._del && !x.skip && x.issueId === id; }), live = {}; all.forEach(function(x){ live[x.id] = 1; });
  return all.filter(function(x){ return !(x.compileInto && live[x.compileInto]); }); }
function pubKidsOf(lead){ return (S.pubItems || []).filter(function(x){ return !x._del && !x.skip && x.compileInto === lead; }).sort(function(a, b){ return (a.postedOn || '') < (b.postedOn || '') ? -1 : 1; }); }
function pubSkippedOf(id){ return (S.pubItems || []).filter(function(x){ return !x._del && x.skip && x.hold !== 'comp' && x.issueId === id; }); }
function pubHeldOf(id){ return (S.pubItems || []).filter(function(x){ return !x._del && x.skip && x.hold === 'comp' && x.issueId === id; }); }

/* ---------- related posts: same story, told in more than one post ----------
   Words of four letters or more, without the ones every PIO post has. Headline words count double. */
var PUB_STOP = /^(THE|THAT|THIS|THESE|THOSE|WITH|FROM|INTO|ONTO|THEIR|THEY|THEM|WERE|BEEN|HAVE|WILL|WOULD|SHALL|ALSO|ABOUT|AFTER|BEFORE|DURING|OVER|UNDER|THROUGH|AMONG|EACH|MORE|MOST|SOME|SUCH|ONLY|OTHER|WHICH|WHERE|WHEN|WHILE|THAN|THEN|THERE|HERE|YEAR|DAYS|TODAY|PARA|SANG|ITONG|NANG|KUNG|HINDI|KANILANG|KANYANG|AYON|SILA|NITO|DITO|DOON|ISANG|NAMAN|LAMANG|LANG|PERO|DAHIL|KAYA|BILANG|MULA|HANGGANG|NGAYONG|ARAW|TAON|BUWAN|CAMARINES|NORTE|NORTENO|NORTENOS|PROVINCE|PROVINCIAL|GOVERNMENT|GOVERNOR|GOV|PAMAHALAANG|PAMAHALAAN|PANLALAWIGAN|LALAWIGAN|BAYAN|OFFICE|DAET|PROGRAM|PROGRAMA|ACTIVITY|AKTIBIDAD|INFORMATION|PUBLIC|BANTAYOG|PHOTO|PHOTOS|VIDEO)$/;
function pubWordsOf(head, rest){
  var f = function(t){ var o = {}; (nameKey(t).match(/[A-Z0-9]{4,}/g) || []).forEach(function(w){ if (!PUB_STOP.test(w) && !/^\d{4}$/.test(w)) o[w] = 1; }); return o; };
  return { h: f(head), b: f(String(rest || '').slice(0, 600)) };
}
/* share of words the two headlines have in common, plus the same for the two texts (0 to 2) */
function pubRelScore(a, b){
  var j = function(x, y){ var i = 0, u = 0, k; for (k in x){ u++; if (y[k]) i++; } for (k in y) if (!x[k]) u++; return u ? i / u : 0; };
  return j(a.h, b.h) + j(a.b, b.b);
}
function pubWordsIt(it){ var hd = pubHead(it); return pubWordsOf(hd.head, hd.rest); }
function pubNear(d1, d2){ return !d1 || !d2 || Math.abs(dayDiff(d1, d2)) <= 10; }
/* how related two articles look: 0 (not) to 2 (the same); 0.3 or more reads as "looks related" */
function pubRel(a, b){ return pubNear(a.postedOn, b.postedOn) ? pubRelScore(pubWordsIt(a), pubWordsIt(b)) : 0; }
var PUB_REL = 0.3;

/* ---------- the Facebook Page: new posts in an issue's dates are added while it is collecting ---------- */
function fbOn(){ return typeof pushCfg === 'function' && !!pushCfg() && typeof LIVE !== 'undefined' && LIVE; }
function fbTitle(msg){ return fbSplit(msg).head; }
/* split a post into its headline and the article: the headline is the first line, plus the ALL CAPS lines right
   under it (a long headline often wraps onto two or three lines). Bold Facebook letters become plain letters. */
function fbSplit(msg){
  var lines = String(msg || '').normalize('NFKC').replace(/[​-‏﻿]/g, '').replace(/\r/g, '').split('\n').map(function(l){ return l.trim(); });
  while (lines.length && !lines[0]) lines.shift();
  if (!lines.length) return { head: '', rest: '' };
  var head = lines.shift();
  if (capsHeadline(head)) while (lines.length && lines[0] && capsHeadline(lines[0]) && lines[0].length < 160 && head.length + lines[0].length < 300) head += ' ' + lines.shift();
  if (head.length > 300) head = head.slice(0, 297).replace(/\s+\S*$/, '') + '…';
  return { head: head, rest: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}
/* what a card shows: posts saved before v108 had long (bold) headlines cut at "…", with the rest of the
   headline at the start of the summary. Put them back together, then split again. */
function pubHead(it){
  var t = String(it.title || ''), s = String(it.summary || '');
  if (!it.fbId) return { head: t, rest: s };
  var sp = fbSplit(/…$/.test(t) && s ? t.slice(0, -1) + ' ' + s : t + '\n' + s);
  return sp.head ? sp : { head: t, rest: s };
}
function pubFbSync(iss, fresh){
  if (!fbOn() || !iss || iss.stage !== 'collect' || !(pubMgr() || onBoard())) return Promise.resolve();
  S.fbState = S.fbState || {}; var st = S.fbState[iss.id] = S.fbState[iss.id] || {};
  if (st.busy || (!fresh && st.at && Date.now() - st.at < 10 * 60 * 1000)) return Promise.resolve();
  if (!fresh && +(lGet('pio_fb_off') || 0) > Date.now() - 6 * 3600 * 1000) return Promise.resolve();   // not connected: ask again in a few hours
  st.busy = true; st.err = '';
  return pushPost('/fbposts', { from: iss.from, to: iss.to, fresh: !!fresh }).then(function(r){
    var have = {}; (S.pubItems || []).forEach(function(x){ if (x.issueId === iss.id && x.fbId) have[x.fbId] = 1; });   // skipped ones count too
    var add = (r.posts || []).filter(function(p){ return !have[p.id] && !fbArticleWhy(p.message); }).sort(function(a, b){ return a.at < b.at ? -1 : 1; }).slice(0, 40);
    st.checkedAt = r.checkedAt || Date.now(); st.page = r.page || '';
    // one at a time, then a single redraw
    return add.reduce(function(chain, p){ return chain.then(function(){
      var sp = fbSplit(p.message), title = sp.head || 'Photo post';
      return call('savePubItem', { issueId: iss.id, title: title, link: p.link, postedOn: p.day, summary: sp.rest.slice(0, 1200), fbId: p.id, image: p.image }).catch(function(){});
    }); }, Promise.resolve()).then(function(){ st.added = add.length; if (add.length) toast(add.length + (add.length === 1 ? ' new post' : ' new posts') + ' added from Facebook'); });
  }).catch(function(e){ st.err = e.message || 'Facebook could not be read.'; if (/not connected/i.test(st.err)) lSet('pio_fb_off', String(Date.now())); }).then(function(){ st.busy = false; st.at = Date.now(); if (S.view === 'pub') render(); });
}
function pubFbLine(iss){
  var el = document.getElementById('pbFb'); if (!el || !iss) return;
  el.outerHTML = pubFbHtml(iss);
}
function pubFbHtml(iss){
  if (!fbOn() || !(pubMgr() || onBoard())) return '';
  var st = (S.fbState || {})[iss.id] || {}, txt;
  if (/not connected/i.test(st.err || '') || (!st.checkedAt && !st.busy)) return '<span id="pbFb" hidden></span>';   // the optional connection isn't set up: say nothing
  if (st.busy) txt = '<span class="spin" aria-hidden="true"></span>Checking Facebook…';
  else if (st.err) txt = ic('flag') + esc(/not connected/i.test(st.err) ? 'Facebook isn’t connected yet' : st.err);
  else if (st.checkedAt) txt = ic('news') + 'Facebook checked ' + esc(agoText(st.checkedAt));
  else txt = ic('news') + (iss.stage === 'collect' ? 'Facebook posts are added while collecting' : 'Facebook posts are added while collecting');
  return '<span id="pbFb" class="pb-fb' + (st.err ? ' err' : '') + '">' + txt + (iss.stage === 'collect' && !st.busy ? '<button type="button" class="lnk" data-act="pubFb">Check now</button>' : '') + '</span>';
}
function agoText(t){ var m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 60 * 24 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; }
function pubVotesOf(itemId){ return (S.pubVotes || []).filter(function(v){ return !v._del && v.itemId === itemId; }); }
function pubBoard(){ return S.users.filter(function(u){ return u.active && u.board === true; }).sort(byDiv); }
function pubCur(){ var L = pubIssues(), cur = 'm' + today().slice(0, 7); return L.filter(function(x){ return x.id === S.pubSel; })[0] || L.filter(function(x){ return x.id === cur; })[0] || L[0] || null; }
/* Monthly, by itself: this month's issue is opened the first time the leader or a board member visits,
   and a monthly issue whose month is over moves to voting. Runs once per visit. */
function pubMonthly(){
  if (S._pubMonthly || !(pubMgr() || onBoard())) return Promise.resolve(false);
  S._pubMonthly = true;
  var ym = today().slice(0, 7), jobs = [], changed = false;
  if (!pubIssues().some(function(x){ return x.id === 'm' + ym || (x.from === ym + '-01' && x.to === ymd(new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0))); })) jobs.push(['ensurePubMonth', { ym: ym }]);
  pubIssues().forEach(function(x){ if (x.auto && x.stage === 'collect' && today() > x.to) jobs.push(['pubAutoVote', { id: x.id }]); });
  return jobs.reduce(function(chain, j){ return chain.then(function(){ return call(j[0], j[1]).then(function(){ changed = true; }).catch(function(){}); }); }, Promise.resolve())
    .then(function(){ if (changed && S.view === 'pub') render(); return changed; });
}
/* scoring: five numbered buttons; the one you pick turns green, the rest go grey, and a word says what it means */
var PUB_WORDS = ['', 'Leave it out', 'Not quite', 'Could work', 'Strong one', 'Must run!'];
function starRow(itemId, mine, can){
  return '<span class="pb-score' + (mine ? ' has s' + mine : '') + '" role="group" aria-label="Your score, 1 to 5">' + [1, 2, 3, 4, 5].map(function(n){
    return '<button type="button" class="pb-sc' + (mine === n ? ' on' : '') + '" ' + (can ? 'data-act="pubScore" data-id="' + esc(itemId) + '" data-s="' + n + '"' : 'disabled') + ' aria-pressed="' + (mine === n) + '" aria-label="' + n + ': ' + PUB_WORDS[n] + (mine === n ? ' (tap again to clear)' : '') + '">' + n + '</button>'; }).join('') +
    '<span class="pb-word" aria-live="polite">' + (mine ? PUB_WORDS[mine] : 'Tap a score') + '</span></span>';
}
/* a little burst of dots from a button (for a 5, and when you finish scoring) */
function pubBurst(el, many){
  if (!el || lessMotion()) return;
  var r = el.getBoundingClientRect(), n = many ? 26 : 10, box = document.createElement('div'); box.className = 'pb-burst'; box.style.left = (r.left + r.width / 2) + 'px'; box.style.top = (r.top + r.height / 2) + 'px'; document.body.appendChild(box);
  for (var i = 0; i < n; i++){
    var d = document.createElement('i'), ang = (Math.PI * 2 * i / n) + Math.random() * .5, dist = (many ? 70 : 34) + Math.random() * (many ? 70 : 22);
    d.style.background = ['var(--brand)', 'var(--sun)', '#5ec08a', '#ffd25e'][i % 4]; box.appendChild(d);
    d.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(ang) * dist + 'px),calc(-50% + ' + Math.sin(ang) * dist + 'px)) scale(.3)', opacity: 0 }], { duration: 520 + Math.random() * 260, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
  }
  setTimeout(function(){ box.remove(); }, 900);
}

/* ---------- the page ---------- */
function viewPub(){
  var mgr = pubMgr(), board = onBoard(), me = S.me.username, iss = pubCur(), all = pubIssues();
  if (!S._pubMonthly) setTimeout(pubMonthly, 0);   // this month's issue opens by itself
  var actions = (mgr || board ? '<button class="btn btn-sun" data-act="pubUpload" data-tip="Meta Business Suite: Insights, then Content, then Export data (CSV)">' + ic('upload') + 'Upload Facebook export</button>' : '') +
    (mgr ? '<button class="btn btn-glass" data-act="pubNew">' + ic('plus') + 'New issue</button>' : '') + (isAdmin() ? '<button class="btn btn-glass" data-act="pubBoardEdit">' + ic('users') + 'Editorial board</button>' : '');
  if (!iss) return { eyebrow: 'Bantayog Publication', title: 'Publication', sub: 'Pick the news for each issue of the Bantayog Publication.', actions: actions,
    body: '<div class="grid"><section class="panel span-12">' + empty('edit', 'No issues yet', mgr ? 'Start an issue for the dates it covers. Board members then add articles and score them.' : 'When the Bantayog leader starts an issue, its articles show up here for scoring.', mgr ? '<button class="btn btn-primary" data-act="pubNew">' + ic('plus') + 'New issue</button>' : '') + '</section></div>' };
  var items = pubItemsOf(iss.id), stage = iss.stage, si = PUB_STAGES.map(function(x){ return x[0]; }).indexOf(stage);
  setTimeout(function(){ pubFbSync(iss); }, 0);   // bring in new Facebook posts (at most every 10 minutes per visit)
  var rows = items.map(function(it){ var v = pubVotesOf(it.id), mine = v.filter(function(x){ return x.username === me; })[0]; return { it: it, v: v, avg: pubAvg(v), mine: mine ? mine.score : 0 }; });
  // order: while collecting and voting, by the day it was posted, and it never moves as people score.
  // "Top scores" sorts by average once, when tapped, then stays put until tapped again. The final list goes by average.
  var byDay = function(a, b){ return ((a.it.postedOn || '9') < (b.it.postedOn || '9') ? -1 : (a.it.postedOn || '9') > (b.it.postedOn || '9') ? 1 : 0) || (a.it.id < b.it.id ? -1 : 1); };
  var byAvg = function(a, b){ return ((b.avg || 0) - (a.avg || 0)) || (b.v.length - a.v.length) || byDay(a, b); };
  var ord = S.pubOrder && S.pubOrder.issue === iss.id && stage === 'vote' ? S.pubOrder : null;
  if (stage === 'final') rows.sort(byAvg);
  else if (ord){ var pos = {}; ord.ids.forEach(function(id, i){ pos[id] = i; }); rows.sort(function(a, b){ var pa = a.it.id in pos ? pos[a.it.id] : 1e6, pb = b.it.id in pos ? pos[b.it.id] : 1e6; return (pa - pb) || byDay(a, b); }); }
  else rows.sort(byDay);
  var sortBar = stage === 'vote' && mgr && rows.length > 1 ? '<div class="pb-sort no-print" role="group" aria-label="Order"><span>Order</span><button type="button" class="chip" data-act="pubSort" data-s="day" aria-pressed="' + !ord + '">' + ic('cal') + 'Date posted</button><button type="button" class="chip" data-act="pubSort" data-s="top" aria-pressed="' + !!ord + '" data-tip="Sorts by the average now; it stays put while people keep scoring. Tap again to update.">' + ic('star') + 'Top scores</button></div>' : '';
  var brd = pubBoard(), scoredAll = brd.filter(function(u){ return items.length && items.every(function(it){ return pubVotesOf(it.id).some(function(v){ return v.username === u.username; }); }); }).length;
  var myCount = rows.filter(function(r){ return r.mine; }).length;
  // issue switcher
  var chips = all.length > 1 ? '<div class="tk-scope pb-issues" role="group" aria-label="Issues">' + all.map(function(x){ return '<button type="button" class="chip" data-act="pubSel" data-id="' + esc(x.id) + '" aria-pressed="' + (x.id === iss.id) + '">' + esc(x.title) + '</button>'; }).join('') + '</div>' : '';
  // where the issue is
  var stepper = '<ol class="pb-steps">' + PUB_STAGES.map(function(x, i){ return '<li class="' + (i < si ? 'done' : i === si ? 'cur' : '') + '"><span class="pb-dot">' + (i < si ? ic('tick') : i + 1) + '</span>' + x[1] + '</li>'; }).join('') + '</ol>';
  var ctrl = !mgr ? '' : stage === 'collect' ? '<button class="btn btn-primary" data-act="pubStage" data-s="vote"' + (items.length ? '' : ' disabled') + '>' + ic('star') + 'Open voting</button>'
    : stage === 'vote' ? '<button class="btn btn-ghost" data-act="pubStage" data-s="collect">' + ic('left') + 'Back to collecting</button>' + (items.some(function(x){ return x.pick !== 'in'; }) && !S.pubJob ? '<button class="btn btn-ghost" data-act="pubInAll" data-tip="Put every article in the lineup; take some out after">' + ic('tick') + 'In all</button>' : '') + (function(){ var ready = !brd.length || scoredAll === brd.length;
        return '<button class="btn ' + (ready ? 'btn-primary' : 'btn-ghost') + '" data-act="pubStage" data-s="final"' + (ready ? '' : ' data-wait="' + scoredAll + ' of ' + brd.length + '" data-tip="' + scoredAll + ' of ' + brd.length + ' board members have finished scoring"') + '>' + ic('tick') + 'Lock final lineup</button>'; })()
    : '<button class="btn btn-ghost" data-act="pubStage" data-s="vote">' + ic('edit') + 'Reopen</button><button class="btn btn-primary" data-act="print">' + ic('print') + 'Print lineup</button>';
  var addBtn = (mgr || board) && stage !== 'final' ? '<button class="btn btn-sm btn-primary" data-act="pubAdd">' + ic('plus') + 'Add article</button>' : '';
  var info = '<div class="pb-head">' + stepper + '<div class="row-btns">' + ctrl + '</div></div>' +
    '<div class="pb-meta"><span>' + ic('cal') + esc(fRange(iss.from, iss.to, { month: 'short', day: 'numeric', year: 'numeric' })) + '</span>' + (iss.due && stage === 'vote' ? '<span>' + ic('clock') + 'Scoring closes ' + esc(fDate(iss.due, { weekday: 'short', month: 'short', day: 'numeric' })) + '</span>' : '') +
      '<span>' + ic('list') + items.length + (items.length === 1 ? ' article' : ' articles') + '</span>' +
      (iss.auto ? '<span data-tip="' + esc(stage === 'collect' ? 'Posts from this month collect here, and voting opens by itself when the month ends.' : stage === 'vote' && iss.autoVoted ? 'The month has ended, so voting opened by itself. The Bantayog leader locks the final lineup.' : 'Made by itself for the month.') + '">' + ic('month') + 'Monthly issue</span>' : '') +
      (items.length ? (function(){ var any = items.some(function(x){ return (S.pubOpen || {})[x.id]; }); return '<button type="button" class="pb-all no-print" data-act="pubOpenAll">' + ic(any ? 'up' : 'down') + (any ? 'Headlines only' : 'Show all text') + '</button>'; })() : '') +
      '<span class="pb-board" data-tip="' + esc(brd.length ? 'Editorial board\n' + brd.map(function(u){ return u.name; }).join('\n') : 'No editorial board yet') + '">' + ic('users') + '<span class="tk-faces">' + faces(brd.map(function(u){ return u.username; }), 24, 3) + '</span>' + (stage === 'vote' && brd.length ? scoredAll + ' of ' + brd.length + ' done scoring' : brd.length + ' on the board') + '</span>' + pubFbHtml(iss) + (mgr || isAdmin() ? '<button type="button" class="pb-all no-print" data-act="pubEdit" data-id="' + esc(iss.id) + '">' + ic('edit') + 'Issue details</button>' : '') + '</div>' +
    (iss.note ? '<p class="hint" style="margin:8px 0 0">' + esc(iss.note) + '</p>' : '') +
    // Facebook posts already here that aren't full articles: one tap sets them all aside
    (S.pubJob && S.pubJob.issue === iss.id ? pubJobHtml() : '') +
    (function(){ if (S.pubJob || stage === 'final' || !(mgr || board)) return ''; return pubTwinHtml(items); })() +
    (function(){ if (S.pubJob || stage === 'final' || !(mgr || board) || (stage === 'vote' && board)) return ''; return pubTidyHtml(items); })() +
    (stage === 'vote' && board ? '<div class="pb-mine" id="pbMine"><b>' + myCount + ' of ' + items.length + '</b> scored by you' + (myCount < items.length ? '. Tap a number: 1 leave it out, 5 must run.' : '. All done, thank you!') + '<span class="pb-bar"><i style="width:' + (items.length ? Math.round(myCount / items.length * 100) : 0) + '%"></i></span>' + (S.pubJob ? '' : pubTidyHtml(items, true)) + '</div>' : '') +
    // the lineup is done: offer to clear it out so the next uploads have room
    (stage === 'final' && (mgr || isAdmin()) ? '<div class="pb-done no-print"><span>' + ic('tick') + '<b>This issue is done.</b> Once the lineup is printed or laid out, delete the issue and its ' + (items.length + pubSkippedOf(iss.id).length) + ' posts to make room for new uploads.</span><button type="button" class="btn btn-sm btn-danger" data-act="pubDelIssue" data-id="' + esc(iss.id) + '">' + ic('trash') + 'Delete issue</button></div>' : '') +
    (!board && !mgr ? '<p class="hint">Only editorial board members score articles.</p>' : '');
  var card = function(r, n){
    var it = r.it, hd = pubHead(it), open = !!(S.pubOpen || {})[it.id], showAvg = mgr || r.mine || stage === 'final', who = userOf(it.addedBy);
    var mayEdit = stage !== 'final' && (mgr || it.addedBy === me), mayDel = stage !== 'final' && (it.fbId ? (mgr || board) : (mgr || (it.addedBy === me && stage === 'collect'))), mayComp = stage !== 'final' && (mgr || board);
    return '<li data-id="' + esc(it.id) + '" class="pb-item' + (it.pick === 'in' ? ' is-in' : it.pick === 'out' ? ' is-out' : '') + '">' + (n ? '<span class="pb-n">' + n + '</span>' : '') +
      (it.image ? '<img class="pb-img" src="' + esc(it.image) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
      // only the headline shows; tapping it opens the article underneath (and remembers, so scoring doesn't close it)
      '<div class="pb-body"><div class="pb-t">' + (hd.rest ? '<button type="button" class="pb-tog" data-act="pubOpen" data-id="' + esc(it.id) + '" aria-expanded="' + !!open + '" aria-controls="pbm-' + esc(it.id) + '"><span>' + esc(hd.head) + '</span>' + ic('down') + '</button>' : '<span>' + esc(hd.head) + '</span>') +
        '</div>' +
        '<div class="pb-m">' + (it.postedOn ? esc(fDate(it.postedOn, { month: 'short', day: 'numeric' })) + ' · ' : '') + 'added by ' + esc(who ? shortName(who) : it.addedBy) + (it.link ? '<span class="print-only"> · ' + esc(it.link) + '</span><a class="pb-go no-print" href="' + esc(it.link) + '" target="_blank" rel="noopener noreferrer">' + ic('news') + 'Go to post' + ic('right') + '</a>' : '') + '</div>' +
        (hd.rest ? '<div class="pb-more" id="pbm-' + esc(it.id) + '"' + (open ? '' : ' hidden') + '><p class="pb-sum">' + esc(hd.rest) + '</p></div>' : '') + pubCompHtml(it, mayComp) + '</div>' +
      '<div class="pb-side">' +
        (stage === 'vote' && board ? starRow(it.id, r.mine, true) : '') +
        (stage !== 'collect' ? (showAvg ? '<span class="pb-avg" data-tip="' + esc(r.v.length ? r.v.map(function(v){ return userName(v.username) + ': ' + v.score; }).join('\n') : 'No scores yet') + '"><b>' + (r.avg == null ? '–' : r.avg.toFixed(1)) + '</b>' + ic('star') + '<small>' + r.v.length + (r.v.length === 1 ? ' score' : ' scores') + '</small></span>' : '<span class="pb-avg hidden-avg"><small>Score it to see the average</small></span>') : '') +
        (mgr && stage === 'vote' ? '<span class="pb-pick" role="group" aria-label="In the lineup?"><button type="button" class="chip" data-act="pubPick" data-id="' + esc(it.id) + '" data-p="' + (it.pick === 'in' ? '' : 'in') + '" aria-pressed="' + (it.pick === 'in') + '">' + ic('tick') + 'In</button><button type="button" class="chip" data-act="pubPick" data-id="' + esc(it.id) + '" data-p="' + (it.pick === 'out' ? '' : 'out') + '" aria-pressed="' + (it.pick === 'out') + '">' + ic('x') + 'Out</button></span>' : '') +
        (mayEdit || mayDel || mayComp ? '<details class="pb-tools pb-menu no-print"><summary class="icon-btn" aria-label="More for this article" data-tip="More">' + ic('more') + '</summary><div class="pb-menu-l">' +
          (mayComp ? '<button type="button" class="pb-mi" data-act="pubComp" data-id="' + esc(it.id) + '">' + ic('layers') + 'Compile related posts</button>' : '') +
          (mayEdit ? '<button type="button" class="pb-mi" data-act="pubAdd" data-id="' + esc(it.id) + '">' + ic('edit') + 'Edit article</button>' : '') +
          (mayDel ? (it.fbId ? '<button type="button" class="pb-mi danger" data-act="pubDel" data-id="' + esc(it.id) + '">' + ic('x') + 'Skip, not news</button>' : '<button type="button" class="pb-mi danger" data-act="pubDel" data-id="' + esc(it.id) + '">' + ic('trash') + 'Remove article</button>') : '') + '</div></details>' : '') +
      '</div></li>';
  };
  var list;
  if (stage === 'final'){
    var inn = rows.filter(function(r){ return r.it.pick === 'in'; }), out = rows.filter(function(r){ return r.it.pick !== 'in'; });
    list = '<div class="print-head"><img src="' + LOGO + '" alt=""><div><b>Provincial Information Office · Camarines Norte</b><div>Bantayog Publication · ' + esc(iss.title) + ' · final lineup</div></div></div>' +
      '<div class="dsec">In the issue · ' + inn.length + '</div><ol class="pb-list">' + inn.map(function(r, i){ return card(r, i + 1); }).join('') + '</ol>' +
      (out.length ? '<details class="pb-out no-print"><summary>Not included · ' + out.length + '</summary><ol class="pb-list">' + out.map(function(r){ return card(r); }).join('') + '</ol></details>' : '') +
      '<p class="hint" style="margin-top:12px">Locked by ' + esc(userName(iss.finalBy)) + ' on ' + esc(fDate(taskDay(iss.finalAt))) + '.</p>';
  } else list = sortBar + (rows.length ? '<ol class="pb-list">' + rows.map(function(r){ return card(r); }).join('') + '</ol>'
    : empty('edit', 'No articles yet', (mgr || board) ? 'Add the Facebook posts from ' + fRange(iss.from, iss.to, { month: 'short', day: 'numeric' }) + ' that could go into this issue.' : 'Board members add articles here.', addBtn ? '<button class="btn btn-primary" data-act="pubAdd">' + ic('plus') + 'Add article</button>' : '')) +
    pubHeldHtml(iss.id, mgr || board, stage) +
    // posts set aside as "not news" (from the Facebook Page), with a way back
    (function(){ var sk = pubSkippedOf(iss.id); return sk.length && (mgr || board) ? '<details class="pb-out no-print" id="pbSkipped"' + (S.pubSkipOpen ? ' open' : '') + '><summary>Skipped posts · ' + sk.length + '</summary><ul class="pb-list">' + sk.map(function(it){
      return '<li class="pb-item is-out"><div class="pb-body"><div class="pb-t">' + esc(pubHead(it).head) + '</div><div class="pb-m">' + (it.postedOn ? esc(fDate(it.postedOn, { month: 'short', day: 'numeric' })) : '') + '</div></div><div class="pb-side"><button type="button" class="btn btn-sm btn-ghost" data-act="pubUnskip" data-id="' + esc(it.id) + '">' + ic('left') + 'Bring back</button></div></li>'; }).join('') + '</ul></details>' : ''; })();
  return { eyebrow: 'Bantayog Publication', title: esc(iss.title), sub: PUB_STAGES[si][1] + ' · ' + esc(fRange(iss.from, iss.to, { month: 'short', day: 'numeric' })), actions: actions,
    body: '<div class="grid">' + (chips ? '<div class="span-12">' + chips + '</div>' : '') +
      panel(stage === 'final' ? 'Final lineup' : stage === 'vote' ? 'Score the articles' : 'Articles', stage === 'vote' ? 'star' : 'list', '<div class="panel-b">' + info + '</div>' + list, addBtn, 'span-12 pb-panel') + '</div>' };
}

/* ---------- changing one row without the page jumping ---------- */
/* fold a row away (eases in: it speeds up as it leaves) */
function pubFold(li){
  if (!li || lessMotion() || !li.animate) return Promise.resolve();
  var h = li.getBoundingClientRect().height; li.style.overflow = 'hidden';
  return new Promise(function(res){
    settle(li.animate([{ height: h + 'px', opacity: 1, transform: 'none' }, { height: '0px', opacity: 0, transform: 'translateX(12px)', paddingTop: '0px', paddingBottom: '0px' }], { duration: 220, easing: MOTION.easeIn, fill: 'forwards' }), 220, res);
  });
}
/* redraw keeping the scroll position and open sections; the article that came back glows briefly */
function pubSoft(glowId){
  var y = window.scrollY; render(); window.scrollTo(0, y);
  if (!glowId) return;
  var li = document.querySelector('.pb-list > .pb-item[data-id="' + glowId + '"]'); if (!li) return;
  li.classList.add('pb-glow'); setTimeout(function(){ li.classList.remove('pb-glow'); }, 1600);
  if (!lessMotion()) li.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: MOTION.inMs, easing: MOTION.easeOut });
}
document.addEventListener('toggle', function(e){ if (e.target && e.target.id === 'pbSkipped') S.pubSkipOpen = e.target.open; }, true);

/* ---------- long jobs (skip many, put all in): one at a time, with a progress bar ---------- */
function pubJobHtml(){
  var j = S.pubJob, pct = j.n ? Math.round(j.k / j.n * 100) : 100;
  return '<div class="pb-prog" id="pbJob" role="progressbar" aria-label="' + esc(j.verb) + '" aria-valuemin="0" aria-valuemax="' + j.n + '" aria-valuenow="' + j.k + '"><div class="pb-prog-t"><b>' + pct + '%</b><span>' + esc(j.verb) + ' ' + Math.min(j.k + 1, j.n) + ' of ' + j.n + '</span></div><span class="pb-bar big"><i style="width:' + pct + '%"></i></span></div>';
}
function pubJob(verb, list, fn, msg){
  if (S.pubJob || !list.length) return;
  S.pubJob = { verb: verb, k: 0, n: list.length, issue: pubCur().id }; render();
  var ok = 0;
  list.reduce(function(chain, it){ return chain.then(function(){
    return fn(it).then(function(){ ok++; }, function(){}).then(function(){
      S.pubJob.k++;
      var el = document.getElementById('pbJob'); if (el) el.outerHTML = pubJobHtml(); else if (S.view === 'pub') render();
    });
  }); }, Promise.resolve()).then(function(){ setTimeout(function(){ S.pubJob = null; render(); toast(msg(ok)); }, 350); });
}

/* ---------- forms ---------- */
function pubIssueModal(iss){
  var td = today(), first = td.slice(0, 7) + '-01', last = ymd(new Date(+td.slice(0, 4), +td.slice(5, 7), 0));
  modal(iss ? 'Issue details' : 'New issue', '<input type="hidden" name="id" value="' + esc(iss ? iss.id : '') + '">' +
    '<div class="field"><label for="pbT">Name</label><input class="input" id="pbT" name="title" required maxlength="120" value="' + esc(iss ? iss.title : 'Bantayog, ' + fMonth(td.slice(0, 7))) + '"></div>' +
    '<div class="two"><div class="field"><label for="pbF">Covers news from</label><input class="input" type="date" id="pbF" name="from" required value="' + esc(iss ? iss.from : first) + '"></div><div class="field"><label for="pbTo">to</label><input class="input" type="date" id="pbTo" name="to" required value="' + esc(iss ? iss.to : last) + '"></div></div>' +
    '<div class="field"><label for="pbD">Scoring closes <span class="hint">(optional)</span></label><input class="input" type="date" id="pbD" name="due" value="' + esc(iss ? iss.due : '') + '"></div>' +
    '<div class="field"><label for="pbN">Note for the board <span class="hint">(optional)</span></label><textarea class="input" id="pbN" name="note" rows="2" maxlength="400">' + esc(iss ? iss.note : '') + '</textarea></div>',
    (iss && isAdmin() ? '<button type="button" class="btn btn-danger" data-act="pubDelIssue" data-id="' + esc(iss.id) + '">' + ic('trash') + 'Delete issue</button>' : '') + '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">' + (iss ? 'Save' : ic('plus') + 'Start issue') + '</button>', 'pubIssue');
}
function pubItemModal(it){
  var iss = pubCur();
  modal(it ? 'Edit article' : 'Add article', '<input type="hidden" name="id" value="' + esc(it ? it.id : '') + '"><input type="hidden" name="issueId" value="' + esc(iss.id) + '">' +
    '<div class="field"><label for="paL">Facebook post link</label><input class="input" id="paL" name="link" inputmode="url" placeholder="https://www.facebook.com/…" value="' + esc(it ? it.link : '') + '"><span class="hint">Open the post on Facebook, tap Share, then Copy link, and paste it here.</span></div>' +
    '<div class="field"><label for="paT">Title or headline</label><input class="input" id="paT" name="title" required maxlength="300" value="' + esc(it ? it.title : '') + '"></div>' +
    '<div class="field"><label for="paD">Posted on <span class="hint">(optional)</span></label><input class="input" type="date" id="paD" name="postedOn" min="' + esc(iss.from) + '" max="' + esc(iss.to) + '" value="' + esc(it ? it.postedOn : '') + '"></div>' +
    '<div class="field"><label for="paS">Summary <span class="hint">(optional)</span></label><textarea class="input" id="paS" name="summary" rows="3" maxlength="1200" placeholder="A line or two the board can read without opening Facebook">' + esc(it ? it.summary : '') + '</textarea></div>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button>' + (it ? '' : '<button class="btn btn-ghost" type="submit" data-again="1">' + ic('plus') + 'Add another</button>') + '<button class="btn btn-primary" type="submit">' + (it ? 'Save' : 'Add article') + '</button>', 'pubItem');
}
function pubBoardModal(){
  var on = pubBoard().map(function(u){ return u.username; });
  modal('Editorial board', '<p class="hint" style="margin:0 0 10px">Board members add articles and score them from 1 to 5. Pick anyone, in any division.</p><div class="tk-pick-l pb-boardpick">' + S.users.filter(function(u){ return u.active; }).sort(byDiv).map(function(u){
    return '<label class="tk-p"><input type="checkbox" name="board" value="' + esc(u.username) + '"' + (on.indexOf(u.username) >= 0 ? ' checked' : '') + '>' + avatarHtml(u, 30) + '<span class="tk-pn">' + esc(shortName(u)) + '<small class="tk-away">' + esc((divOf(u.division) || {}).short || '') + '</small></span></label>'; }).join('') + '</div>',
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Save board</button>', 'pubBoard');
}
document.addEventListener('submit', function(ev){
  var f = ev.target.closest && ev.target.closest('form[data-form="pubIssue"],form[data-form="pubItem"],form[data-form="pubBoard"]'); if (!f) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  var kind = f.dataset.form, d = {}; new FormData(f).forEach(function(v, k){ if (k !== 'board') d[k] = v; });
  var btn = (ev.submitter && ev.submitter.type === 'submit' ? ev.submitter : null) || f.querySelector('[type=submit]'), again = !!(ev.submitter && ev.submitter.dataset.again);
  if (kind === 'pubBoard'){ var names = [].slice.call(f.querySelectorAll('input[name="board"]:checked')).map(function(x){ return x.value; }); return busy(btn, act('setBoard', { usernames: names }, 'Editorial board saved').then(closeModal), 'merr'); }
  if (kind === 'pubIssue') return busy(btn, act('savePub', d, d.id ? 'Issue saved' : 'Issue started').then(function(r){ if (r && r.data && r.data.id) S.pubSel = r.data.id; closeModal(); render(); }), 'merr');
  busy(btn, act('savePubItem', d, d.id ? 'Article saved' : 'Article added').then(function(){
    if (again){ ['paL', 'paT', 'paD', 'paS'].forEach(function(id){ var el = document.getElementById(id); if (el) el.value = ''; }); var l = document.getElementById('paL'); if (l) l.focus(); }
    else closeModal(); }), 'merr');
}, true);

/* ---------- clicks ---------- */
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act]'); if (!t) return; var a = t.dataset.act;
  if (a === 'pubNew') return pubIssueModal(null);
  if (a === 'pubEdit') return pubIssueModal(pubCur());
  if (a === 'pubBoardEdit') return pubBoardModal();
  if (a === 'pubSel'){ S.pubSel = t.dataset.id; render(); return; }
  if (a === 'pubFb'){ pubFbSync(pubCur(), true); return; }
  if (a === 'pubUpload'){
    // pick the CSV Meta Business Suite exported, add its posts, then say what happened
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.csv,text/csv';
    inp.onchange = function(){
      var f = inp.files && inp.files[0]; if (!f) return;
      // a progress window while the posts go in, one by one
      modal('Uploading the Facebook export', '<div class="pb-up"><div class="pb-up-n"><b id="pbUpPct">0%</b><span id="pbUpTxt">Reading ' + esc(f.name) + '…</span></div><span class="pb-bar big"><i id="pbUpBar" style="width:0"></i></span><p class="hint pb-up-t" id="pbUpT">&nbsp;</p></div>', '');
      var setP = function(done, total, title){
        var pct = total ? Math.round(done / total * 100) : 100, b = document.getElementById('pbUpBar'), p = document.getElementById('pbUpPct'), x = document.getElementById('pbUpTxt'), tt = document.getElementById('pbUpT');
        if (b) b.style.width = pct + '%'; if (p) p.textContent = pct + '%';
        if (x) x.textContent = total ? 'Adding ' + Math.min(done + 1, total) + ' of ' + total + (total === 1 ? ' article' : ' articles') : 'No full articles in this file';
        if (tt && title) tt.textContent = title;
      };
      busy(t, pubImportFile(f, setP).then(function(r){
        render();
        var months = Object.keys(r.months), lines = months.map(function(m){ return '<li><b>' + r.months[m] + '</b> added to <b>' + esc(m) + '</b></li>'; });
        if (r.already) lines.push('<li>' + r.already + (r.already === 1 ? ' article was' : ' articles were') + ' already there (or skipped earlier), left as they are</li>');
        if (r.held) lines.push('<li>' + r.held + ' short ' + (r.held === 1 ? 'post looks' : 'posts look') + ' related to another article, so ' + (r.held === 1 ? 'it was' : 'they were') + ' kept under <b>For compilation</b></li>');
        if (r.leftN) lines.push('<li>' + r.leftN + ' left out as not full articles: ' + Object.keys(r.left).map(function(k){ return r.left[k] + ' ' + PUB_WHY[k]; }).join(', ') + '</li>');
        if (r.locked) lines.push('<li>' + r.locked + ' could not be added (that month’s lineup is locked)</li>');
        if (r.nodate) lines.push('<li>' + r.nodate + ' had no date, so they were left out</li>');
        modal(r.added ? 'Articles added' : 'Nothing new to add', '<p style="margin:0 0 8px">' + (r.added ? 'From ' + esc(f.name) + ':' : 'No new full articles in ' + esc(f.name) + '.') + '</p><ul class="pb-res">' + lines.join('') + '</ul>' +
          '<p class="hint" style="margin:10px 0 0">Only posts with an ALL CAPS headline and at least three paragraphs come in. Anything else can still be added by hand.</p>', '<button type="button" class="btn btn-primary" data-act="close">Done</button>');
        if (r.added) pubBurst(document.querySelector('.modal .btn-primary'), true);
      }).catch(function(e){ closeModal(); throw e; }));
    };
    inp.click(); return;
  }
  if (a === 'pubUnskip'){
    // no page redraw: the row folds away, then only the lists catch up and the article glows where it landed
    var uid = t.dataset.id; t.disabled = true;
    pubFold(t.closest('li')).then(function(){ return call('pubUnskip', { id: uid }); })
      .then(function(){ pubSoft(uid); toast('Post brought back'); }, function(e){ toast(e.message); render(); });
    return;
  }
  if (a === 'pubAdd'){ var it = t.dataset.id && (S.pubItems || []).filter(function(x){ return x.id === t.dataset.id; })[0]; return pubItemModal(it || null); }
  if (a === 'pubStage' && t.dataset.s === 'final' && t.dataset.wait && !t.dataset.sure){
    modal('Lock the lineup now?', '<p style="margin:0">Only <b>' + esc(t.dataset.wait) + '</b> board members have finished scoring. Articles they have not scored keep the averages they have now.</p>',
      '<button type="button" class="btn btn-ghost" data-act="close">Keep voting</button><button type="button" class="btn btn-primary" data-act="pubStage" data-s="final" data-sure="1">' + ic('tick') + 'Lock anyway</button>');
    return; }
  if (a === 'pubStage'){ var s = t.dataset.s, iss = pubCur();
    busy(t, act('pubStage', { id: iss.id, stage: s }, s === 'vote' ? (iss.stage === 'final' ? 'Reopened for scoring' : 'Voting is open. The board can score now.') : s === 'final' ? 'Final lineup locked' : 'Back to collecting articles').then(function(){
      if (s !== 'final') return;
      // done: print it, then offer to clear the issue out so new uploads have room
      var n = (S.pubItems || []).filter(function(x){ return !x._del && x.issueId === iss.id; }).length;
      modal('Lineup locked', '<div class="pb-locked"><span class="pb-locked-i">' + ic('tick') + '</span><p style="margin:0">The final lineup of <b>' + esc(iss.title) + '</b> is set. Print it for layout first.</p><p class="hint" style="margin:8px 0 0">When you no longer need it here, delete the issue and its ' + n + (n === 1 ? ' post' : ' posts') + ' (with their scores) to make room for new uploads. This can’t be undone.</p></div>',
        '<button type="button" class="btn btn-danger" data-act="pubDelIssue" data-id="' + esc(iss.id) + '">' + ic('trash') + 'Delete issue</button><button type="button" class="btn btn-ghost" data-act="close">Keep for now</button><button type="button" class="btn btn-primary" data-act="pubPrint">' + ic('print') + 'Print lineup</button>');
      pubBurst(document.querySelector('.pb-locked-i'), true);
    })); return; }
  if (a === 'pubOpen' || a === 'pubOpenAll'){
    // open or close the article text: eases out while opening, eases in while closing (smoothToggle)
    S.pubOpen = S.pubOpen || {};
    var togs = a === 'pubOpen' ? [t] : [].slice.call(document.querySelectorAll('.pb-tog'));
    var want = a === 'pubOpen' ? t.getAttribute('aria-expanded') !== 'true' : !togs.some(function(b){ return b.getAttribute('aria-expanded') === 'true'; });
    togs.forEach(function(b){
      var box = document.getElementById('pbm-' + b.dataset.id); if (!box || (b.getAttribute('aria-expanded') === 'true') === want) return;
      if (want) S.pubOpen[b.dataset.id] = 1; else delete S.pubOpen[b.dataset.id];
      b.setAttribute('aria-expanded', want);
      smoothToggle(box, function(o){ box.hidden = !o; }, want, '.pb-sum');
    });
    if (a === 'pubOpenAll') t.innerHTML = ic(want ? 'up' : 'down') + (want ? 'Headlines only' : 'Show all text');
    return;
  }
  if (a === 'pubSort'){
    // re-sort only when asked; the cards glide to their new places
    var iS = pubCur(), first = {};
    document.querySelectorAll('.pb-list > .pb-item[data-id]').forEach(function(li){ first[li.dataset.id] = li.getBoundingClientRect().top; });
    if (t.dataset.s === 'top'){
      var rs = pubItemsOf(iS.id).map(function(it){ var v = pubVotesOf(it.id); return { id: it.id, day: it.postedOn || '9', avg: pubAvg(v) || 0, n: v.length }; });
      rs.sort(function(a, b){ return (b.avg - a.avg) || (b.n - a.n) || (a.day < b.day ? -1 : a.day > b.day ? 1 : 0) || (a.id < b.id ? -1 : 1); });
      S.pubOrder = { issue: iS.id, ids: rs.map(function(r){ return r.id; }) };
    } else S.pubOrder = null;
    render();
    if (!lessMotion()) document.querySelectorAll('.pb-list > .pb-item[data-id]').forEach(function(li, i){
      var y0 = first[li.dataset.id]; if (y0 == null) return; var dy = y0 - li.getBoundingClientRect().top; if (Math.abs(dy) < 2) return;
      li.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 380 + Math.min(i, 10) * 12, easing: MOTION.easeOut });
    });
    return;
  }
  if (a === 'pubPrint'){ closeModal(); setTimeout(function(){ window.print(); }, 60); return; }
  if (a === 'pubTwins'){
    var pairs = pubTwins(pubItemsOf(pubCur().id));
    pubJob('Combining', pairs, function(pr){ return call('pubCompile', { id: pr[0].id, with: pubKidsOf(pr[0].id).map(function(k){ return k.id; }).concat([pr[1].id]) }); }, function(k){ return k + (k === 1 ? ' story was' : ' stories were') + ' posted twice. Each is now one article; open its compiled posts to separate them again.'; });
    return;
  }
  if (a === 'pubTidy'){
    // set aside every Facebook post here that isn't a full article (they stay under "Skipped posts", with a way back)
    var bad = pubItemsOf(pubCur().id).filter(function(it){ return pubItemWhy(it) && !pubKidsOf(it.id).length; });
    pubJob('Skipping', bad, function(it){ return call('deletePubItem', { id: it.id }); }, function(k){ return k + (k === 1 ? ' post' : ' posts') + ' skipped. They are under Skipped posts if you need one back.'; });
    return;
  }
  if (a === 'pubInAll'){
    var outs = pubItemsOf(pubCur().id).filter(function(it){ return it.pick !== 'in'; });
    pubJob('Putting in', outs, function(it){ return call('pubPick', { id: it.id, pick: 'in' }); }, function(k){ return k + (k === 1 ? ' article is' : ' articles are') + ' in the lineup. Tap Out on any you want to drop.'; });
    return;
  }
  if (a === 'pubPick'){ busy(t, act('pubPick', { id: t.dataset.id, pick: t.dataset.p })); return; }
  if (a === 'pubScore'){
    var id = t.dataset.id, n = +t.dataset.s, mine = pubVotesOf(id).filter(function(v){ return v.username === S.me.username; })[0], score = mine && mine.score === n ? 0 : n;
    // show it at once: the picked number goes green, the rest grey, the word pops in; then save
    var row = t.closest('.pb-score');
    if (row){
      row.className = 'pb-score' + (score ? ' has s' + score : '');
      row.querySelectorAll('.pb-sc').forEach(function(b){ var on = +b.dataset.s === score; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      var w = row.querySelector('.pb-word'); if (w){ w.textContent = score ? PUB_WORDS[score] : 'Tap a score'; if (!lessMotion()) w.animate([{ opacity: 0, transform: 'translateY(4px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.34,1.56,.64,1)' }); }
    }
    if (!lessMotion() && score) t.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25) rotate(' + (score % 2 ? -6 : 6) + 'deg)' }, { transform: 'scale(1)' }], { duration: 340, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    if (score === 5) pubBurst(t);
    var before = pubItemsOf(pubCur().id).filter(function(it){ return pubVotesOf(it.id).some(function(v){ return v.username === S.me.username; }); }).length;
    call('scorePub', { itemId: id, score: score }).then(function(){
      var its = pubItemsOf(pubCur().id), mineN = its.filter(function(it){ return pubVotesOf(it.id).some(function(v){ return v.username === S.me.username; }); }).length;
      var bar = document.querySelector('#pbMine .pb-bar i'); if (bar) bar.style.width = (its.length ? Math.round(mineN / its.length * 100) : 0) + '%';
      var all = its.length && mineN === its.length && before < its.length;
      if (all){ pubBurst(document.getElementById('pbMine'), true); toast('All ' + its.length + ' scored. Nice work!'); }
      setTimeout(function(){ if (S.view === 'pub') render(); }, all ? 700 : 420);   // averages and order catch up after the little animation
    }).catch(function(e){ toast(e.message); render(); }); return;
  }
  if (a === 'pubDel' || a === 'pubDelIssue'){
    if (!t.dataset.sure){ t.dataset.sure = '1'; var label = t.innerHTML; t.innerHTML = ic('trash') + (a === 'pubDelIssue' ? 'Tap again to delete' : ''); t.classList.add('sure'); setTimeout(function(){ if (document.body.contains(t)){ delete t.dataset.sure; t.innerHTML = label; t.classList.remove('sure'); } }, 4000); return; }
    if (a === 'pubDel'){   // skip / remove an article: it folds away in place, no page redraw
      var did = t.dataset.id, wasFb = ((S.pubItems || []).filter(function(x){ return x.id === did; })[0] || {}).fbId; t.disabled = true;
      pubFold(t.closest('li')).then(function(){ return call('deletePubItem', { id: did }); })
        .then(function(){ pubSoft(); toast(wasFb ? 'Moved to Skipped posts' : 'Article removed'); }, function(e){ toast(e.message); render(); });
      return;
    }
    busy(t, act(a === 'pubDel' ? 'deletePubItem' : 'deletePub', { id: t.dataset.id }, a === 'pubDel' ? 'Article removed' : 'Issue deleted').then(function(){ if (a === 'pubDelIssue'){ S.pubSel = null; closeModal(); } }), 'merr'); return;
  }
});

/* ---------- For compilation ----------
   Related posts (one story told in several posts) are compiled into one article: it is scored and picked
   once, and the lineup lists the posts that go with it. Short posts that look related are kept for this. */
ICONS.layers = '<path d="M12 3 3 8l9 5 9-5-9-5z"/><path d="m3 13 9 5 9-5"/><path d="m3 17.5 9 5 9-5" opacity=".55"/>';
function pubCompHtml(it, may){
  var kids = pubKidsOf(it.id); if (!kids.length) return '';
  return '<div class="pb-comp"><div class="pb-comp-h">' + ic('layers') + '<b>For compilation</b><span>· ' + (kids.length + 1) + ' posts, one article</span></div><ul>' + kids.map(function(k){
    return '<li><span class="pb-comp-t">' + esc(pubHead(k).head) + '</span><span class="pb-comp-m">' + (k.postedOn ? esc(fDate(k.postedOn, { month: 'short', day: 'numeric' })) : '') +
      (k.link ? '<span class="print-only"> · ' + esc(k.link) + '</span><a class="pb-go no-print" href="' + esc(k.link) + '" target="_blank" rel="noopener noreferrer">Go to post' + ic('right') + '</a>' : '') +
      (may ? '<button type="button" class="btn btn-sm btn-ghost no-print" data-act="pubSep" data-id="' + esc(k.id) + '" data-lead="' + esc(it.id) + '">Separate</button>' : '') + '</span></li>'; }).join('') + '</ul></div>';
}
/* short posts kept because they look related to an article: one tap compiles them into it */
function pubHeldHtml(issueId, may, stage){
  var held = pubHeldOf(issueId); if (!held.length || !may || stage === 'final') return '';
  var arts = pubItemsOf(issueId);
  return '<details class="pb-out pb-held no-print" open><summary>' + ic('layers') + 'For compilation · ' + held.length + '</summary><p class="hint" style="margin:6px 0 8px">Short posts that tell part of a story in another article. Compile each into its article, or skip it.</p><ul class="pb-list">' + held.map(function(h){
    var best = arts.map(function(a){ return { a: a, s: pubRel(h, a) }; }).filter(function(x){ return x.s >= PUB_REL / 2; }).sort(function(x, y){ return y.s - x.s; })[0];   // a softer bar: it was already kept for being related
    return '<li class="pb-item"><div class="pb-body"><div class="pb-t">' + esc(pubHead(h).head) + '</div><div class="pb-m">' + (h.postedOn ? esc(fDate(h.postedOn, { month: 'short', day: 'numeric' })) + ' · ' : '') +
      (best ? 'Looks related to <b>' + esc(pubHead(best.a).head) + '</b>' : 'Its related post is not an article yet') + (h.link ? '<a class="pb-go" href="' + esc(h.link) + '" target="_blank" rel="noopener noreferrer">Go to post' + ic('right') + '</a>' : '') + '</div></div>' +
      '<div class="pb-side">' + (best ? '<button type="button" class="btn btn-sm btn-primary" data-act="pubCompInto" data-id="' + esc(h.id) + '" data-lead="' + esc(best.a.id) + '">' + ic('layers') + 'Compile into it</button>' : '') +
      '<button type="button" class="btn btn-sm btn-ghost" data-act="pubCompPick" data-id="' + esc(h.id) + '">Choose article</button><button type="button" class="icon-btn" data-act="pubDel" data-id="' + esc(h.id) + '" aria-label="Skip this post (not news)" data-tip="Skip (not news)">' + ic('x') + '</button></div></li>'; }).join('') + '</ul></details>';
}
/* pick the posts to compile into an article; the likely ones come first */
function pubCompModal(id){
  var it = (S.pubItems || []).filter(function(x){ return x.id === id; })[0]; if (!it) return;
  var kids = pubKidsOf(id).map(function(k){ return k.id; });
  var pool = pubItemsOf(it.issueId).filter(function(x){ return x.id !== id; }).map(function(x){ return { x: x, tag: pubKidsOf(x.id).length ? 'Has ' + pubKidsOf(x.id).length + ' compiled' : '' }; })
    .concat(pubKidsOf(id).map(function(x){ return { x: x, tag: '' }; }))
    .concat(pubHeldOf(it.issueId).map(function(x){ return { x: x, tag: 'For compilation' }; }))
    .concat(pubSkippedOf(it.issueId).map(function(x){ return { x: x, tag: 'Skipped' }; }));
  pool.forEach(function(r){ r.s = pubRel(it, r.x); r.on = kids.indexOf(r.x.id) >= 0; });
  pool.sort(function(a, b){ return (b.on - a.on) || (b.s - a.s) || ((a.x.postedOn || '') < (b.x.postedOn || '') ? -1 : 1); });
  M = { id: id };
  modal('Compile related posts', '<div class="sumbox"><b>' + esc(pubHead(it).head) + '</b><span>' + (it.postedOn ? esc(fDate(it.postedOn, { month: 'long', day: 'numeric' })) + ' · ' : '') + 'the article they go into</span></div>' +
    '<p class="hint" style="margin:10px 0">Tick the posts that tell the same story. They are scored and picked with this article.</p>' +
    (pool.length > 8 ? '<div class="field"><label class="sr" for="pcQ">Find a post</label><input class="input" id="pcQ" type="search" placeholder="Find a post by its headline" autocomplete="off"></div>' : '') +
    (pool.length ? '<div class="pb-cpick">' + pool.map(function(r){
      return '<label class="check pb-cp" data-q="' + esc(nameKey(pubHead(r.x).head)) + '"><input type="checkbox" name="with" value="' + esc(r.x.id) + '"' + (r.on ? ' checked' : '') + '><span><b>' + esc(pubHead(r.x).head) + '</b><small>' + (r.x.postedOn ? esc(fDate(r.x.postedOn, { month: 'short', day: 'numeric' })) : 'No date') +
        (r.s >= PUB_REL ? ' · <span class="pb-rel">Looks related</span>' : r.s >= PUB_REL / 2 ? ' · Maybe related' : '') + (r.tag ? ' · ' + esc(r.tag) : '') + '</small></span></label>'; }).join('') + '</div><p class="hint" id="pcNone" hidden>No post matches.</p>'
      : '<p class="hint">There are no other posts in this issue yet.</p>'),
    '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">' + ic('layers') + 'Save</button>', 'pubComp');
}
function pubCompSave(lead, ids, btn, msg){
  var go = act('pubCompile', { id: lead, with: ids }, msg);
  return btn ? busy(btn, go.then(closeModal), 'merr') : go;
}
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-act]'); if (!t) return; var a = t.dataset.act;
  if (a === 'pubComp') pubCompModal(t.dataset.id);
  else if (a === 'pubCompInto'){ var lead = t.dataset.lead; busy(t, act('pubCompile', { id: lead, with: pubKidsOf(lead).map(function(k){ return k.id; }).concat([t.dataset.id]) }, 'Compiled into the article')); }
  else if (a === 'pubCompPick'){   // a kept post: choose which article it goes into
    var h = (S.pubItems || []).filter(function(x){ return x.id === t.dataset.id; })[0]; if (!h) return;
    var arts = pubItemsOf(h.issueId).map(function(x){ return { x: x, s: pubRel(h, x) }; }).sort(function(p, q){ return q.s - p.s; });
    M = { id: h.id };
    modal('Which article is it part of?', '<div class="sumbox"><b>' + esc(pubHead(h).head) + '</b><span>' + (h.postedOn ? esc(fDate(h.postedOn, { month: 'long', day: 'numeric' })) : '') + '</span></div><div class="pb-cpick" style="margin-top:10px">' +
      arts.map(function(r){ return '<label class="check pb-cp"><input type="radio" name="lead" value="' + esc(r.x.id) + '"><span><b>' + esc(pubHead(r.x).head) + '</b><small>' + (r.x.postedOn ? esc(fDate(r.x.postedOn, { month: 'short', day: 'numeric' })) : '') + (r.s >= PUB_REL ? ' · <span class="pb-rel">Looks related</span>' : r.s >= PUB_REL / 2 ? ' · Maybe related' : '') + '</small></span></label>'; }).join('') + '</div>',
      '<button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">' + ic('layers') + 'Compile into it</button>', 'pubCompInto');
  }
  else if (a === 'pubSep'){ var ld = t.dataset.lead, sid = t.dataset.id; busy(t, act('pubCompile', { id: ld, with: pubKidsOf(ld).map(function(k){ return k.id; }).filter(function(x){ return x !== sid; }) }, 'Post separated')); }
});
document.addEventListener('input', function(ev){
  if (ev.target.id !== 'pcQ') return; var q = nameKey(ev.target.value), n = 0;
  document.querySelectorAll('#modal .pb-cp').forEach(function(l){ var hit = !q || l.dataset.q.indexOf(q) >= 0 || l.querySelector('input').checked; l.hidden = !hit; if (hit) n++; });
  var none = document.getElementById('pcNone'); if (none) none.hidden = n > 0;
});
document.addEventListener('submit', function(ev){
  var f = ev.target.closest && ev.target.closest('form[data-form="pubComp"],form[data-form="pubCompInto"]'); if (!f) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  var btn = f.querySelector('[type=submit]');
  if (f.dataset.form === 'pubComp'){ var ids = [].map.call(f.querySelectorAll('input[name="with"]:checked'), function(x){ return x.value; });
    return pubCompSave(M.id, ids, btn, ids.length ? 'Compiled: ' + (ids.length + 1) + ' posts, one article' : 'Nothing compiled into it'); }
  var ld = f.querySelector('input[name="lead"]:checked'); if (!ld){ var e = document.getElementById('merr'); if (e) e.textContent = 'Pick the article it is part of.'; return; }
  pubCompSave(ld.value, pubKidsOf(ld.value).map(function(k){ return k.id; }).concat([M.id]), btn, 'Compiled into the article');
}, true);

/* Facebook posts already here that aren't full articles: one tap sets them all aside.
   Inside the scoring card it is one quiet line; elsewhere it is its own note. */
function pubTidyHtml(items, inCard){
  var bad = items.filter(function(it){ return pubItemWhy(it) && !pubKidsOf(it.id).length; }); if (!bad.length) return '';
  var kinds = {}; bad.forEach(function(it){ kinds[pubItemWhy(it)] = 1; });
  return '<div class="pb-tidy' + (inCard ? ' in-card' : '') + '"><span>' + ic('flag') + '<b>' + bad.length + (bad.length === 1 ? ' post isn’t a full article' : ' posts aren’t full articles') + '</b> (' + esc(Object.keys(kinds).map(function(k){ return PUB_WHY[k]; }).join(', ')) + ')</span><button type="button" class="btn btn-sm ' + (inCard ? 'btn-ghost' : 'btn-primary') + '" data-act="pubTidy">' + ic('x') + 'Skip ' + (bad.length === 1 ? 'it' : 'them') + '</button></div>';
}
/* the "more" menu on an article: one open at a time; it closes on a choice, outside tap or Escape */
document.addEventListener('click', function(ev){
  var inMenu = ev.target.closest && ev.target.closest('.pb-menu');
  document.querySelectorAll('.pb-menu[open]').forEach(function(m){ if (m !== inMenu || ev.target.closest('.pb-mi')) m.open = false; });
}, true);
document.addEventListener('keydown', function(ev){
  if (ev.key !== 'Escape') return; var m = document.querySelector('.pb-menu[open]'); if (!m) return;
  m.open = false; var s = m.querySelector('summary'); if (s) s.focus();
});

/* stories posted twice (a post and its reel): [first, second] pairs among the articles shown */
function pubTwins(items){
  var out = [];
  items.slice().sort(function(a, b){ return (a.postedOn || '') < (b.postedOn || '') ? -1 : 1; }).forEach(function(it){
    var first = pubTwinOf(items, it); if (first && first.id !== it.id && (first.postedOn || '') <= (it.postedOn || '') && !out.some(function(p){ return p[1] === first || p[1] === it; })) out.push([first, it]);
  });
  return out;
}
function pubTwinHtml(items){
  var pr = pubTwins(items); if (!pr.length) return '';
  return '<div class="pb-tidy"><span>' + ic('layers') + '<b>' + pr.length + (pr.length === 1 ? ' story was' : ' stories were') + ' posted twice</b> (' + esc(pr.slice(0, 2).map(function(p){ return pubHead(p[0]).head.slice(0, 42) + (pubHead(p[0]).head.length > 42 ? '…' : ''); }).join('; ') + (pr.length > 2 ? '; …' : '')) + ')</span><button type="button" class="btn btn-sm btn-primary" data-act="pubTwins" data-tip="Each second post goes under the first as a compiled post. Nothing is deleted.">' + ic('layers') + 'Combine ' + (pr.length === 1 ? 'it' : 'them') + '</button></div>';
}
