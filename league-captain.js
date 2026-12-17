/* What the Smash · December league · captains' side
   - Team availability: each captain says which squad players can play on the coming Sunday, by Saturday 11:59 PM (Sri Lanka time).
   - Line-up ideas (optional): a captain can suggest who plays which match.
   Both are SEALED: only that team's captain sees them until the Sunday 3 PM start. The Club Lead's phone never even asks for them before then.
   - Match-day plan (Club Lead, from Sunday 3 PM): legal matches for the pending fixture slots, court by court (3 courts, ~10-minute games, 3 PM to 6 PM).
     Never an illegal match, never a walkover. "Play this" opens the results desk's record sheet, pre-filled.
   Loaded after the main app and league-core.js (window.WL); works without WL using the small fallbacks below. */
(function () {
"use strict";
var A = window.WTS; if (!A) { console.warn("league-captain: app bridge missing"); return; }
var S = A.S, ACT = A.ACT, F = A.fn, esc = F.esc, tname = F.tname, pname = F.pname, toast = F.toast, render = F.render, soon = F.soon, openSheet = F.openSheet, checks = F.checks, segf = F.segf, cfg = F.cfg, isSA = F.isSA;

/* ---------- constants (same numbers as LEAGUE_CONTRACT.md) ---------- */
var TZ = 330 * 60000;                                   /* Sri Lanka is UTC+5:30 all year */
var SUNDAYS = ["2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27"];
var DECT = ["gladiators", "spartans", "samurais", "vikings"];
var CATS = ["ms", "ws", "md", "xd"];
var CATN = { ms: "Men's singles", ws: "Women's singles", md: "Men's doubles", xd: "Mixed doubles" };
var QUOTA = { ms: 12, ws: 3, md: 8, xd: 4 };            /* fixture slots per pair of teams */
var MAKE = { ms: { m: 1, f: 0 }, ws: { m: 0, f: 1 }, md: { m: 2, f: 0 }, xd: { m: 1, f: 1 } };
/* caps per player for the month: [total, per opponent team] (null = no per-opponent limit) */
var CAPS = { ms: { m: [12, 4] }, md: { m: [16, 6] }, xd: { m: [4, null], f: [12, 4] }, ws: { f: [9, 3] } };
var START_H = 15, END_H = 18, GAME_MIN = 10, COURTS = 3;
var MAXLINES = 12;
var DAYMAX_DEF = 7;
/* 16 Dec: at most 40 matches fit in a Sunday (fewer if fewer players come). From Day 3 what is left is split evenly over the Sundays left, up to 40 a day.
   Nothing is cut in advance: whatever is still unplayed after the last Sunday is settled then (Club Lead: Settle unplayed matches). */
var DAYCAP = 40, SKIP_FROM = "2026-12-20", SKIP = 0;                                    /* most matches one player gets on today's list (women on one-woman teams need about 7 a Sunday) */

/* ---------- time ---------- */
function now() { return Date.now() + (window.__wgSkew || 0); }
function at(date, hh, mm) { var p = date.split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2], hh, mm || 0) - TZ; }
function addDays(date, n) { var p = date.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)).toISOString().slice(0, 10); }
function slDate(ms) { return new Date(ms + TZ).toISOString().slice(0, 10); }
/* 6 Dec only (first week, app arrived late): lists close Sunday 12 noon. Every other week: Saturday 11:59 PM */
var NOON = { "2026-12-06": 1 };
function dueAt(d) { return NOON[d] ? at(d, 12, 0) : at(d, 0, 0); }
function dueTxt(d) { return NOON[d] ? "Sun 12 noon" : "Sat 11:59 PM"; }                 /* Saturday 11:59 PM is the last minute; Sunday 00:00 it locks */
function openAt(d) { return at(d, START_H, 0); }          /* Sunday 3 PM: the sealed lists open */
function endAt(d) { return at(d, END_H, 0); }
function left(ms) { var m = Math.max(0, Math.round(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60; return d ? d + "d " + h + "h" : h ? h + "h " + mi + "m" : mi + "m"; }
function hm(ms) { var d = new Date(ms + TZ), h = d.getUTCHours(), m = d.getUTCMinutes(); return ((h % 12) || 12) + ":" + (m < 10 ? "0" : "") + m + (h < 12 ? " AM" : " PM"); }
function dayLabel(d) { var x = new Date(d + "T00:00:00Z"), D = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]; return D[x.getUTCDay()] + " " + x.getUTCDate() + " " + M[x.getUTCMonth()]; }

/* ---------- state ---------- */
var FS = null, SEASON = null, LGD = null, SUBKEY = "", SUBS = [];
var MYAV = {}, MYLINES = {}, MYERR = "", MYPREV = null;                     /* captain: own team only */
var AV = {}, LINES = [], ATT = {}, PASTATT = null, FXD = null, OPENED = "";  /* Lead: only after Sunday 3 PM */
function sv() { return firebase.firestore.FieldValue.serverTimestamp(); }
function lead() { try { return cfg().superAdmin || ""; } catch (e) { return ""; } }
function isLeadish() { try { return !!S.me && isSA(); } catch (e) { return false; } }
function sundays() { return SEASON && SEASON.sundays && SEASON.sundays.length ? SEASON.sundays : SUNDAYS; }
function nCourts() { return (SEASON && +SEASON.courts) || COURTS; }
function decTeams() { return DECT.filter(function (t) { return A.TEAM[t] && !A.TEAM[t].archived; }); }
function squads() {
  var o = {};
  decTeams().forEach(function (t) { o[t] = ((LGD && LGD.squads && LGD.squads[t]) || []).filter(function (id) { return A.P[id] && !A.P[id].removed; }); });
  return o;
}
function teamOf(pid, sq) { var f = ""; sq = sq || squads(); Object.keys(sq).forEach(function (t) { if (sq[t].indexOf(pid) >= 0) f = t; }); return f; }
function capTeam(pid) { pid = pid || S.me; var f = ""; if (!pid) return ""; decTeams().forEach(function (t) { if (A.TEAM[t] && A.TEAM[t].captain === pid) f = t; }); return f; }
function sex(pid) { var p = A.P[pid]; return p && p.gender === "f" ? "f" : "m"; }
function pairKey(a, b) { return [a, b].sort().join("~"); }
function redraw() { try { soon(); } catch (e) { try { render(); } catch (e2) {} } }
function oops(e) { console.error(e); toast(e && e.code === "permission-denied" ? "Not allowed. The list may be locked, or the database rules need updating." : "Couldn't save. Check the internet and try again."); }
/* the Sunday a captain can still send a list for (before Saturday 11:59 PM) */
function nextOpen() { var t = now(), s = sundays(); for (var i = 0; i < s.length; i++) if (t < dueAt(s[i])) return s[i]; return ""; }
/* today, if today is a league Sunday */
function matchDay() { var d = slDate(now()); return sundays().indexOf(d) >= 0 ? d : ""; }
function revealed(d) { return !!d && now() >= openAt(d); }

/* ---------- fixtures: from league-core (WL) when it is there, else our own copy ---------- */
function fxList() {
  var src = null;
  try { if (window.WL && WL.state && WL.state.FX) src = WL.state.FX; } catch (e) {}
  if (!src || (Array.isArray(src) ? !src.length : !Object.keys(src).length)) src = FXD;
  if (!src) return [];
  if (Array.isArray(src)) return src.map(function (x) { return x; });
  return Object.keys(src).map(function (id) { var x = src[id]; if (x && !x.id) { x = Object.assign({ id: id }, x); } return x; });
}
function fidParts(fid) { var p = String(fid || "").split("_"); return { pair: (p[0] || "").split("~"), cat: p[1], n: +p[2] || 0 }; }
/* pending slots per pair+cat, lowest number first. Before the Lead creates the fixtures, every slot counts as pending (same ids). */
/* 16 Dec: why a match was moved. "time" (ran out of time) and "injury" are replayed first; "absent" (a team's player didn't come or the team wouldn't field one) goes last.
   New moves store moves: [{ d, why, team, side }]. The 12 moved on 13 Dec had no reason saved; the Club Lead gave them on 16 Dec (8, 9, 11, 12 not remembered: treated as time). */
var HIST_WHY = {
  "gladiators~samurais_md_3": { d: "2026-12-13", why: "absent", team: "samurais" },
  "gladiators~samurais_xd_1": { d: "2026-12-13", why: "time" },
  "gladiators~spartans_md_3": { d: "2026-12-13", why: "injury", team: "gladiators" },
  "gladiators~spartans_md_4": { d: "2026-12-13", why: "injury", team: "gladiators" },
  "gladiators~spartans_ms_6": { d: "2026-12-13", why: "injury", team: "gladiators" },
  "gladiators~vikings_ms_5": { d: "2026-12-13", why: "injury", team: "gladiators" },
  "samurais~spartans_md_3": { d: "2026-12-13", why: "absent", team: "samurais" },
  "samurais~spartans_ms_4": { d: "2026-12-13", why: "absent", team: "samurais" },
  "samurais~spartans_ms_5": { d: "2026-12-13", why: "absent", team: "samurais" },
  "samurais~vikings_md_3": { d: "2026-12-13", why: "absent", team: "samurais" },
  "spartans~vikings_ms_4": { d: "2026-12-13", why: "absent", team: "both" },
  "spartans~vikings_ms_6": { d: "2026-12-13", why: "absent", team: "both" }
};
function moveWhys(x) {
  var o = (x && x.moves || []).slice(), seen = {};
  o.forEach(function (m) { seen[m.d] = 1; });
  var h = x && HIST_WHY[x.id]; if (h && !seen[h.d]) { o.push(h); seen[h.d] = 1; }
  movedOf(x).forEach(function (d) { if (!seen[d]) { o.push({ d: d, why: "time" }); seen[d] = 1; } });
  return o.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
}
/* 0 = replay first (time or injury), 1 = never moved, 2 = moved because of absence (last) */
function moveRank(x) { var w = moveWhys(x); if (!w.length) return 1; return w[w.length - 1].why === "absent" ? 2 : 0; }
/* the Sundays a match was moved away from: new moves keep movedOn; earlier ones are read from the match's history ("Not played on 13 Dec") */
function movedOf(x) {
  var o = (x && x.movedOn || []).slice(), MONS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
  (x && x.audit || []).forEach(function (a) { var m = /^Not played on (\d{1,2}) ([A-Z][a-z]{2})/.exec(a && a.what || ""); if (m && MONS[m[2]]) { var d = "2026-" + ("0" + MONS[m[2]]).slice(-2) + "-" + ("0" + m[1]).slice(-2); if (o.indexOf(d) < 0) o.push(d); } });
  return o.sort();
}
function pendingSlots(list) {
  var o = {}, have = list && list.length;
  if (have) list.forEach(function (x) { var f = fidParts(x.id), cat = x.cat || f.cat, pk = x.pair ? pairKey(x.pair[0], x.pair[1]) : f.pair.join("~"); if (x.status !== "PENDING") return; (o[pk + "|" + cat] = o[pk + "|" + cat] || []).push({ id: x.id, n: +x.n || f.n, rk: moveRank(x) }); });
  else {
    var ts = decTeams();
    ts.forEach(function (a, i) { ts.slice(i + 1).forEach(function (b) { var pk = pairKey(a, b); CATS.forEach(function (c) { var arr = o[pk + "|" + c] = []; for (var n = 1; n <= QUOTA[c]; n++) arr.push({ id: pk + "_" + c + "_" + n, n: n }); }); }); });
  }
  /* 16 Dec: within each pair and type, matches moved for time or injury come first and matches moved because of absence come last */
  Object.keys(o).forEach(function (k) { o[k].sort(function (a, b) { return (a.rk == null ? 1 : a.rk) - (b.rk == null ? 1 : b.rk) || a.n - b.n || (a.id < b.id ? -1 : 1); }); });
  return o;
}

/* ============================================================
   THE PLANNER (pure: no database, no screen). Also used by the tests.
   in: { teams, squads:{t:[pid]}, gender:{pid:"m"|"f"}, present:{t:[pid]}, fx:[fixture docs], lines:[dlLine docs], seen:{pid: Sundays present so far},
         slots: rows of games left today, courts, check: optional WL.check }
   out: { queue:[{slot,court,fid,pair,cat,side,cap}], extra:[...], blocked:[{pair,cat,left,why}] }
   ============================================================ */
function plan(inp) {
  var teams = inp.teams, gender = inp.gender, slots = inp.slots, courts = inp.courts || COURTS;
  var present = {}; teams.forEach(function (t) { present[t] = (inp.present[t] || []).filter(function (p) { return (inp.squads[t] || []).indexOf(p) >= 0; }).sort(); });
  /* usage so far: PLAYED + SCHEDULED */
  var U = {}, APP = {}, MSP = {};
  function u(p, c) { var k = p + "|" + c; return U[k] || (U[k] = { tot: 0, by: {} }); }
  function use(side, pair, cat) {
    var a = pair[0], b = pair[1];
    [a, b].forEach(function (t) { var opp = t === a ? b : a; (side[t] || []).forEach(function (p) { var x = u(p, cat); x.tot++; x.by[opp] = (x.by[opp] || 0) + 1; APP[p] = (APP[p] || 0) + 1; }); });
    if (cat === "ms" && side[a] && side[b] && side[a].length === 1 && side[b].length === 1) MSP[[side[a][0], side[b][0]].sort().join("|")] = 1;
  }
  (inp.fx || []).forEach(function (x) { if ((x.status === "PLAYED" || x.status === "SCHEDULED") && x.side && x.pair) { var f = fidParts(x.id); use(x.side, x.pair, x.cat || f.cat); } });
  var DAYMAX = inp.dayMax || 0, TOD0 = {}, URG = inp.urg || {};
  function capOk(p, cat, opp) { var c = CAPS[cat] && CAPS[cat][gender[p] === "f" ? "f" : "m"]; if (!c) return false; if (DAYMAX && (TOD0[p] || 0) >= DAYMAX + (URG[p] === 2 && (cat === "ms" || cat === "ws") ? 3 : 0)) return false; var x = u(p, cat); return x.tot < c[0] && (c[1] == null || (x.by[opp] || 0) < c[1]); }
  function elig(t, opp, cat, s) { return present[t].filter(function (p) { return (gender[p] === "f" ? "f" : "m") === s && capOk(p, cat, opp); }); }
  function combos(arr, k) { var o = []; if (k === 1) return arr.map(function (x) { return [x]; }); for (var i = 0; i < arr.length; i++) for (var j = i + 1; j < arr.length; j++) o.push([arr[i], arr[j]]); return o; }
  function sides(t, opp, cat) {
    var mk = MAKE[cat], men = mk.m ? combos(elig(t, opp, cat, "m"), mk.m) : [[]], wom = mk.f ? combos(elig(t, opp, cat, "f"), mk.f) : [[]], o = [];
    men.forEach(function (m) { wom.forEach(function (w) { o.push(m.concat(w)); }); }); return o;
  }
  function lineups(g) {
    var a = g.pair[0], b = g.pair[1], sa = sides(a, b, g.cat), sb = sides(b, a, g.cat), o = [];
    sa.forEach(function (x) { sb.forEach(function (y) {
      if (g.cat === "ms" && MSP[[x[0], y[0]].sort().join("|")]) return;
      var side = {}; side[a] = x; side[b] = y; o.push(side);
    }); });
    return o;
  }
  /* why a group with slots left has no legal match today */
  function why(g) {
    var a = g.pair[0], b = g.pair[1], mk = MAKE[g.cat], out = [];
    [a, b].forEach(function (t) {
      var opp = t === a ? b : a, m = present[t].filter(function (p) { return gender[p] !== "f"; }).length, f = present[t].filter(function (p) { return gender[p] === "f"; }).length;
      if (m < mk.m || f < mk.f) out.push(TN(t) + (mk.f && f < mk.f ? " have no woman here" : mk.m === 2 ? " have fewer than 2 men here" : " have no man here"));
      else if (elig(t, opp, g.cat, "m").length < mk.m || elig(t, opp, g.cat, "f").length < mk.f) out.push(TN(t) + ": the players here have reached their limit for this");
    });
    if (!out.length && g.cat === "ms") out.push("every singles pairing possible today has already been played");
    return out.join("; ") || "no legal line-up today";
  }
  function TN(t) { return inp.tname ? inp.tname(t) : t; }
  /* captain line-up ideas: {t: [{pk, cat, pids(sorted), used}]} */
  var IDEA = [];
  (inp.lines || []).forEach(function (l) { var f = fidParts(l.fid); if (l.pids && l.pids.length) IDEA.push({ team: l.team, pk: f.pair.join("~"), cat: f.cat, key: l.pids.slice().sort().join(","), used: false }); });
  function ideaFor(t, pk, cat, pids) { var k = pids.slice().sort().join(","); for (var i = 0; i < IDEA.length; i++) { var x = IDEA[i]; if (!x.used && x.team === t && x.pk === pk && x.cat === cat && x.key === k) return x; } return null; }
  /* players who will likely miss later Sundays: one extra match per such player in each group they can play today */
  function urgBonus(pr, cat) { var mk = MAKE[cat], n = 0; pr.forEach(function (t) { var opp = t === pr[0] ? pr[1] : pr[0]; present[t].forEach(function (p) { if (URG[p] === 2 && ((gender[p] === "f" ? mk.f : mk.m) > 0) && capOk(p, cat, opp)) n += (cat === "ms" || cat === "ws") ? 2 : 0; }); }); return n; }
  /* groups: pending slots for pairs where both teams are in the league */
  var PS = pendingSlots(inp.fx || []), G = [];
  Object.keys(PS).sort().forEach(function (k) { var pk = k.split("|")[0], cat = k.split("|")[1], pr = pk.split("~"); if (teams.indexOf(pr[0]) < 0 || teams.indexOf(pr[1]) < 0 || !PS[k].length) return; var lf = PS[k].length; if (inp.share) lf = Math.min(lf, Math.max(0, inp.share(pk, cat)) + (inp.capLeft ? 0 : urgBonus(pr, cat))); if (inp.capLeft) lf = Math.min(lf, Math.max(0, inp.capLeft(pk, cat))); if (lf <= 0) return; G.push({ key: k, pk: pk, pair: pr, cat: cat, slots: PS[k].slice(), left: lf, left0: lf }); });
  var seen = inp.seen || {}, maxN = Math.max(0, inp.maxN != null ? Math.min(inp.maxN, slots * courts) : slots * courts), chosen = [], TOD = TOD0;
  function sum(arr, f) { var s = 0; arr.forEach(function (x) { s += f(x); }); return s; }
  function legal(g, side) { if (!inp.check) return true; try { var r = inp.check({ id: g.slots[0].id, pair: g.pair, cat: g.cat, status: "PENDING" }, side); return !(r && r.length); } catch (e) { return true; } }
  while (chosen.length < maxN) {
    var best = null;
    G.forEach(function (g) {
      if (!g.left) return;
      var L = lineups(g).filter(function (sd) { return legal(g, sd); });
      g.n = L.length; if (!L.length) return;
      /* scarce legal pairings first; then the group with more slots left; then stable order */
      /* even progress across match types first (so mixed doubles aren't squeezed out), then scarce legal pairings, then more slots left */
      var pg = 1 - g.left / g.left0, pb = best ? 1 - best.g.left / best.g.left0 : 0;
      if (!best || pg < pb - 1e-9 || (Math.abs(pg - pb) < 1e-9 && (L.length < best.L.length || (L.length === best.L.length && g.left > best.g.left)))) best = { g: g, L: L };
    });
    if (!best) break;
    var g = best.g, a = g.pair[0], b = g.pair[1];
    var ranked = best.L.map(function (sd) {
      var all = sd[a].concat(sd[b]), ia = ideaFor(a, g.pk, g.cat, sd[a]), ib = ideaFor(b, g.pk, g.cat, sd[b]);
      return { sd: sd, ideas: (ia ? 1 : 0) + (ib ? 1 : 0), ia: ia, ib: ib, urg: sum(all, function (p) { return URG[p] || 0; }) * (g.cat === "ms" || g.cat === "ws" ? 2 : 1), tod: Math.max.apply(null, all.map(function (p) { return TOD[p] || 0; })), tsum: sum(all, function (p) { return TOD[p] || 0; }), app: sum(all, function (p) { return APP[p] || 0; }), fut: sum(all, function (p) { return seen[p] || 0; }), id: all.slice().sort().join(",") };
    }).sort(function (x, y) { return y.ideas - x.ideas || y.urg - x.urg || x.tod - y.tod || x.tsum - y.tsum || x.app - y.app || x.fut - y.fut || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0); });
    var r = ranked[0], slot = g.slots.shift(); g.left--;
    if (r.ia) r.ia.used = true; if (r.ib) r.ib.used = true;
    use(r.sd, g.pair, g.cat);
    players({ side: r.sd }).forEach(function (p) { TOD[p] = (TOD[p] || 0) + 1; });
    chosen.push({ fid: slot.id, pair: g.pair.slice(), cat: g.cat, side: r.sd, cap: r.ideas, order: chosen.length });
  }
  var blocked = [];
  G.forEach(function (g) { if (g.left > 0) { var L = lineups(g); if (!L.length) blocked.push({ pair: g.pair, cat: g.cat, left: g.left, why: why(g) }); } });
  /* pack into rows of courts: no player twice in a row of games; busiest players first; a rest between games when possible */
  var load = {}; chosen.forEach(function (m) { players(m).forEach(function (p) { load[p] = (load[p] || 0) + 1; }); });
  var cc = {}, ci = {}; chosen.forEach(function (m) { cc[m.cat] = (cc[m.cat] || 0) + 1; }); chosen.forEach(function (m) { ci[m.cat] = (ci[m.cat] || 0) + 1; m.cp = (ci[m.cat] - 0.5) / cc[m.cat]; });
  var todo = chosen.slice(), queue = [], prev = {};
  for (var s = 0; s < slots && todo.length; s++) {
    todo.sort(function (x, y) { return x.cp - y.cp || mx(y) - mx(x) || x.order - y.order; });
    var busy = {}, row = [];
    [true, false].forEach(function (rest) {
      for (var i = 0; i < todo.length && row.length < courts; i++) {
        var m = todo[i], ps = players(m);
        if (m._in || ps.some(function (p) { return busy[p] || (rest && prev[p]); })) continue;
        ps.forEach(function (p) { busy[p] = 1; }); m._in = 1; row.push(m);
      }
    });
    row.forEach(function (m, c) { ps2(m); queue.push({ slot: s, court: c + 1, fid: m.fid, pair: m.pair, cat: m.cat, side: m.side, cap: m.cap }); });
    todo = todo.filter(function (m) { return !m._in; }); prev = busy;
  }
  function ps2(m) { players(m).forEach(function (p) { load[p]--; }); }
  function mx(m) { var v = 0; players(m).forEach(function (p) { v = Math.max(v, load[p] || 0); }); return v; }
  return { queue: queue, extra: todo.map(function (m) { return { fid: m.fid, pair: m.pair, cat: m.cat, side: m.side, cap: m.cap }; }), blocked: blocked, groups: G.length };
}
function players(m) { var o = []; Object.keys(m.side).forEach(function (t) { o = o.concat(m.side[t]); }); return o; }

/* ---------- live data: only what this person is allowed to see, only when they need it ---------- */
function ensure() {
  if (!window.firebase || !A.db || !S.me) return;
  if (!FS) { try { FS = firebase.firestore(); } catch (e) { return; } }
  var t = capTeam(), lead = isLeadish(), md = matchDay();
  if (!t && !lead) { stop(); return; }
  var d = t ? nextOpen() : "";
  var see = (lead || t) && md && revealed(md) ? md : "";      /* the Lead (and from 14 Dec the captains, who now help run the day) read the lists only from Sunday 3 PM, once they are no longer sealed */
  var key = [S.me, t, d, see].join("|");
  if (key === SUBKEY) return;
  stop(); SUBKEY = key;
  SUBS.push(FS.doc("dl/dec26").onSnapshot(function (x) { SEASON = x.exists ? x.data() : null; redraw(); }, function (e) { console.warn("dl", e && e.code); }));
  SUBS.push(FS.doc("lg/dec26").onSnapshot(function (x) { LGD = x.exists ? x.data() : null; redraw(); }, function (e) { console.warn("lg", e && e.code); }));
  if (t && d) {
    try { var su0 = WL.sundays(), pi = su0.indexOf(d) - 1; if (pi >= 0) FS.doc("dlAvail/" + su0[pi] + "_" + t).get().then(function (x) { MYPREV = x.exists ? x.data() : null; }, function () {}); } catch (e) {}
    SUBS.push(FS.doc("dlAvail/" + d + "_" + t).onSnapshot(function (x) { MYAV[d] = x.exists ? x.data() : false; MYERR = ""; redraw(); }, function (e) { MYERR = (e && e.code) || "error"; MYAV[d] = false; redraw(); }));
    SUBS.push(FS.collection("dlLine").where("team", "==", t).where("date", "==", d).onSnapshot(function (q) { var o = []; q.docs.forEach(function (x) { o.push(Object.assign({ id: x.id }, x.data())); }); MYLINES[d] = o; redraw(); }, function (e) { console.warn("dlLine", e && e.code); MYLINES[d] = []; }));
  }
  if (see) {
    OPENED = see; AV = {}; LINES = []; ATT = {};
    decTeams().forEach(function (tt) {
      SUBS.push(FS.doc("dlAvail/" + see + "_" + tt).onSnapshot(function (x) { AV[tt] = x.exists ? x.data() : false; redraw(); }, function (e) { console.warn("dlAvail", e && e.code); AV[tt] = false; }));
    });
    SUBS.push(FS.collection("dlLine").where("date", "==", see).onSnapshot(function (q) { LINES = q.docs.map(function (x) { return Object.assign({ id: x.id }, x.data()); }); redraw(); }, function (e) { console.warn("dlLine", e && e.code); }));
    SUBS.push(FS.doc("dlAtt/" + see).onSnapshot(function (x) { ATT[see] = x.exists ? x.data() : false; redraw(); }, function (e) { console.warn("dlAtt", e && e.code); }));
    loadFx(true);
    if (!PASTATT) FS.collection("dlAtt").get().then(function (q) { PASTATT = {}; q.docs.forEach(function (x) { var a = x.data(); if (a && a.date && a.date < see && a.present) Object.keys(a.present).forEach(function (p) { if (a.present[p]) PASTATT[p] = (PASTATT[p] || 0) + 1; }); }); redraw(); }, function () { PASTATT = {}; });
  }
}
function stop() { SUBS.forEach(function (f) { try { f(); } catch (e) {} }); SUBS = []; SUBKEY = ""; }
var FXSUB = null;
function loadFx(live) {
  if (!FS) return Promise.resolve();
  try { if (window.WL && WL.state && WL.state.FX && Object.keys(WL.state.FX).length) return Promise.resolve(); } catch (e) {}
  if (live) { if (!FXSUB) FXSUB = FS.collection("dlFx").onSnapshot(function (q) { FXD = {}; q.docs.forEach(function (x) { FXD[x.id] = x.data(); }); redraw(); }, function (e) { console.warn("dlFx", e && e.code); }); return Promise.resolve(); }
  if (FXD) return Promise.resolve();
  return FS.collection("dlFx").get().then(function (q) { FXD = {}; q.docs.forEach(function (x) { FXD[x.id] = x.data(); }); }, function () { FXD = FXD || {}; });
}

/* ---------- the Lead's view of a Sunday (only after 3 PM) ---------- */
function presentFor(d) {
  var sq = squads(), out = {}, src = {}, att = ATT[d];
  decTeams().forEach(function (t) {
    if (att && att.present) { out[t] = sq[t].filter(function (p) { return !!att.present[p] || !!(att.otw && att.otw[p]); }); src[t] = "att"; }   /* 14 Dec: players on the way are planned for too; their matches wait lower in the list */
    else if (AV[t] && AV[t].avail) { out[t] = sq[t].filter(function (p) { return AV[t].avail.indexOf(p) >= 0; }); src[t] = "avail"; }
    else { out[t] = []; src[t] = "none"; }
  });
  return { present: out, src: src };
}
function suggestions(d) {
  d = d || matchDay();
  if (!d) return { none: "Not a league Sunday." };
  if (!revealed(d) || OPENED !== d) return { sealed: true, opens: openAt(d) };
  var pr = presentFor(d), gender = {}, sq = squads();
  Object.keys(sq).forEach(function (t) { sq[t].forEach(function (p) { gender[p] = sex(p); }); });
  var t0 = Math.max(0, Math.ceil((now() - openAt(d)) / (GAME_MIN * 60000))), rows = (END_H - START_H) * 60 / GAME_MIN - t0;
  rows = Math.max(3, rows);
  var chk = null; try { if (window.WL && typeof WL.check === "function") chk = WL.check; } catch (e) {}
  /* today's fair share. 6 Dec: by the end of Sunday k of 4, a pair uses at most ceil(quota x k/4) of each match type.
     14 Dec (from 20 Dec): each pair and type plays quota minus 1 in all; what is left is split evenly over the Sundays left, and today's total is capped at 40 */
  var share = null, capLeft = null, maxN = null;
  try {
    var suns = WL.sundays(), kk = suns.indexOf(d) + 1 || 1, usedN = {}, onToday = 0;
    fxList().forEach(function (x) { if (x.status !== "PENDING" && x.pair) { var key = WL.pairKey(x.pair[0], x.pair[1]) + "|" + (x.cat || fidParts(x.id).cat); usedN[key] = (usedN[key] || 0) + 1; if (x.date === d) onToday++; } });
    if (d >= SKIP_FROM) {
      var Ls = suns.length - kk + 1, R = {}, base = {}, tot = 0, sumBase = 0, prs = WL.pairs ? WL.pairs() : [];
      prs.forEach(function (p) { CATS.forEach(function (c) { var key = WL.pairKey(p[0], p[1]) + "|" + c, r = Math.max(0, QUOTA[c] - SKIP - (usedN[key] || 0)); R[key] = r; tot += r; }); });
      /* today's target: an even split of what is left, never more than 40 for the whole day */
      var target = Math.min(DAYCAP, Math.ceil(tot / Ls)), pairLeft = {};
      Object.keys(R).forEach(function (key) { base[key] = Math.floor(R[key] / Ls); sumBase += base[key]; var pk = key.split("|")[0]; pairLeft[pk] = (pairLeft[pk] || 0) + R[key]; });
      /* the odd ones go first to the pairs with the most matches left */
      var odd = Object.keys(R).filter(function (key) { return R[key] - base[key] * Ls > 0; }).sort(function (x, y) { var px = x.split("|")[0], py = y.split("|")[0]; return pairLeft[py] - pairLeft[px] || (R[y] - base[y] * Ls) - (R[x] - base[x] * Ls) || (x < y ? -1 : 1); });
      for (var i = 0; i < odd.length && sumBase < target; i++) { base[odd[i]]++; sumBase++; }
      share = function (pk, cat) { var pp = pk.split("~"), key = WL.pairKey(pp[0], pp[1]) + "|" + cat; return base[key] || 0; };
      capLeft = function (pk, cat) { var pp = pk.split("~"), key = WL.pairKey(pp[0], pp[1]) + "|" + cat; return R[key] || 0; };
      maxN = Math.max(0, DAYCAP - onToday);
    } else share = function (pk, cat) { var pp = pk.split("~"), key = WL.pairKey(pp[0], pp[1]) + "|" + cat; return Math.ceil(WL.QUOTA[cat] * kk / suns.length) - (usedN[key] || 0); };
  } catch (e) { share = null; capLeft = null; maxN = null; }
  var urg = urgency(d);
  var r = plan({ urg: urg, dayMax: DAYMAX_DEF, share: share, capLeft: capLeft, maxN: maxN, teams: decTeams(), squads: sq, gender: gender, present: pr.present, fx: fxList(), lines: LINES.filter(function (l) { return l.date === d; }), seen: PASTATT || {}, slots: rows, courts: nCourts(), check: chk, tname: tname });
  /* 16 Dec: moved for time or injury first in the day's order, moved because of absence last */
  try { var FXM = {}; fxList().forEach(function (x) { FXM[x.id] = x; }); var lastOf = function (m) { return FXM[m.fid] ? moveRank(FXM[m.fid]) : 1; };
    ["queue", "extra"].forEach(function (k) { if (r[k]) r[k] = r[k].map(function (m, i) { return [m, i]; }).sort(function (a, b) { return lastOf(a[0]) - lastOf(b[0]) || a[1] - b[1]; }).map(function (p) { return p[0]; }); }); } catch (e) {}
  r.src = pr.src; r.present = pr.present; r.date = d; r.t0 = openAt(d) + t0 * GAME_MIN * 60000; r.fixtures = fxList().length;
  return r;
}

/* ---------- cards on Home ---------- */
function css() {
  if (document.getElementById("wlccss")) return;
  var s = document.createElement("style"); s.id = "wlccss";
  s.textContent = [
    ".wlc{display:flex;flex-direction:column;gap:8px;order:1;min-width:0}",
    ".wlc>span,.wlc>b{white-space:normal;overflow-wrap:anywhere;max-width:100%}",
    ".wlc-k{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--lime,#B6F23A)}",
    ".wlc-t{font-size:17px;font-weight:800;line-height:1.25}",
    ".wlc-st{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;background:rgba(244,197,66,.14);color:var(--gold,#F4C542)}",
    ".wlc-st.ok{background:rgba(182,242,58,.14);color:var(--lime,#B6F23A)}",
    ".wlc-row{display:flex;gap:8px;flex-wrap:wrap}",
    ".wlc-lock{font-size:12px;color:var(--sub,#a9a9c8)}",
    ".wlc-h{margin:14px 0 6px;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--lime,#B6F23A)}",
    ".wlc-slot{margin:10px 0 4px;font-size:13px;font-weight:800;color:var(--gold,#F4C542)}",
    ".wlc-m{display:flex;align-items:center;gap:10px;padding:10px 12px;margin:0 0 6px;border-radius:14px;background:var(--surface2,#1e1e36);border:1px solid var(--edge,#2a2a48)}",
    ".wlc-m .who{display:block;flex:1;min-width:0;font-size:13px;line-height:1.35}",
    ".wlc-m .who b{display:inline;font-size:14px}",
    ".wlc-m .who small{display:block;font-size:11px;color:var(--sub,#a9a9c8)}",
    ".wlc-m .ct{flex:none;width:34px;text-align:center;font-size:10px;font-weight:800;color:var(--sub,#a9a9c8)}",
    ".wlc-m .ct b{display:block;font-size:17px;color:#fff}",
    ".wlc-m .btn{flex:none}",
    ".wlc-tag{display:inline-block;font-style:normal;margin-left:4px;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;background:rgba(182,242,58,.16);color:var(--lime,#B6F23A)}",
    ".wlc-team{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--edge,#2a2a48);font-size:13px}",
    ".wlc-team span{color:var(--sub,#a9a9c8);font-size:12px;text-align:right}",
    ".wlc-bl{padding:6px 0;border-bottom:1px solid var(--edge,#2a2a48);font-size:12.5px}",
    ".wlc-bl small{display:block;color:var(--sub,#a9a9c8)}",
    ".wlc-line{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--edge,#2a2a48);font-size:13px}",
    ".wlc-line span{flex:1}",
    ".wlc-lat{display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px 8px;padding:8px 0;border-bottom:1px solid var(--edge,#2a2a48)}",
    ".wlc-lat b{flex:1 0 100%;font-size:13.5px}",
    ".wlc-lat label{display:flex;flex-direction:column;gap:2px;flex:1;min-width:88px}",
    ".wlc-lat small{font-size:10.5px;font-weight:800;color:var(--sub,#a9a9c8);text-transform:uppercase;letter-spacing:.04em}",
    ".wlc-lat select{padding:7px 6px;border-radius:10px;background:var(--surface2,#1b1b30);color:#fff;border:1px solid var(--edge,#2a2a48);font:600 13px Poppins,sans-serif}"
  ].join("\n");
  document.head.appendChild(s);
}
function captainBlock() {
  var t = capTeam(); if (!t) return "";
  var d = nextOpen(); if (!d) return "";
  var mine = MYAV[d], lines = MYLINES[d] || [], n = (squads()[t] || []).length, msLeft = dueAt(d) - now();
  var st = mine === undefined ? '<span class="wlc-st">Checking…</span>'
    : mine && mine.avail ? '<span class="wlc-st ok">✓ Sent · ' + mine.avail.length + " of " + n + " available</span>"
    : '<span class="wlc-st">Not sent yet</span>';
  return '<div class="card wlc" id="wlcCap"><span class="wlc-k">Captain · ' + esc(tname(t)) + '</span><b class="wlc-t">Who can play on ' + esc(dayLabel(d)) + "?</b>" +
    '<span class="small muted">Send by ' + dueTxt(d) + ' · ' + esc(left(msLeft)) + " left</span>" + st +
    (MYERR ? '<span class="tiny muted">Couldn\'t check what you sent. Pull to refresh.</span>' : "") +
    '<div class="wlc-row"><button type="button" class="btn sm" data-act="wlcAvail">' + (mine && mine.avail ? "Change availability" : "Set availability") + '</button>' +
    '<button type="button" class="btn sm ghost" data-act="wlcLines">Line-up ideas' + (lines.length ? " (" + lines.length + ")" : "") + "</button>" + (window.WL && WL.limitsSheet ? '<button type="button" class="btn sm ghost" data-act="wllimits" data-v="' + t + '">Limits left</button>' : "") + "</div>" +
    '<span class="wlc-lock">🔒 Sealed: only you can see this until Sunday 3 PM. The Club Lead can\'t see it either.</span></div>';
}
/* 16 Dec: on match day a captain gets the same way into today's matches as the Club Lead */
function capDayBlock() {
  if (isLeadish() || !capTeam()) return "";
  var d = matchDay(); if (!d || now() >= at(addDays(d, 1), 0, 0)) return "";
  return '<div class="card wlc"><span class="wlc-k">Match day · ' + esc(dayLabel(d)) + '</span><b class="wlc-t">Today\'s matches</b><span class="small muted">Attendance, the list, scores, players and moving matches.</span>' +
    '<div class="wlc-row"><button type="button" class="btn sm" data-act="wlgo" data-v="tracker">Today\'s matches</button></div></div>';
}
function leadBlock() {
  if (!isLeadish()) return "";
  var d = matchDay(); if (!d) return "";
  if (now() >= at(addDays(d, 1), 0, 0)) return "";
  if (!revealed(d)) return '<div class="card wlc"><span class="wlc-k">Match day · ' + esc(dayLabel(d)) + '</span><b class="wlc-t">Match suggestions open at 3 PM</b><span class="small muted">Captains\' availability and line-up ideas stay sealed until then, for you too. ' + esc(left(openAt(d) - now())) + " to go.</span><div class=\"wlc-row\"><button type=\"button\" class=\"btn sm ghost\" data-act=\"wlgo\" data-v=\"tracker\">Today\'s matches</button></div></div>";
  var r = suggestions(d), n = r.queue ? r.queue.length : 0;
  return '<div class="card wlc"><span class="wlc-k">Match day · ' + esc(dayLabel(d)) + '</span><b class="wlc-t">' + (n ? n + " legal match" + (n === 1 ? "" : "es") + " possible right now" : "No legal matches possible right now") + '</b><span class="small muted">Built from ' + (ATT[d] ? "today's check-in" : "the captains' lists") + ". Never a walkover, never a rule broken.</span>" +
    '<div class="wlc-row"><button type="button" class="btn sm" data-act="wlgo" data-v="tracker">Today\'s matches</button></div></div>';
}
/* captains' notes on later Sundays: s = sure, m = 50-50, u = not sure (or not set), x = can't come */
var LATER = { s: { n: "Sure", w: 1 }, m: { n: "50-50", w: 0.5 }, u: { n: "Not sure", w: 0.75 }, x: { n: "Can't come", w: 0 } };
function laterDays(d) { try { return WL.sundays().filter(function (x) { return x > d; }); } catch (e) { return []; } }
function urgency(d) {
  var rest = laterDays(d), o = {}; if (!rest.length) return o;
  Object.keys(AV || {}).forEach(function (t) { var lt = AV[t] && AV[t].later || {}; Object.keys(lt).forEach(function (p) { var e = 0; rest.forEach(function (x) { e += (LATER[(lt[p] || {})[x]] || LATER.u).w; }); o[p] = e <= 0.01 ? 2 : e < rest.length * 0.6 ? 1 : 0; }); });
  return o;
}
function captainCard() {
  try { css(); ensure(); return capDayBlock() + captainBlock() + leadBlock(); } catch (e) { console.warn("league-captain", e); return ""; }
}

/* ---------- sheets ---------- */
function picked(form, name) { return Array.prototype.filter.call(form.querySelectorAll('input[name="' + name + '"]'), function (x) { return x.checked; }).map(function (x) { return x.value; }); }
function availSheet() {
  var t = capTeam(), d = nextOpen(); if (!t || !d) return toast("Nothing to send right now.");
  var sq = squads()[t] || [], mine = MYAV[d] && MYAV[d].avail ? MYAV[d].avail : null;
  if (!sq.length) return toast("Your December squad isn't set yet. Ask the Club Lead.");
  var opts = sq.map(function (p) { return { v: p, l: esc(pname(p)) + (sex(p) === "f" ? ' <small class="muted">(woman)</small>' : "") }; });
  var rest = laterDays(d), prev = (MYAV[d] && MYAV[d].later) || (MYPREV && MYPREV.later) || {};
  var lat = !rest.length ? "" : '<div class="wlc-h" style="margin-top:14px">Later Sundays</div><p class="small muted" style="margin:0 0 8px">Optional. How likely is each player to come? Players who will miss later Sundays get their matches first today.</p>' + sq.map(function (p) {
    return '<div class="wlc-lat"><b>' + esc(pname(p)) + "</b>" + rest.map(function (x) { var v = (prev[p] || {})[x] || "u"; return '<label><small>' + esc(dayLabel(x).replace(/^Sun(day)? /, "")) + '</small><select name="lt_' + p + "_" + x + '">' + ["s", "m", "u", "x"].map(function (k) { return '<option value="' + k + '"' + (k === v ? " selected" : "") + ">" + LATER[k].n + "</option>"; }).join("") + "</select></label>"; }).join("") + "</div>";
  }).join("");
  openSheet("Who can play · " + dayLabel(d), '<p class="small" style="margin:0 0 8px">Tick everyone who can play on Sunday from 3 PM. Players you leave unticked won\'t be put in any match.</p><p class="small muted" style="margin:0 0 10px">You can change this until ' + dueTxt(d) + '. Only you can see it until Sunday 3 PM.</p>' + checks("av", opts, mine || []) + lat, function (f) {
    if (now() >= dueAt(d)) return "This list closed at " + dueTxt(d) + ".";
    var av = picked(f, "av").filter(function (p) { return sq.indexOf(p) >= 0; }), later = {};
    sq.forEach(function (p) { rest.forEach(function (x) { var el = f.querySelector('select[name="lt_' + p + "_" + x + '"]'), v = el ? el.value : "u"; if (v && v !== "u") { later[p] = later[p] || {}; later[p][x] = v; } }); });
    return FS.doc("dlAvail/" + d + "_" + t).set({ date: d, team: t, avail: av, later: later, at: sv() }).then(function () { MYAV[d] = { date: d, team: t, avail: av, later: later }; return "Sent: " + av.length + " of " + sq.length + " available. Sealed until Sunday 3 PM."; }, function (e) { throw { userMsg: e && e.code === "permission-denied" ? "The list has closed, or you're not this team's captain." : "Couldn't save. Check the internet and try again." }; });
  }, { save: mine ? "Update" : "Send" });
}
function linesSheet() {
  var t = capTeam(), d = nextOpen(); if (!t || !d) return toast("Nothing to send right now.");
  var lines = (MYLINES[d] || []).slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  var h = '<p class="small" style="margin:0 0 8px">Optional. Suggest who plays which match on ' + esc(dayLabel(d)) + ". When it fits the rules, the match plan uses your pick first. Sealed until Sunday 3 PM.</p>";
  if (lines.length) h += lines.map(function (l) { var f = fidParts(l.fid), opp = f.pair[0] === t ? f.pair[1] : f.pair[0]; return '<div class="wlc-line"><span><b>' + esc(CATN[f.cat] || f.cat) + "</b> v " + esc(tname(opp)) + '<br><small class="muted">' + l.pids.map(function (p) { return esc(pname(p)); }).join(" & ") + '</small></span><button type="button" class="btn sm ghost" data-act="wlcLineDel" data-v="' + esc(l.id) + '">Remove</button></div>'; }).join("");
  else h += '<p class="small muted">No ideas yet.</p>';
  if (lines.length < MAXLINES) h += '<button type="button" class="btn sm" style="margin-top:10px" data-act="wlcLineAdd">Add an idea</button>';
  openSheet("Line-up ideas", h, null);
}
function lineAdd() {
  var t = capTeam(), d = nextOpen(); if (!t || !d) return;
  var sq = squads()[t] || [], av = MYAV[d] && MYAV[d].avail, pool = av ? sq.filter(function (p) { return av.indexOf(p) >= 0; }) : sq;
  var opps = decTeams().filter(function (x) { return x !== t; });
  setTimeout(function () {
    openSheet("Add a line-up idea", segf("opp", "Against", opps.map(function (x) { return { v: x, l: tname(x) }; }), opps[0]) + segf("cat", "Match", CATS.map(function (c) { return { v: c, l: c.toUpperCase() }; }), "ms") +
      '<p class="tiny muted" style="margin:6px 0">MS one man · WS one woman · MD two men · XD one man and one woman' + (av ? " · showing only players you marked available" : "") + "</p>" + checks("pl", pool.map(function (p) { return { v: p, l: esc(pname(p)) + (sex(p) === "f" ? ' <small class="muted">(woman)</small>' : "") }; }), []), function (f) {
      if (now() >= dueAt(d)) return "Ideas closed at " + dueTxt(d) + ".";
      var o = F.vals(f, ["opp", "cat"]), ps = picked(f, "pl"), mk = MAKE[o.cat];
      if (!mk || opps.indexOf(o.opp) < 0) return "Pick the team and the match.";
      var m = ps.filter(function (p) { return sex(p) === "m"; }).length, w = ps.length - m;
      if (m !== mk.m || w !== mk.f) return CATN[o.cat] + " needs " + [mk.m ? mk.m + (mk.m === 1 ? " man" : " men") : "", mk.f ? "1 woman" : ""].filter(Boolean).join(" and ") + ".";
      return loadFx(false).then(function () {
        var pk = pairKey(t, o.opp), mine = (MYLINES[d] || []), same = mine.filter(function (l) { var x = fidParts(l.fid); return x.pair.join("~") === pk && x.cat === o.cat; }).length;
        var slots = pendingSlots(fxList())[pk + "|" + o.cat] || [];
        if (!slots.length) throw { userMsg: "All " + CATN[o.cat] + " fixtures against " + tname(o.opp) + " are done." };
        var fid = (slots[same] || slots[slots.length - 1]).id, seq = 1;
        mine.forEach(function (l) { var s = +String(l.id).split("_").pop(); if (s >= seq) seq = s + 1; });
        var id = d + "_" + t + "_" + seq, doc = { date: d, team: t, fid: fid, pids: ps, at: sv() };
        return FS.doc("dlLine/" + id).set(doc).then(function () { MYLINES[d] = mine.concat([Object.assign({ id: id }, doc)]); return "Idea saved. Sealed until Sunday 3 PM."; }, function (e) { throw { userMsg: e && e.code === "permission-denied" ? "Ideas have closed, or you're not this team's captain." : "Couldn't save. Try again." }; });
      });
    }, { save: "Save idea" });
  }, 30);
}
function side(m, t) { return (m.side[t] || []).map(function (p) { return esc(pname(p)); }).join(" & "); }
function matchRow(m, d, label) {
  var a = m.pair[0], b = m.pair[1];
  return '<div class="wlc-m"><div class="ct">' + (label || "Court") + "<b>" + (m.court || "–") + '</b></div><div class="who"><b>' + side(m, a) + "</b> v <b>" + side(m, b) + "</b><small>" + esc(CATN[m.cat]) + " · " + esc(tname(a)) + " v " + esc(tname(b)) + (m.cap ? '<i class="wlc-tag">Captain\'s pick</i>' : "") + "</small></div>" +
    '<button type="button" class="btn sm" data-act="wlcPlay" data-v="' + esc(d + "|" + m.fid + "|" + (m.court || 0)) + '">Play this</button></div>';
}
var LASTPLAN = {};
function planSheet(d) {
  var r = suggestions(d);
  if (r.sealed) return toast("Suggestions open at 3 PM.");
  if (r.none) return toast(r.none);
  LASTPLAN = {}; (r.queue || []).concat(r.extra || []).forEach(function (m) { LASTPLAN[m.fid] = m; });
  var h = '<p class="small muted" style="margin:0 0 8px">Legal matches only: squad players who are here, the right men and women for each match, everyone under their limits, and no men\'s singles pair meeting twice. Nothing here is a walkover. The plan updates as results come in.</p>';
  h += '<div class="wlc-h">Who\'s here</div>' + decTeams().map(function (t) {
    var ps = r.present[t] || [], m = ps.filter(function (p) { return sex(p) === "m"; }).length, w = ps.length - m;
    return '<div class="wlc-team"><b>' + esc(tname(t)) + "</b><span>" + m + (m === 1 ? " man · " : " men · ") + w + (w === 1 ? " woman · " : " women · ") + (r.src[t] === "att" ? "checked in" : r.src[t] === "avail" ? "captain's list" : "nothing sent yet") + "</span></div>";
  }).join("");
  if (!r.fixtures) h += '<p class="tiny muted" style="margin:8px 0 0">December fixtures haven\'t been created yet, so every fixture slot counts as still to play.</p>';
  if (r.queue.length) {
    h += '<div class="wlc-h">Court by court</div>';
    var last = -1;
    r.queue.forEach(function (m) { if (m.slot !== last) { last = m.slot; h += '<div class="wlc-slot">' + (m.slot === 0 && now() >= openAt(d) ? "Next · " : "") + esc(hm(r.t0 + m.slot * GAME_MIN * 60000)) + "</div>"; } h += matchRow(m, d); });
  } else h += '<p class="small" style="margin:10px 0">No legal match can be made right now. Check that the captains\' lists or today\'s check-in are in.</p>';
  if (r.extra.length) { h += '<div class="wlc-h">If there\'s time</div>'; r.extra.forEach(function (m) { h += matchRow(m, d, "Extra"); }); }
  if (r.blocked.length) h += '<div class="wlc-h">Can\'t be played today</div>' + r.blocked.map(function (b) { return '<div class="wlc-bl"><b>' + esc(CATN[b.cat]) + " · " + esc(tname(b.pair[0])) + " v " + esc(tname(b.pair[1])) + "</b> (" + b.left + " left)<small>" + esc(b.why) + "</small></div>"; }).join("") + '<p class="tiny muted" style="margin:6px 0 0">These stay pending. Walkover or shared decisions happen at month end, not here.</p>';
  openSheet("Match plan · " + dayLabel(d), h, null);
}
function play(v) {
  var p = String(v || "").split("|"), d = p[0], fid = p[1], court = +p[2] || 0, m = LASTPLAN[fid];
  if (!m) return toast("That suggestion has changed. Open the plan again.");
  var prefill = { fid: fid, date: d, court: court || null, pair: m.pair.slice(), cat: m.cat, side: JSON.parse(JSON.stringify(m.side)) };
  window.WLC.lastPrefill = prefill;
  if (window.WL && typeof WL.recordSheet === "function") { setTimeout(function () { try { WL.recordSheet(prefill); } catch (e) { console.error(e); toast("Couldn't open the results sheet."); } }, 30); return; }
  toast("Results desk not loaded yet: " + CATN[m.cat] + ", " + side(m, m.pair[0]).replace(/&amp;/g, "&") + " v " + side(m, m.pair[1]).replace(/&amp;/g, "&"));
}

/* ---------- actions ---------- */
ACT.wlcAvail = function () { if (capTeam()) availSheet(); };
ACT.wlcLines = function () { if (capTeam()) linesSheet(); };
ACT.wlcLineAdd = function () { if (capTeam()) lineAdd(); };
ACT.wlcLineDel = function (v) {
  var t = capTeam(), d = nextOpen(); if (!t || !d || String(v).indexOf(d + "_" + t + "_") !== 0) return;
  if (now() >= dueAt(d)) return toast("Ideas closed at " + dueTxt(d) + ".");
  FS.doc("dlLine/" + v).delete().then(function () { MYLINES[d] = (MYLINES[d] || []).filter(function (l) { return l.id !== v; }); toast("Removed"); setTimeout(linesSheet, 30); }, oops);
};
ACT.wlcPlan = function (v) { if (isLeadish()) setTimeout(function () { planSheet(v || matchDay()); }, 30); };
ACT.wlcPlay = function (v) { if (isLeadish()) play(v); };

setInterval(function () { var k = SUBKEY; ensure(); if (k !== SUBKEY) redraw(); }, 30000);
window.WLC = { movedOf: movedOf, moveWhys: moveWhys, moveRank: moveRank, captainCard: captainCard, leadCard: function () { try { css(); ensure(); return leadBlock(); } catch (e) { return ""; } }, suggestions: suggestions, plan: plan, lastPrefill: null,
  _t: { nextOpen: nextOpen, matchDay: matchDay, dueAt: dueAt, openAt: openAt, ensure: ensure, state: function () { return { SEASON: SEASON, LGD: LGD, MYAV: MYAV, MYLINES: MYLINES, AV: AV, LINES: LINES, ATT: ATT, FXD: FXD, SUBKEY: SUBKEY, OPENED: OPENED }; } } };
redraw();
})();
