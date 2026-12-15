/* What the Smash · December 2026 league engine · core (window.WL)
   Data, scoring, rule checks and tables. No screens here (see league.js).
   Points are kept in eighths of a point (whole numbers) so totals are exact: 4.125 points = 33.
   Loaded after the main app (index.html) and uses its bridge window.WTS. ES5 only. */
(function () {
"use strict";
var A = window.WTS; if (!A) { console.warn("league: app bridge missing"); return; }
var F = A.fn;

/* ---------- constants ---------- */
var TZ = 330 * 60000;                                   /* Sri Lanka is UTC+5:30 */
var SEASON = "dl/dec26", SQUADS = "lg/dec26", SK = "2026-12";
var SUNDAYS = ["2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27"];
var TEAMS = ["gladiators", "spartans", "vikings", "samurais"];
var CATS = ["ms", "ws", "md", "xd"];
var CAT = {
  ms: { n: "Men's Singles", sh: "MS", size: 1, need: ["m"] },
  ws: { n: "Women's Singles", sh: "WS", size: 1, need: ["f"] },
  md: { n: "Men's Doubles", sh: "MD", size: 2, need: ["m", "m"] },
  xd: { n: "Mixed Doubles", sh: "XD", size: 2, need: ["m", "f"] }
};
var QUOTA = { ms: 12, ws: 3, md: 8, xd: 4 };
var SKIPPED = 24;                                        /* 14 Dec: from 20 Dec every pair of teams plays one fewer of each type (6 pairs x 4 = 24 not played, 0 points) */           /* slots per team pair: 27 a pair, 162 in all */
/* points in eighths: dominant win, standard win, competitive loss, close loss, walkover win, shared (each) */
var PTS = {
  ms: { dominant: 42, standard: 36, competitive: 6, close: 12, walkover: 36, shared: 18, loss: 0 },
  ws: { dominant: 104, standard: 88, competitive: 16, close: 32, walkover: 88, shared: 44, loss: 0 },
  md: { dominant: 78, standard: 66, competitive: 12, close: 24, walkover: 66, shared: 33, loss: 0 },
  xd: { dominant: 144, standard: 120, competitive: 24, close: 48, walkover: 120, shared: 60, loss: 0 }
};
/* monthly caps per player: total, and against any one opponent team (0 = no per-team limit) */
var CAPS = {
  ms: { m: [12, 4] },
  md: { m: [16, 6] },
  ws: { f: [9, 3] },
  xd: { m: [4, 0], f: [12, 4] }
};
var APPCAP = 128;
var LIVE = { PLAYED: 1, WALKOVER: 1, SHARED: 1 };       /* settled: points count */
var USED = { PLAYED: 1, SCHEDULED: 1 };                 /* counts towards caps and the singles no-repeat rule */

/* ---------- state ---------- */
var ST = { FX: {}, ATT: {}, SEASON: null, LGD: null, SC: {}, ready: { fx: false, att: false, season: false, lg: false, sc: false } };
var SUBS = [], FS = null, VER = 0, MEMO = {};

function pairKey(a, b) { return [a, b].sort().join("~"); }
function pairs() { var o = []; TEAMS.forEach(function (a, i) { TEAMS.slice(i + 1).forEach(function (b) { o.push([a, b].sort()); }); }); return o.sort(function (x, y) { return x.join("~") < y.join("~") ? -1 : 1; }); }
function fid(pair, cat, n) { return pairKey(pair[0], pair[1]) + "_" + cat + "_" + n; }
function nowMs() { return Date.now() + (window.__wgSkew || 0); }
function slDate(ms) { return new Date((ms == null ? nowMs() : ms) + TZ).toISOString().slice(0, 10); }
function fmt(e) { return String(e / 8); }                                         /* eighths -> "4.125" (exact) */
function fmtN(x) { return String(Math.round(x * 1000) / 1000); }                  /* a real total, shown to 3 places at most */
function bump() { VER++; MEMO = {}; try { F.soon(); } catch (e) { try { F.render(); } catch (e2) {} } }
/* cached results are thrown away whenever the player list changes (6 Dec fix: squads were cached as empty when the league loaded before the players) */
function pver() { var p = A.P || {}, n = 0; for (var k in p) n++; return n; }
function memo(k, f) { var pv = pver(); if (MEMO.__p !== A.P || MEMO.__n !== pv) { MEMO = { __p: A.P, __n: pv }; } if (!(k in MEMO)) MEMO[k] = f(); return MEMO[k]; }

/* ---------- live data ---------- */
function start() {
  if (SUBS.length) return true;
  if (!window.firebase || !A.db) return false;
  try { FS = firebase.firestore(); } catch (e) { return false; }
  function w(name) { return function (e) { console.warn("league " + name, e && e.code); }; }
  SUBS.push(FS.collection("dlFx").onSnapshot(function (q) { var o = {}; q.docs.forEach(function (d) { var x = d.data(); x.id = d.id; o[d.id] = x; }); ST.FX = o; ST.ready.fx = true; bump(); }, w("dlFx")));
  SUBS.push(FS.collection("dlAtt").onSnapshot(function (q) { var o = {}; q.docs.forEach(function (d) { o[d.id] = d.data(); }); ST.ATT = o; ST.ready.att = true; bump(); }, w("dlAtt")));
  SUBS.push(FS.doc(SEASON).onSnapshot(function (d) { ST.SEASON = d.exists ? d.data() : null; ST.ready.season = true; bump(); }, w("dl")));
  SUBS.push(FS.doc(SQUADS).onSnapshot(function (d) { ST.LGD = d.exists ? d.data() : null; ST.ready.lg = true; bump(); }, w("lg")));
  SUBS.push(FS.collection("gameScores").onSnapshot(function (q) { var o = {}; q.docs.forEach(function (d) { o[d.id] = d.data(); }); ST.SC = o; ST.ready.sc = true; bump(); }, w("gameScores")));
  return true;
}
function ready() { return ST.ready.fx && ST.ready.lg; }

/* ---------- players ---------- */
function P(pid) { return A.P[pid]; }
function gender(pid) {
  var p = P(pid); if (!p) return "";
  if (p.gender === "m" || p.gender === "f") return p.gender;
  try { var l = F.lineOf(pid); return l === "w" ? "f" : l === "m" ? "m" : ""; } catch (e) { return ""; }
}
function squads() {
  if (!SUBS.length) start();
  return memo("sq", function () {
    var o = {}, s = ST.LGD && ST.LGD.squads || {};
    TEAMS.forEach(function (t) { o[t] = (s[t] || []).filter(function (id) { return P(id) && !P(id).removed; }); });
    return o;
  });
}
function teamOf(pid) { var sq = squads(), f = ""; TEAMS.forEach(function (t) { if (sq[t].indexOf(pid) >= 0) f = t; }); return f; }
function men(t) { return squads()[t].filter(function (id) { return gender(id) === "m"; }); }
function women(t) { return squads()[t].filter(function (id) { return gender(id) === "f"; }); }
function seasonSundays() { return ST.SEASON && ST.SEASON.sundays && ST.SEASON.sundays.length ? ST.SEASON.sundays : SUNDAYS; }

/* ---------- scoring ---------- */
function pts(cat, kind) { return (PTS[cat] && PTS[cat][kind]) || 0; }
function isInt(x) { return typeof x === "number" && isFinite(x) && Math.floor(x) === x; }
/* one game to 15, win by 2 from 14-all, capped at 21 (21-20 ends it) */
function validScore(a, b) {
  a = typeof a === "string" && a !== "" ? +a : a; b = typeof b === "string" && b !== "" ? +b : b;
  if (!isInt(a) || !isInt(b)) return "Enter both scores as whole numbers.";
  if (a < 0 || b < 0) return "Scores can't be below 0.";
  if (a === b) return "A game can't end level.";
  var hi = Math.max(a, b), lo = Math.min(a, b);
  if (hi > 21) return "The most a game can reach is 21.";
  if (hi < 15) return "The winner needs at least 15 points.";
  if (hi === 15) return lo <= 13 ? "" : "At 14-all play goes on until someone leads by 2 (16-14, 17-15 … up to 21-20).";
  if (hi === 21 && lo === 20) return "";
  if (lo < 14) return "Past 15 the game only goes on from 14-all, so the winner would have stopped at 15 (" + hi + "-" + lo + " can't happen).";
  if (hi - lo !== 2) return hi + "-" + lo + " can't happen: after 14-all the game ends as soon as someone leads by 2.";
  return "";
}
function kindOf(lo) { return lo <= 7 ? "dominant" : lo <= 11 ? "standard" : lo <= 13 ? "competitive" : "close"; }
/* a and b: points of side 0 and side 1 */
function judge(cat, a, b) {
  a = +a; b = +b;
  if (!PTS[cat]) return { error: "Unknown category." };
  var err = validScore(a, b); if (err) return { error: err };
  var w = a > b ? 0 : 1, lo = Math.min(a, b), k = kindOf(lo);
  var wk = k === "dominant" ? "dominant" : "standard", lk = k === "competitive" ? "competitive" : k === "close" ? "close" : "loss";
  var kinds = [], p = [];
  kinds[w] = wk; kinds[1 - w] = lk; p[w] = pts(cat, wk); p[1 - w] = pts(cat, lk);
  return { winner: w, kinds: kinds, pts: p, kind: k };
}

/* ---------- usage, caps and rule checks ---------- */
function fxList() { if (!SUBS.length) start(); return memo("fx", function () { return Object.keys(ST.FX).sort().map(function (k) { return ST.FX[k]; }); }); }
function sideOf(f, t) { return f && f.side && f.side[t] || []; }
function other(f, t) { return f.pair[0] === t ? f.pair[1] : f.pair[0]; }
/* how many matches each player has in each category (all, and per opponent team), counting played and scheduled */
function usage(skipId) {
  var u = {};
  fxList().forEach(function (f) {
    if (!USED[f.status] || f.id === skipId || !f.pair) return;
    f.pair.forEach(function (t) {
      var o = other(f, t);
      sideOf(f, t).forEach(function (pid) {
        var x = u[pid] = u[pid] || {}, c = x[f.cat] = x[f.cat] || { n: 0, vs: {} };
        c.n++; c.vs[o] = (c.vs[o] || 0) + 1;
      });
    });
  });
  return u;
}
/* men who have met in singles (played or scheduled): "pidA~pidB" */
function msMet(skipId) {
  var o = {};
  fxList().forEach(function (f) { if (f.cat !== "ms" || !USED[f.status] || f.id === skipId || !f.pair) return; var a = sideOf(f, f.pair[0])[0], b = sideOf(f, f.pair[1])[0]; if (a && b) o[pairKey(a, b)] = f; });
  return o;
}
function msPlayed() { var o = []; fxList().forEach(function (f) { if (f.cat === "ms" && f.status === "PLAYED" && f.pair) { var a = sideOf(f, f.pair[0])[0], b = sideOf(f, f.pair[1])[0]; if (a && b) o.push(pairKey(a, b)); } }); return o; }
function capOf(cat, pid) { var g = gender(pid), c = CAPS[cat] && CAPS[cat][g]; return c ? { all: c[0], vs: c[1] } : null; }
/* fx: a slot or {pair:[t1,t2], cat, id?}; sides: {team:[pids]}. Returns a list of problems in plain English (empty = fine). */
function check(fx, sides) {
  var out = [], cat = fx && fx.cat, pr = fx && fx.pair, c = CAT[cat];
  if (!c) return ["Choose a category."];
  if (!pr || pr.length !== 2 || TEAMS.indexOf(pr[0]) < 0 || TEAMS.indexOf(pr[1]) < 0 || pr[0] === pr[1]) return ["Choose two different teams."];
  sides = sides || {};
  var sq = squads(), seen = {}, all = [];
  pr.forEach(function (t) {
    var ids = (sides[t] || []).filter(Boolean), tn = F.tname(t);
    if (ids.length !== c.size) { out.push(tn + ": choose " + (c.size === 1 ? "1 player" : "2 players") + " for " + c.n + "."); return; }
    ids.forEach(function (id) {
      if (seen[id]) out.push(F.pname(id) + " is picked twice.");
      seen[id] = 1; all.push(id);
      if (sq[t].indexOf(id) < 0) out.push(F.pname(id) + " isn't in the " + tn + " December squad.");
    });
    var gs = ids.map(gender).sort(), need = c.need.slice().sort();
    if (gs.join() !== need.join()) out.push(tn + ": " + c.n + " needs " + (cat === "ms" ? "a man" : cat === "ws" ? "a woman" : cat === "md" ? "two men" : "one man and one woman") + ".");
  });
  if (out.length) return out;
  var u = usage(fx.id);
  pr.forEach(function (t) {
    var o = other({ pair: pr }, t);
    (sides[t] || []).forEach(function (id) {
      var cp = capOf(cat, id); if (!cp) return;
      var x = u[id] && u[id][cat] || { n: 0, vs: {} };
      if (x.n + 1 > cp.all) out.push(F.pname(id) + " has already used all " + cp.all + " " + c.n + " matches for December.");
      else if (cp.vs && (x.vs[o] || 0) + 1 > cp.vs) out.push(F.pname(id) + " has already played " + cp.vs + " " + c.n + " matches against " + F.tname(o) + " (the most allowed).");
    });
  });
  if (cat === "ms") {
    var a = sides[pr[0]][0], b = sides[pr[1]][0], met = msMet(fx.id)[pairKey(a, b)];
    if (met) out.push(F.pname(a) + " and " + F.pname(b) + " have already " + (met.status === "PLAYED" ? "played" : "been scheduled for") + " a singles match this month. Two men meet in singles only once in December.");
  }
  return out;
}
/* slots for a pair and category, in slot order */
function slots(pair, cat) { var k = pairKey(pair[0], pair[1]); return fxList().filter(function (f) { return f.cat === cat && f.pair && pairKey(f.pair[0], f.pair[1]) === k; }).sort(function (x, y) { return x.n - y.n; }); }
function left(pair, cat) { return slots(pair, cat).filter(function (f) { return !LIVE[f.status]; }).length; }

/* ---------- attendance ---------- */
/* players who played at least one match on a day (used for checks, not for points) */
function playedOn(date) {
  var o = {};
  fxList().forEach(function (f) { if (f.status !== "PLAYED" || f.date !== date || !f.side) return; Object.keys(f.side).forEach(function (t) { (f.side[t] || []).forEach(function (id) { o[id] = 1; }); }); });
  return o;
}
/* points (whole points, not eighths) a team earned for turning up on a Sunday: everyone marked present counts, played or not (her rule, 10 Dec) */
function attCount(date, team) {
  if (!SUBS.length) start();
  var a = ST.ATT[date], pr = a && a.present || {}, m = 0, w = 0;
  squads()[team].forEach(function (id) { if (pr[id]) { if (gender(id) === "m") m++; else if (gender(id) === "f") w++; } });
  return { men: m, women: w };
}
/* a day's results are final once the Club Lead confirms the day. Day 1 (6 Dec) was before this step and counts as confirmed. */
function dayFinal(date) { var a = ST.ATT[date]; return !!date && (date < "2026-12-13" || !!(a && a.confirmed)); }
function attendanceFor(c) { return 3 * (Math.min(3, c.men) + Math.min(1, c.women)); }
function attendancePts(date, team) { return attendanceFor(attCount(date, team)); }

/* ---------- app (weekend games) points ---------- */
/* cut (optional "YYYY-MM-DD"): count only weekends whose Sunday is before that day */
function wkBefore(wk, cut) { if (!cut) return true; var d = new Date(String(wk) + "T00:00:00Z"); if (isNaN(d)) return true; d.setUTCDate(d.getUTCDate() + 2); return d.toISOString().slice(0, 10) < cut; }
function appPts(team, cut) {
  var tot = 0;
  Object.keys(ST.SC).forEach(function (wk) {
    var d = ST.SC[wk]; if (!d || !(d.dec || String(wk).indexOf(SK) === 0) || !wkBefore(wk, cut)) return;
    var v = d.teams && d.teams[team]; if (v == null) return;
    var n = typeof v === "number" ? v : v && typeof v.tot === "number" ? v.tot : 0;
    tot += n;
  });
  return Math.min(APPCAP, tot);
}

/* trivia and bauble parts of the app points (Board shows them in separate columns) */
function appSplit(team, cut) {
  var tr = 0, bb = 0;
  Object.keys(ST.SC).forEach(function (wk) {
    var d = ST.SC[wk]; if (!d || !(d.dec || String(wk).indexOf(SK) === 0) || !wkBefore(wk, cut)) return;
    var v = d.teams && d.teams[team]; if (v == null) return;
    if (typeof v === "number") { tr += v; return; }
    var b0 = typeof v.baub === "number" ? v.baub : 0; bb += b0; tr += (typeof v.tot === "number" ? v.tot : 0) - b0;
  });
  return { triv: tr, baub: bb };
}

/* ---------- standings ---------- */
function standings() { return memo("st", function () { return standAt(null); }); }
/* the tables as they stood before a day ("YYYY-MM-DD"), or now when cut is null */
function standAt(cut) {
  {
    var sq = squads(), tm = {}, ind = {};
    TEAMS.forEach(function (t) { tm[t] = { team: t, fx: 0, k: { ms: 0, ws: 0, md: 0, xd: 0 }, played: 0, w: 0, l: 0, wo: 0, sh: 0, att: 0, app: 0, total: 0 }; });
    TEAMS.forEach(function (t) { sq[t].forEach(function (id) { ind[id] = { id: id, team: t, g: gender(id), e: 0, mp: 0, w: 0, l: 0 }; }); });
    fxList().forEach(function (f) {
      if (!LIVE[f.status] || !f.pair || !f.res) return;
      if (cut && !(f.date && f.date < cut)) return;
      f.pair.forEach(function (t, i) {
        if (!tm[t]) return;
        var e = +f.res[t] || 0; tm[t].fx += e; tm[t].k[f.cat] += e;
        if (f.status === "PLAYED") { tm[t].played++; var won = f.games && f.games[0] ? (i === 0 ? f.games[0][0] > f.games[0][1] : f.games[0][1] > f.games[0][0]) : false; if (won) tm[t].w++; else tm[t].l++; }
        else if (f.status === "WALKOVER") tm[t].wo++; else tm[t].sh++;
        /* singles titles: points from singles actually played (no walkovers or shared) */
        if (f.status === "PLAYED" && (f.cat === "ms" || f.cat === "ws")) sideOf(f, t).forEach(function (id) {
          var x = ind[id] = ind[id] || { id: id, team: t, g: gender(id), e: 0, mp: 0, w: 0, l: 0 };
          x.e += e; x.mp++; if (f.games && f.games[0] && (i === 0 ? f.games[0][0] > f.games[0][1] : f.games[0][1] > f.games[0][0])) x.w++; else x.l++;
        });
      });
    });
    seasonSundays().forEach(function (d) { if (cut && d >= cut) return; TEAMS.forEach(function (t) { tm[t].att += attendancePts(d, t); }); });
    TEAMS.forEach(function (t) { var x = tm[t]; x.app = appPts(t, cut); var sp0 = appSplit(t, cut); x.triv = sp0.triv; x.baub = sp0.baub; x.fxPts = x.fx / 8; x.total = x.fx / 8 + x.att + x.app; x.fxShow = fmt(x.fx); x.totalShow = fmtN(x.total); });
    function rank(list, f) { list.sort(function (a, b) { return f(b) - f(a) || (b.w || 0) - (a.w || 0); }); var r = 0, prev = null; list.forEach(function (x, i) { var v = f(x); if (prev === null || v !== prev) r = i + 1; x.rk = r; prev = v; }); return list; }
    var teams = rank(TEAMS.map(function (t) { return tm[t]; }), function (x) { return x.total; });
    var ms = rank(Object.keys(ind).map(function (k) { return ind[k]; }).filter(function (x) { return x.g === "m" && (x.mp || sq[x.team].indexOf(x.id) >= 0); }), function (x) { return x.e; });
    var ws = rank(Object.keys(ind).map(function (k) { return ind[k]; }).filter(function (x) { return x.g === "f" && (x.mp || sq[x.team].indexOf(x.id) >= 0); }), function (x) { return x.e; });
    ms.concat(ws).forEach(function (x) { x.pts = x.e / 8; x.show = fmt(x.e); });
    var md = rank(TEAMS.map(function (t) { return { team: t, e: tm[t].k.md, pts: tm[t].k.md / 8, show: fmt(tm[t].k.md) }; }), function (x) { return x.e; });
    var xd = rank(TEAMS.map(function (t) { return { team: t, e: tm[t].k.xd, pts: tm[t].k.xd / 8, show: fmt(tm[t].k.xd) }; }), function (x) { return x.e; });
    var lf = pairs().map(function (p) { var o = { pair: p, key: pairKey(p[0], p[1]) }; CATS.forEach(function (c) { o[c] = left(p, c); }); o.all = CATS.reduce(function (s, c) { return s + o[c]; }, 0); return o; });
    return { teams: teams, ms: ms, ws: ws, md: md, xd: xd, left: lf, byTeam: tm };
  }
}
/* 13 Dec: places moved since before the latest day with results. +n = up n places, -n = down. 0 when new, level or nothing to compare. */
function moves() {
  return memo("mv", function () {
    var ds = {}; fxList().forEach(function (f) { if (LIVE[f.status] && f.date) ds[f.date] = 1; });
    var dl = Object.keys(ds).sort(); if (dl.length < 2) return null;
    var cut = dl[dl.length - 1], now = standings(), was = standAt(cut), out = { teams: {}, ms: {}, ws: {}, md: {}, xd: {} };
    var cmp = function (k, key, ok) { var pv = {}; was[k].forEach(function (x) { if (ok(x)) pv[x[key]] = x.rk; }); now[k].forEach(function (x) { if (pv[x[key]] != null && ok(x)) out[k][x[key]] = pv[x[key]] - x.rk; }); };
    cmp("teams", "team", function (x) { return x.total > 0; });
    cmp("ms", "id", function (x) { return x.mp > 0; }); cmp("ws", "id", function (x) { return x.mp > 0; });
    cmp("md", "team", function (x) { return x.e > 0; }); cmp("xd", "team", function (x) { return x.e > 0; });
    out.since = cut; return out;
  });
}
function move(k, key) { var m = moves(); return m && m[k] && m[k][key] || 0; }

/* ---------- trivia pick results (used by games.js) ---------- */
/* q: a pick question; sun: "YYYY-MM-DD". Returns {i: 0|1|-1, why} or null when that Sunday has no results yet */
function pickResult(q, sun) {
  if (!q || !sun) return null;
  var day = fxList().filter(function (f) { return f.status === "PLAYED" && f.date === sun && f.pair; });
  if (!day.length) return null;
  var v = [0, 0], what;
  if (q.k === "top" && q.ot) {
    /* 10 Dec: which team scores the most points of a kind that day (all four teams). Level at the top = void. */
    var kt = q.kind === "tot" ? null : q.kind; what = kt ? CAT[kt].n + " points" : "match points";
    var vv = q.ot.map(function () { return 0; });
    day.forEach(function (f) { if (kt && f.cat !== kt) return; q.ot.forEach(function (t, i) { if (f.res && f.res[t] != null && f.pair.indexOf(t) >= 0) vv[i] += +f.res[t] || 0; }); });
    var mx = Math.max.apply(null, vv), at = vv.filter(function (x) { return x === mx; }).length, ii = mx > 0 && at === 1 ? vv.indexOf(mx) : -1;
    return { i: ii, v: vv.map(function (x) { return x / 8; }), why: q.ot.map(function (t, i) { return F.tname(t) + " " + fmt(vv[i]); }).join(" · ") + " " + what + (ii < 0 ? (mx > 0 ? " (level at the top, void)" : " (none played, void)") : "") };
  }
  if (q.k === "tvt" && q.ot) {
    var kc = q.kind === "tot" ? null : q.kind;
    what = kc ? CAT[kc].n + " points" : "fixture points";
    day.forEach(function (f) { if (kc && f.cat !== kc) return; q.ot.forEach(function (t, i) { if (f.res && f.res[t] != null && f.pair.indexOf(t) >= 0) v[i] += +f.res[t] || 0; }); });
    var names = q.ot.map(F.tname);
  } else if (q.k === "cmp" && q.op) {
    var c = String(q.cat || "MS").toLowerCase(); what = CAT[c] ? CAT[c].n + " points" : "singles points";
    day.forEach(function (f) { if (f.cat !== c) return; f.pair.forEach(function (t) { sideOf(f, t).forEach(function (id) { var i = q.op.indexOf(id); if (i >= 0) v[i] += +(f.res && f.res[t]) || 0; }); }); });
    names = q.op.map(F.pname);
  } else return null;
  var i = v[0] > v[1] ? 0 : v[1] > v[0] ? 1 : -1;
  return { i: i, v: [v[0] / 8, v[1] / 8], why: names[0] + " " + fmt(v[0]) + " · " + names[1] + " " + fmt(v[1]) + " " + what + (i < 0 ? " (level, void)" : "") };
}

/* ---------- export ---------- */
window.WL = {
  cat: CAT, CATS: CATS, TEAMS: TEAMS, QUOTA: QUOTA, PTS: PTS, CAPS: CAPS, SUNDAYS: SUNDAYS, TZ: TZ,
  pts: pts, judge: judge, validScore: validScore, kindOf: kindOf,
  caps: CAPS, capOf: capOf, usage: usage, msMet: msMet, msPlayed: msPlayed, check: check,
  attendancePts: attendancePts, attCount: attCount, playedOn: playedOn, dayFinal: dayFinal, attendanceFor: attendanceFor, appPts: appPts, appSplit: appSplit,
  standings: standings, standAt: standAt, SKIPPED: SKIPPED, moves: moves, move: move, pickResult: pickResult,
  pairKey: pairKey, pairs: pairs, fid: fid, slots: slots, left: left, squads: squads, teamOf: teamOf, gender: gender, men: men, women: women, sundays: seasonSundays,
  fmt: fmt, fmtN: fmtN, slDate: slDate, now: nowMs,
  start: start, ready: ready, ver: function () { return VER; },
  state: ST, LIVE: LIVE, USED: USED
};
/* listeners start the first time league data is needed (not on every app open: saves database reads on the free plan) */
})();
