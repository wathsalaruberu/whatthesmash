/* What the Smash · December 2026 league · Results desk (Club Lead) and league tables (everyone)
   Needs league-core.js (window.WL) loaded first. ES5 only.
   Entry points for the app: WL.deskCard() (a card for Club → December setup), WL.view(vid) for S.view === "league"
   (vid "desk" = Results desk, anything else = tables), WL.tablesView(), WL.deskView(), WL.dayCard(date). */
(function () {
"use strict";
var A = window.WTS, WL = window.WL;
if (!A || !WL) { console.warn("league desk: app bridge or league core missing"); return; }
var S = A.S, ACT = A.ACT, F = A.fn, esc = F.esc, hdr = F.hdr, av = F.av, tdef = F.tdef, tname = F.tname, pname = F.pname, toast = F.toast, go = F.go, render = F.render, openSheet = F.openSheet, closeSheet = F.closeSheet, isSA = F.isSA;
function $(id) { return document.getElementById(id); }
function sv() { return firebase.firestore.FieldValue.serverTimestamp(); }
function fs() { return firebase.firestore(); }
function me() { return A.S.me || ""; }
function lead() { try { return !!isSA(); } catch (e) { return false; } }
function oops(e) { console.error(e); var c = e && e.code; toast(c === "permission-denied" ? "Not allowed. The database rules may need updating." : "Couldn't save. Check the internet and try again."); }
function redraw() { try { F.soon(); } catch (e) { render(); } }
var CAT = WL.cat, CATS = WL.CATS, TEAMS = WL.TEAMS;
var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dLabel(d) { if (!d) return ""; var p = d.split("-"); return +p[2] + " " + MON[+p[1] - 1]; }
function tdot(t) { return '<span class="dlg-tn"><i style="background:' + tdef(t).color + '"></i>' + esc(tname(t)) + "</span>"; }
function pairName(p) { return tname(p[0]) + " v " + tname(p[1]); }
function splitKey(k) { return String(k || "").split("~"); }

/* ---------- look ---------- */
function css() {
  if ($("wlcss")) return;
  var c = [
    ".dlg{display:flex;flex-direction:column;gap:14px;min-width:0;white-space:normal}",
    ".dlg span,.dlg small{white-space:normal}",
    ".dlg-sec{display:flex;flex-direction:column;gap:10px}",
    ".dlg-sec>h3{margin:4px 2px 0;font-weight:800;font-size:18px;letter-spacing:-.02em;display:flex;justify-content:space-between;align-items:baseline;gap:8px}",
    ".dlg-sec>h3 small{font-size:12px;font-weight:700;color:var(--sub)}",
    ".dlg-card{background:var(--surface);border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:10px;min-width:0;overflow-x:auto}",
    ".dlg-hero{border-radius:22px;padding:16px;background:linear-gradient(135deg,rgba(255,23,79,.22),rgba(192,44,255,.22)),var(--surface);display:flex;flex-direction:column;gap:6px}",
    ".dlg-hero b{font-size:19px;font-weight:900;font-style:italic;letter-spacing:-.02em}",
    ".dlg-hero span{color:var(--sub);font-size:13px}",
    ".dlg-tbl{width:100%;border-collapse:collapse;font-size:13.5px}",
    ".dlg-tbl th{white-space:nowrap;font-size:10px;letter-spacing:.04em;text-transform:uppercase;color:var(--dim);font-weight:800;text-align:right;padding:4px 5px}",
    ".dlg-tbl th:first-child,.dlg-tbl td:first-child{text-align:left;white-space:nowrap}",
    ".dlg-tbl td:first-child span{white-space:nowrap}",
    ".dlg-tbl td{padding:8px 5px;border-top:1px solid var(--edge);text-align:right;font-weight:700;font-variant-numeric:tabular-nums}",
    ".dlg-tbl td.tot{color:var(--lime);font-weight:900}",
    ".dlg-tbl tr.top td.tot{color:var(--gold)}",
    ".dlg-rk{display:inline-block;min-width:18px;color:var(--dim);font-weight:800}",
    ".dlg-tn{display:inline-flex;align-items:center;gap:7px;font-weight:800}",
    ".dlg-tn i{width:10px;height:10px;border-radius:50%;flex:none}",
    ".dlg-pl{display:inline-flex;align-items:center;gap:8px;font-weight:800}",
    ".dlg-pl .av{width:26px;height:26px;font-size:11px}",
    ".dlg-chips{display:flex;flex-wrap:wrap;gap:6px}",
    ".dlg-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:4px;border-radius:999px;background:var(--surface)}",
    ".dlg-tabs button{padding:9px 4px;border-radius:999px;font-weight:800;font-size:13px;color:var(--sub);background:none;border:0}",
    ".dlg-tabs button.on{color:#fff;background:linear-gradient(135deg,#ff174f,#c02cff)}",
    ".dlg-fold{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:var(--surface);border:0;border-radius:20px;padding:14px;color:var(--ink)}",
    ".dlg-fold>span{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}",
    ".dlg-fold b{font-weight:800;font-size:15px}",
    ".dlg-fold small{font-size:12.5px;color:var(--sub);font-weight:600}",
    ".dlg-fold i{font-style:normal;color:var(--lime);font-weight:800;font-size:13px}",
    ".dlg-more{align-self:center;background:rgba(255,255,255,.06);border:0;border-radius:999px;padding:8px 16px;font-weight:800;font-size:13px;color:var(--ink)}",
    "body:has(.dlg-board) #app{max-width:none!important;columns:auto!important;display:flex!important;padding-left:12px;padding-right:12px}",
    ".dlg-board{width:100%;padding-bottom:20px}","body:has(.dlg-board) .nav{display:none!important}",
    ".cb-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}",
    ".cb-grid{display:grid;grid-template-columns:repeat(var(--n),minmax(250px,1fr));gap:10px;overflow-x:auto;padding-bottom:6px;-webkit-overflow-scrolling:touch}",
    ".cb-col{display:flex;flex-direction:column;gap:8px;min-width:0;background:rgba(255,255,255,.03);border-radius:18px;padding:8px}",
    ".cb-ch{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:baseline;padding:8px 8px;border-radius:12px;background:linear-gradient(135deg,rgba(255,23,79,.35),rgba(192,44,255,.35)),#17112e}",
    ".cb-ch b{font-size:16px;font-weight:900}.cb-ch small{font-size:11.5px;color:var(--sub);font-weight:700}",
    ".cb-m{background:var(--surface);border-radius:14px;padding:8px 10px;display:flex;flex-direction:column;gap:5px;border:1px solid transparent}",
    ".cb-m.played{opacity:.78}.cb-m.walkover{opacity:.78;border-color:rgba(244,197,66,.3)}",
    ".cb-m.scheduled{border-color:rgba(182,242,58,.18)}",
    ".cb-top{display:flex;justify-content:space-between;font-size:11px;font-weight:800;letter-spacing:.06em;color:var(--sub);text-transform:uppercase}",
    ".cb-sd{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 8px;min-width:0;font-size:13px}.cb-sd b{font-size:12px;color:var(--sub)}.cb-sd small{font-size:14px;font-weight:800;color:var(--ink);overflow-wrap:anywhere}",
    ".cb-sc{display:grid;grid-template-columns:1fr auto 1fr auto;gap:6px;align-items:center}",
    ".cb-sc input{width:100%;min-width:0;padding:6px 4px;text-align:center;font-size:17px;font-weight:900;border-radius:10px;border:1px solid var(--edge,#2a2a48);background:var(--bg,#0b0b16);color:#fff}",
    ".cb-res{display:flex;justify-content:space-between;align-items:center}.cb-res b{font-size:18px;font-weight:900}.cb-res .pt{font-size:12px;color:var(--lime);font-weight:800}",
    ".cb-acts{display:flex;flex-wrap:wrap;gap:4px}.cb-acts button{flex:1 1 auto;padding:5px 6px;border-radius:999px;border:0;background:rgba(255,255,255,.06);color:var(--ink);font-weight:700;font-size:11.5px}.cb-acts button.red{color:#ff8aa6}",
    ".cb-add{padding:10px;border-radius:12px;border:1.5px dashed rgba(255,255,255,.16);background:none;color:var(--sub);font-weight:800}",
    ".cb-ck{display:inline-flex;align-items:center;gap:6px}.cb-ck input{accent-color:#b6f23a}",
    ".cb-foot{max-width:520px}",
    ".dlg-chip{padding:8px 12px;border-radius:999px;background:rgba(255,255,255,.06);border:1.5px solid transparent;font-weight:700;font-size:13.5px;color:var(--ink)}",
    ".dlg-chip.on{border-color:var(--lime);background:rgba(182,242,58,.14);color:#fff}",
    ".dlg-chip.pk{border-color:#c02cff;background:rgba(192,44,255,.18)}",
    ".dlg-chip small{color:var(--sub);font-weight:700;margin-left:4px}",
    ".dlg-chip[disabled]{opacity:.35}",
    ".dlg-side{display:flex;flex-direction:column;gap:6px}",
    ".dlg-side>b{font-size:13px;font-weight:800}",
    ".dlg-score{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:end}",
    ".dlg-score label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:800;color:var(--sub)}",
    ".dlg-score input{width:100%;font-size:22px;font-weight:900;text-align:center;padding:10px;border-radius:14px;background:var(--surface2);border:1.5px solid var(--edge);color:#fff}",
    ".dlg-score span{padding-bottom:14px;font-weight:900;color:var(--dim)}",
    ".dlg-warn{background:rgba(255,90,122,.12);border:1px solid rgba(255,90,122,.45);border-radius:14px;padding:10px 12px;font-size:13px;font-weight:600;color:#ffc2cf;display:flex;flex-direction:column;gap:4px}",
    ".dlg-ok{background:rgba(182,242,58,.1);border:1px solid rgba(182,242,58,.4);border-radius:14px;padding:10px 12px;font-size:13px;font-weight:700;color:var(--lime)}",
    ".dlg-res{display:flex;flex-direction:column;gap:4px;padding:10px 0;border-top:1px solid var(--edge)}",
    ".dlg-res:first-of-type{border-top:0}",
    ".dlg-res .l1{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--sub);font-weight:700}",
    ".dlg-res .l2{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;font-size:13.5px;font-weight:800}",
    ".dlg-res .l2 .r{text-align:right}",
    ".dlg-res .sc{font-size:16px;font-weight:900;white-space:nowrap}",
    ".dlg-res .pt{font-size:12px;color:var(--lime);font-weight:800}",
    ".dlg-res .acts{display:flex;gap:8px;justify-content:flex-end}",
    ".dlg-btns{display:flex;gap:8px;flex-wrap:wrap}",
    ".dlg-left td{font-size:13px}",
    ".dlg-left td.z{color:var(--dim)}",
    ".dlg-note{font-size:12px;color:var(--sub);margin:0 4px}",
    ".dlg-attp{display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:800}",
    ".dlg-attp b{color:var(--lime)}",
    ".dlg-gold{color:var(--gold)}",
    ".dlg-link{display:flex;justify-content:space-between;align-items:center;width:100%;text-align:left;padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.05);font-weight:800}",
    ".dlg-link small{display:block;color:var(--sub);font-weight:600;font-size:12px}"
  ].join("\n");
  var st = document.createElement("style"); st.id = "wlcss"; st.textContent = c; document.head.appendChild(st);
}

/* ---------- shared bits ---------- */
function fxAll() { return Object.keys(WL.state.FX).map(function (k) { return WL.state.FX[k]; }); }
function played() { return fxAll().filter(function (f) { return f.status === "PLAYED"; }).sort(function (a, b) { return (b.recAt || 0) - (a.recAt || 0) || (a.id < b.id ? 1 : -1); }); }
function loading() { return '<div class="empty">Loading the league…</div>'; }
function today() { return WL.slDate(); }
function defSunday() { var su = WL.sundays(), t = today(), past = su.filter(function (d) { return d <= t; }); return su.indexOf(t) >= 0 ? t : past.length ? past[past.length - 1] : su[0]; }
function scoreLine(f) { var g = f.games && f.games[0]; return g ? g[0] + "–" + g[1] : ""; }
function kindWord(k) { return { dominant: "Dominant win", standard: "Win", competitive: "Competitive", close: "Close", walkover: "Walkover", shared: "Shared" }[k] || ""; }
function names(ids) { return (ids || []).map(pname).join(" & "); }

/* ---------- tables (everyone) ---------- */
var TTAB = "teams", MOREPUB = false, MOREDESK = false, ATTOPEN = false;
var TABS = [["teams", "Teams"], ["singles", "Singles"], ["doubles", "Doubles"], ["left", "Left"]];
function tablesBody() {
  var st = WL.standings(), h = "", tab = TTAB;
  h += '<div class="dlg-tabs">' + TABS.map(function (x) { return '<button type="button" class="' + (x[0] === tab ? "on" : "") + '" data-act="wltab" data-v="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>";
  if (tab === "teams") {
  h += '<div class="dlg-sec"><h3>Team table<small>' + played().length + " played</small></h3><div class=\"dlg-card\"><table class=\"dlg-tbl\"><tr><th>Team</th><th>Matches</th><th>Turn-up</th><th>Trivia</th><th>Total</th></tr>" +
    st.teams.map(function (x, i) { return '<tr class="' + (i === 0 && x.total > 0 ? "top" : "") + '"><td><span class="dlg-rk">' + x.rk + "</span>" + tdot(x.team) + "</td><td>" + x.fxShow + "</td><td>" + x.att + "</td><td>" + WL.fmtN(x.app) + '</td><td class="tot">' + x.totalShow + "</td></tr>"; }).join("") + "</table></div></div>";
  h += '<span class="dlg-note">Total = match points + turn-up points + trivia points. Points are exact: 4.125 means 4⅛.</span>';
  var pl = played(), n = MOREPUB ? pl.length : 5;
  if (pl.length) h += '<div class="dlg-sec"><h3>Latest results<small>' + pl.length + ' played</small></h3><div class="dlg-card">' + pl.slice(0, n).map(function (f) { return resRow(f, false); }).join("") + (pl.length > 5 ? '<button type="button" class="dlg-more" data-act="wlmore" data-v="pub">' + (MOREPUB ? "Show fewer" : "Show all " + pl.length) + "</button>" : "") + "</div></div>";
  }
  function race(list, title, empty) {
    var rows = list.filter(function (x) { return x.mp > 0; });
    return '<div class="dlg-sec"><h3>' + title + "<small>Singles played only</small></h3><div class=\"dlg-card\">" + (rows.length ? '<table class="dlg-tbl"><tr><th>Player</th><th>Played</th><th>Won</th><th>Points</th></tr>' + rows.map(function (x, i) { return '<tr class="' + (i === 0 ? "top" : "") + '"><td><span class="dlg-rk">' + x.rk + '</span><span class="dlg-pl">' + av(x.id) + esc(pname(x.id)) + '</span></td><td>' + x.mp + "</td><td>" + x.w + '</td><td class="tot">' + x.show + "</td></tr>"; }).join("") + "</table>" : '<span class="dlg-note">' + empty + "</span>") + "</div></div>";
  }
  if (tab === "singles") {
  h += race(st.ms, "Men's Singles race", "No men's singles played yet.");
  h += race(st.ws, "Women's Singles race", "No women's singles played yet.");
  }
  function tt(list, title) { return '<div class="dlg-sec"><h3>' + title + "<small>Team totals</small></h3><div class=\"dlg-card\"><table class=\"dlg-tbl\"><tr><th>Team</th><th>Points</th></tr>" + list.map(function (x, i) { return '<tr class="' + (i === 0 && x.e > 0 ? "top" : "") + '"><td><span class="dlg-rk">' + x.rk + "</span>" + tdot(x.team) + '</td><td class="tot">' + x.show + "</td></tr>"; }).join("") + "</table></div></div>"; }
  if (tab === "doubles") {
  h += tt(st.md, "Men's Doubles");
  h += tt(st.xd, "Mixed Doubles");
  }
  if (tab === "left") h += '<div class="dlg-sec"><h3>Matches left<small>Not yet played</small></h3><div class="dlg-card"><table class="dlg-tbl dlg-left"><tr><th>Teams</th><th>MS</th><th>WS</th><th>MD</th><th>XD</th><th>All</th></tr>' +
    st.left.map(function (x) { return "<tr><td>" + esc(tname(x.pair[0])) + " v " + esc(tname(x.pair[1])) + "</td>" + CATS.map(function (c) { return '<td class="' + (x[c] ? "" : "z") + '">' + x[c] + "</td>"; }).join("") + "<td><b>" + x.all + "</b></td></tr>"; }).join("") + "</table></div></div>";
  return h;
}
function resRow(f, edit) {
  var a = f.pair[0], b = f.pair[1], g = f.games && f.games[0] || [0, 0];
  return '<div class="dlg-res"><div class="l1"><span>' + esc(CAT[f.cat].n) + " · " + esc(dLabel(f.date)) + "</span><span>" + esc(kindWord(f.kind)) + "</span></div>" +
    '<div class="l2"><span>' + tdot(a) + "<br><small>" + esc(names(f.side[a])) + '</small></span><span class="sc">' + g[0] + "–" + g[1] + '</span><span class="r">' + tdot(b) + "<br><small>" + esc(names(f.side[b])) + "</small></span></div>" +
    '<div class="l1"><span class="pt">+' + WL.fmt(f.res[a] || 0) + "</span><span class=\"pt\">+" + WL.fmt(f.res[b] || 0) + "</span></div>" +
    (edit ? '<div class="acts"><button type="button" class="btn sm ghost" data-act="wledit" data-v="' + esc(f.id) + '">Edit</button><button type="button" class="btn sm ghost" style="color:#ff8aa6" data-act="wlundo" data-v="' + esc(f.id) + '">Undo</button></div>' : "") + "</div>";
}
/* the tables without a page header (for the Board tab) */
function tablesOnly() {
  css(); WL.start();
  var h = '<div class="dlg">';
  if (!WL.ready()) return h + loading() + "</div>";
  if (!fxAll().length) return h + '<div class="empty">The December fixtures haven\'t been set up yet.</div></div>';
  h += tablesBody();
  if (lead()) h += '<button type="button" class="dlg-link" data-act="wlgo" data-v="desk"><span>Results desk<small>Record matches and attendance</small></span><b>›</b></button>';
  return h + "</div>";
}
function tablesView() { return hdr("December League", true) + tablesOnly(); }

/* ---------- Results desk (Club Lead) ---------- */
var REC = { pair: "", cat: "ms", side: {}, a: "", b: "", date: "", err: [] };
var ATTD = {}, ATTDATE = "", BUSY = false, LASTSIG = { k: "", t: 0 };

function deskCard() {
  if (!lead()) return "";
  css(); WL.start();
  var n = fxAll().length, p = played().length;
  var sub = !WL.ready() ? "Loading…" : !n ? "Set up the 162 December fixtures first" : p + " of " + n + " matches recorded";
  return '<div class="set ladm"><div class="h">December League<span>Club Lead</span></div><button type="button" class="r" data-act="wlgo" data-v="desk"><span><span style="color:var(--lime)">Results desk</span><small>' + esc(sub) + '</small></span><b>›</b></button><button type="button" class="r" data-act="wlgo" data-v="courts"><span><span style="color:var(--lime)">Court board</span><small>Match day: every court side by side</small></span><b>›</b></button><button type="button" class="r" data-act="wlgo" data-v="tables"><span><span>League tables</span><small>What everyone sees</small></span><b>›</b></button></div>';
}

function deskView() {
  css(); WL.start();
  var h = hdr("Results desk", true) + '<div class="dlg">';
  if (!lead()) return h + '<div class="empty">Only the Club Lead can record results.</div></div>';
  if (!WL.ready()) return h + loading() + "</div>";
  if (!fxAll().length) {
    return h + '<div class="dlg-hero"><b>Set up December</b><span>Creates the 162 match slots for the month (27 for each pair of teams: 12 men\'s singles, 3 women\'s singles, 8 men\'s doubles, 4 mixed doubles) and the four Sundays. You only do this once.</span></div><button type="button" class="btn" data-act="wlmake">Create December fixtures</button></div>';
  }
  h += '<button type="button" class="dlg-link" data-act="wlgo" data-v="courts"><span>Court board<small>Every court side by side · scores, walkovers, changes</small></span><b>›</b></button>';
  var rv = reversed().length;
  if (rv) h += '<button type="button" class="btn" data-act="wlfixrev">Fix ' + rv + " reversed scores</button>";
  h += '<button type="button" class="dlg-link" data-act="wlgo" data-v="paste"><span>Paste results<small>Save a whole day of results at once</small></span><b>›</b></button>';
  h += attFold() + recBox();
  var pl = played(), n = MOREDESK ? pl.length : 5;
  h += '<div class="dlg-sec"><h3>Recorded<small>' + pl.length + " of " + fxAll().length + '</small></h3><div class="dlg-card">' + (pl.length ? pl.slice(0, n).map(function (f) { return resRow(f, true); }).join("") + (pl.length > 5 ? '<button type="button" class="dlg-more" data-act="wlmore" data-v="desk">' + (MOREDESK ? "Show fewer" : "Show all " + pl.length) + "</button>" : "") : '<span class="dlg-note">Nothing recorded yet.</span>') + "</div></div>";
  h += '<button type="button" class="dlg-link" data-act="wlgo" data-v="tables"><span>League tables<small>What everyone sees</small></span><b>›</b></button>';
  return h + "</div>";
}

/* attendance: folds to one line once that Sunday is saved */
function attFold() {
  var date = ATTDATE || (ATTDATE = defSunday()), saved = WL.state.ATT[date], d = attDraft(date);
  var dirty = JSON.stringify(sortObj(d)) !== JSON.stringify(sortObj(saved && saved.present || {}));
  if (ATTOPEN || !saved || dirty) return attBox();
  var sq = WL.squads(), parts = TEAMS.map(function (t) { var m = 0, w = 0; sq[t].forEach(function (id) { if (d[id]) { if (WL.gender(id) === "m") m++; else if (WL.gender(id) === "f") w++; } }); return esc(tname(t)) + " " + WL.attendanceFor({ men: m, women: w }); });
  return '<button type="button" class="dlg-fold" data-act="wlattopen"><span><b>Attendance · ' + esc(dLabel(date)) + ' saved</b><small>' + parts.join(" · ") + ' pts</small></span><i>Edit ›</i></button>';
}
/* attendance */
function attDraft(date) { if (!ATTD[date]) { var a = WL.state.ATT[date]; ATTD[date] = Object.assign({}, a && a.present || {}); } return ATTD[date]; }
function attBox() {
  var date = ATTDATE || (ATTDATE = defSunday()), d = attDraft(date), sq = WL.squads(), saved = WL.state.ATT[date];
  var dirty = JSON.stringify(sortObj(d)) !== JSON.stringify(sortObj(saved && saved.present || {}));
  var h = '<div class="dlg-sec"><h3>Sunday attendance<small>' + (saved ? (dirty ? "Changed, not saved" : "Saved") : "Not saved yet") + '</small></h3><div class="dlg-card"><div class="dlg-chips">' +
    WL.sundays().map(function (s) { return '<button type="button" class="dlg-chip' + (s === date ? " on" : "") + '" data-act="wlattd" data-v="' + s + '">' + esc(dLabel(s)) + "</button>"; }).join("") + "</div>" +
    '<span class="dlg-note">Tap everyone who turned up. Each team gets 3 points a man (up to 3) and 3 for a woman (up to 1): 12 at most.</span>';
  TEAMS.forEach(function (t) {
    var m = 0, w = 0; sq[t].forEach(function (id) { if (d[id]) { if (WL.gender(id) === "m") m++; else if (WL.gender(id) === "f") w++; } });
    h += '<div class="dlg-side"><div class="dlg-attp">' + tdot(t) + "<span>" + m + (m === 1 ? " man" : " men") + ", " + w + (w === 1 ? " woman" : " women") + " · <b>" + WL.attendanceFor({ men: m, women: w }) + " pts</b></span></div><div class=\"dlg-chips\">" +
      sq[t].map(function (id) { return '<button type="button" class="dlg-chip' + (d[id] ? " on" : "") + '" data-act="wlatt" data-v="' + esc(id) + '">' + esc(pname(id)) + "</button>"; }).join("") + "</div></div>";
  });
  if (saved && ATTOPEN && !dirty) h += '<button type="button" class="dlg-more" data-act="wlattclose">Done</button>';
  return h + '<button type="button" class="btn" data-act="wlattsave"' + (dirty || !saved ? "" : " disabled") + ">Save attendance for " + esc(dLabel(date)) + "</button></div></div>";
}
function sortObj(o) { var r = {}; Object.keys(o).sort().forEach(function (k) { if (o[k]) r[k] = true; }); return r; }
function saveAtt() {
  if (!lead()) return;
  var date = ATTDATE, d = sortObj(attDraft(date));
  if (BUSY) return; BUSY = true;
  fs().doc("dlAtt/" + date).set({ date: date, present: d, at: sv(), by: me() }).then(function () { BUSY = false; ATTOPEN = false; toast("Attendance saved for " + dLabel(date)); redraw(); }, function (e) { BUSY = false; oops(e); });
}

/* record a match */
function pickable(t, cat) {
  var sq = WL.squads()[t] || [], need = CAT[cat].need;
  return sq.filter(function (id) { return need.indexOf(WL.gender(id)) >= 0; });
}
function recBox() {
  var pr = REC.pair ? splitKey(REC.pair) : null, cat = REC.cat, c = CAT[cat];
  var h = '<div class="dlg-sec"><h3>Record a match</h3><div class="dlg-card">';
  h += '<span class="dlg-note">Teams</span><div class="dlg-chips">' + WL.pairs().map(function (p) { var k = WL.pairKey(p[0], p[1]); return '<button type="button" class="dlg-chip' + (REC.pair === k ? " on" : "") + '" data-act="wlpair" data-v="' + k + '">' + esc(pairName(p)) + "</button>"; }).join("") + "</div>";
  h += '<span class="dlg-note">Match</span><div class="dlg-chips">' + CATS.map(function (k) { var lf = pr ? WL.left(pr, k) : null; return '<button type="button" class="dlg-chip' + (cat === k ? " on" : "") + '" data-act="wlcat" data-v="' + k + '">' + esc(CAT[k].n) + (lf != null ? "<small>" + lf + " left</small>" : "") + "</button>"; }).join("") + "</div>";
  h += '<span class="dlg-note">Sunday</span><div class="dlg-chips">' + WL.sundays().map(function (s) { return '<button type="button" class="dlg-chip' + ((REC.date || defSunday()) === s ? " on" : "") + '" data-act="wldate" data-v="' + s + '">' + esc(dLabel(s)) + "</button>"; }).join("") + "</div>";
  if (!pr) return h + '<span class="dlg-note">Choose the two teams first.</span></div></div>';
  var u = WL.usage();
  pr.forEach(function (t) {
    var sel = REC.side[t] || [];
    h += '<div class="dlg-side"><b>' + tdot(t) + " · " + (c.size === 1 ? "choose 1" : cat === "xd" ? "choose a man and a woman" : "choose 2") + '</b><div class="dlg-chips">' +
      pickable(t, cat).map(function (id) { var x = u[id] && u[id][cat], cp = WL.capOf(cat, id); return '<button type="button" class="dlg-chip' + (sel.indexOf(id) >= 0 ? " pk" : "") + '" data-act="wlpick" data-v="' + t + "|" + esc(id) + '">' + esc(pname(id)) + (cp ? "<small>" + (x ? x.n : 0) + "/" + cp.all + "</small>" : "") + "</button>"; }).join("") +
      (pickable(t, cat).length ? "" : '<span class="dlg-note">Nobody in the squad can play this.</span>') + "</div></div>";
  });
  h += '<div class="dlg-score"><label>' + esc(tname(pr[0])) + '<input id="wlsa" type="number" inputmode="numeric" min="0" max="21" value="' + esc(REC.a) + '"></label><span>–</span><label>' + esc(tname(pr[1])) + '<input id="wlsb" type="number" inputmode="numeric" min="0" max="21" value="' + esc(REC.b) + '"></label></div>';
  var probs = ready2() ? WL.check({ pair: pr, cat: cat }, REC.side) : [];
  if (WL.left(pr, cat) === 0) probs.unshift("All " + WL.QUOTA[cat] + " " + c.n + " matches between " + pairName(pr) + " have been played.");
  var errs = (REC.err || []).concat(probs.filter(function (p) { return (REC.err || []).indexOf(p) < 0; }));
  if (errs.length) h += '<div class="dlg-warn" id="wlerr">' + errs.map(function (p) { return "<span>" + esc(p) + "</span>"; }).join("") + "</div>";
  h += '<div class="dlg-btns"><button type="button" class="btn" data-act="wlsave">Save result</button><button type="button" class="btn ghost" data-act="wlclear">Clear</button></div>';
  return h + "</div></div>";
}
/* both sides have the right number of players picked */
function ready2() { var pr = splitKey(REC.pair), n = CAT[REC.cat].size; return pr.length === 2 && pr.every(function (t) { return (REC.side[t] || []).length === n; }); }
function readScores() { var a = $("wlsa"), b = $("wlsb"); if (a) REC.a = a.value; if (b) REC.b = b.value; }
/* the slot a result goes into: the matching scheduled one, else the lowest-numbered pending one */
function slotFor(pr, cat, side) {
  var ss = WL.slots(pr, cat), want = JSON.stringify([side[pr[0]].slice().sort(), side[pr[1]].slice().sort()]);
  var sch = ss.filter(function (f) { return f.status === "SCHEDULED" && JSON.stringify([(f.side && f.side[pr[0]] || []).slice().sort(), (f.side && f.side[pr[1]] || []).slice().sort()]) === want; })[0];
  return sch || ss.filter(function (f) { return f.status === "PENDING"; })[0] || null;
}
function save() {
  if (!lead()) { toast("Only the Club Lead can record results."); return; }
  if (BUSY) return;
  readScores();
  var pr = REC.pair ? splitKey(REC.pair) : null, cat = REC.cat, date = REC.date || defSunday();
  REC.err = [];
  if (!pr) { REC.err = ["Choose the two teams."]; redraw(); return; }
  var side = {}; side[pr[0]] = (REC.side[pr[0]] || []).slice(); side[pr[1]] = (REC.side[pr[1]] || []).slice();
  var probs = WL.check({ pair: pr, cat: cat }, side);
  var j = WL.judge(cat, REC.a === "" ? NaN : +REC.a, REC.b === "" ? NaN : +REC.b);
  if (j.error) probs.push(j.error);
  var slot = probs.length ? null : slotFor(pr, cat, side);
  if (!probs.length && !slot) probs.push("All " + WL.QUOTA[cat] + " " + CAT[cat].n + " matches between " + pairName(pr) + " have been played.");
  if (probs.length) { REC.err = probs; toast("Not saved: " + probs[0]); redraw(); return; }
  var sig = [REC.pair, cat, date, side[pr[0]].join(), side[pr[1]].join(), REC.a, REC.b].join("|");
  if (LASTSIG.k === sig && Date.now() - LASTSIG.t < 120000) { toast("Already saved."); return; }
  BUSY = true;
  var res = {}; res[pr[0]] = j.pts[0]; res[pr[1]] = j.pts[1];
  var sa = +REC.a, sb = +REC.b, what = "Recorded " + tname(pr[0]) + " " + sa + "–" + sb + " " + tname(pr[1]) + " (" + names(side[pr[0]]) + " v " + names(side[pr[1]]) + ", " + dLabel(date) + ")";
  var swap = slot.pair && slot.pair[0] !== pr[0];
  var up = { status: "PLAYED", side: side, games: [{ 0: swap ? sb : sa, 1: swap ? sa : sb }], res: res, kind: j.kind, date: date, reason: "", by: me(), at: sv(), recAt: Date.now(),
    was: slot.status === "SCHEDULED" ? { status: "SCHEDULED", side: slot.side || {}, date: slot.date || null, court: slot.court == null ? null : slot.court } : null,
    audit: (slot.audit || []).concat([{ at: Date.now(), by: me(), what: what }]) };
  LASTSIG = { k: sig, t: Date.now() };
  fs().doc("dlFx/" + slot.id).update(up).then(function () {
    BUSY = false; REC.side = {}; REC.a = ""; REC.b = ""; REC.err = [];
    toast("Saved: " + tname(pr[0]) + " " + sa + "–" + sb + " " + tname(pr[1])); redraw();
  }, function (e) { BUSY = false; LASTSIG = { k: "", t: 0 }; oops(e); });
}

/* edit and undo */
function selBox(name, label, opts, val) { return '<label for="f_' + name + '">' + esc(label) + '<select id="f_' + name + '" name="' + name + '">' + opts.map(function (o) { return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(val) ? " selected" : "") + ">" + esc(o.l) + "</option>"; }).join("") + "</select></label>"; }
function openEdit(id) {
  var f = WL.state.FX[id]; if (!f || f.status !== "PLAYED" || !lead()) return;
  var pr = f.pair, c = CAT[f.cat], g = f.games[0], body = "";
  body += '<p class="hint">' + esc(c.n) + " · " + esc(pairName(pr)) + "</p>";
  body += selBox("date", "Sunday", WL.sundays().map(function (s) { return { v: s, l: dLabel(s) }; }), f.date);
  pr.forEach(function (t, i) {
    var opts = pickable(t, f.cat).map(function (pid) { return { v: pid, l: pname(pid) }; });
    for (var k = 0; k < c.size; k++) body += selBox("p" + i + k, tname(t) + (c.size > 1 ? " player " + (k + 1) : ""), opts, (f.side[t] || [])[k]);
  });
  body += F.fld("number", "sa", tname(pr[0]) + " score", g[0], 'min="0" max="21" inputmode="numeric"') + F.fld("number", "sb", tname(pr[1]) + " score", g[1], 'min="0" max="21" inputmode="numeric"');
  openSheet("Edit result", body, function (form) {
    var v = F.vals(form, ["date", "sa", "sb", "p00", "p01", "p10", "p11"]), side = {};
    pr.forEach(function (t, i) { side[t] = []; for (var k = 0; k < c.size; k++) side[t].push(v["p" + i + k]); });
    var probs = WL.check({ pair: pr, cat: f.cat, id: f.id }, side);
    if (probs.length) return probs.join(" ");
    var j = WL.judge(f.cat, v.sa === "" ? NaN : +v.sa, v.sb === "" ? NaN : +v.sb); if (j.error) return j.error;
    var res = {}; res[pr[0]] = j.pts[0]; res[pr[1]] = j.pts[1];
    var what = "Edited: was " + g[0] + "–" + g[1] + " (" + names(f.side[pr[0]]) + " v " + names(f.side[pr[1]]) + ", " + dLabel(f.date) + "), now " + v.sa + "–" + v.sb + " (" + names(side[pr[0]]) + " v " + names(side[pr[1]]) + ", " + dLabel(v.date) + ")";
    return fs().doc("dlFx/" + f.id).update({ side: side, games: [{ 0: +v.sa, 1: +v.sb }], res: res, kind: j.kind, date: v.date, by: me(), at: sv(), audit: (f.audit || []).concat([{ at: Date.now(), by: me(), what: what }]) }).then(function () { return "Result updated"; });
  }, { save: "Save changes", wait: true });
}
function openUndo(id) {
  var f = WL.state.FX[id]; if (!f || f.status !== "PLAYED" || !lead()) return;
  openSheet("Undo this result?", '<p class="hint">' + esc(CAT[f.cat].n) + ": " + esc(tname(f.pair[0])) + " " + scoreLine(f) + " " + esc(tname(f.pair[1])) + " (" + esc(names(f.side[f.pair[0]])) + " v " + esc(names(f.side[f.pair[1]])) + "). The points come off the tables and the match goes back to not played. The change is kept in the match history.</p>", function () {
    var w = f.was, what = "Undone: " + tname(f.pair[0]) + " " + scoreLine(f) + " " + tname(f.pair[1]) + " (" + names(f.side[f.pair[0]]) + " v " + names(f.side[f.pair[1]]) + ", " + dLabel(f.date) + ")";
    var up = w ? { status: w.status, side: w.side || {}, date: w.date || null, court: w.court == null ? null : w.court, slot: w.slot == null ? null : w.slot } : { status: "PENDING", side: {}, date: null, court: null, slot: null };
    up.games = []; up.res = {}; up.kind = ""; up.reason = ""; up.was = null; up.by = me(); up.at = sv(); up.recAt = null;
    up.audit = (f.audit || []).concat([{ at: Date.now(), by: me(), what: what }]);
    LASTSIG = { k: "", t: 0 };
    return fs().doc("dlFx/" + f.id).update(up).then(function () { return "Result undone"; });
  }, { save: "Undo result", wait: true });
}

/* one-time setup */
function makeFixtures() {
  if (!lead()) return;
  if (fxAll().length) { toast("The December fixtures already exist."); return; }
  openSheet("Create December fixtures?", '<p class="hint">This makes all 162 December match slots and the four Sundays (6, 13, 20 and 27 Dec, 3 courts). Do it once.</p>', function () {
    if (fxAll().length) return "The December fixtures already exist.";
    var ops = [{ path: "dl/dec26", data: { sundays: WL.SUNDAYS.slice(), courts: 3, closed: false, closedAt: null, by: me(), at: sv() } }];
    WL.pairs().forEach(function (p) { CATS.forEach(function (c) { for (var n = 1; n <= WL.QUOTA[c]; n++) ops.push({ path: "dlFx/" + WL.fid(p, c, n), data: { pair: p.slice(), cat: c, n: n, status: "PENDING", date: null, court: null, side: {}, games: [], res: {}, kind: "", reason: "", by: "", at: null, audit: [] } }); }); });
    var chunks = []; for (var i = 0; i < ops.length; i += 400) chunks.push(ops.slice(i, i + 400));
    var db = fs();
    return chunks.reduce(function (pr, ch) { return pr.then(function () { var b = db.batch(); ch.forEach(function (o) { b.set(db.doc(o.path), o.data); }); return b.commit(); }); }, Promise.resolve()).then(function () { return (ops.length - 1) + " fixtures created"; });
  }, { save: "Create fixtures", wait: true });
}

/* a small card for a December Sunday (optional, for the Play tab) */
function dayCard(date) {
  css(); WL.start();
  if (!WL.ready()) return "";
  var pl = fxAll().filter(function (f) { return f.status === "PLAYED" && f.date === date; }), st = WL.standings();
  return '<div class="dlg-sec"><h3>December League<small>' + esc(dLabel(date)) + " · " + pl.length + " played</small></h3>" + (pl.length ? '<div class="dlg-card">' + pl.map(function (f) { return resRow(f, false); }).join("") + "</div>" : "") +
    '<button type="button" class="dlg-link" data-act="wlgo" data-v="tables"><span>League tables<small>' + esc(st.teams[0] && st.teams[0].total > 0 ? "Leaders: " + tname(st.teams[0].team) + " " + st.teams[0].totalShow : "No points yet") + "</small></span><b>›</b></button></div>";
}

/* ---------- actions ---------- */
ACT.wlgo = function (v) { if (A.S.view === "league") { A.S.vid = v; render(); window.scrollTo(0, 0); } else go("league", v); };
ACT.wlmake = function () { makeFixtures(); };
ACT.wlattd = function (v) { ATTDATE = v; render(); };
ACT.wlatt = function (v) { var d = attDraft(ATTDATE || defSunday()); if (d[v]) delete d[v]; else d[v] = true; render(); };
ACT.wlattsave = function () { saveAtt(); };
ACT.wlattopen = function () { ATTOPEN = true; render(); };
ACT.wlattclose = function () { ATTOPEN = false; render(); };
ACT.wltab = function (v) { TTAB = v; MOREPUB = false; render(); };
ACT.wlmore = function (v) { if (v === "pub") MOREPUB = !MOREPUB; else MOREDESK = !MOREDESK; render(); };
ACT.wlpair = function (v) { readScores(); if (REC.pair !== v) { REC.pair = v; REC.side = {}; REC.err = []; } render(); };
ACT.wlcat = function (v) { readScores(); if (REC.cat !== v && CAT[v]) { REC.cat = v; REC.side = {}; REC.err = []; } render(); };
ACT.wldate = function (v) { readScores(); REC.date = v; render(); };
ACT.wlpick = function (v) {
  readScores();
  var i = v.indexOf("|"), t = v.slice(0, i), id = v.slice(i + 1), c = CAT[REC.cat], cur = (REC.side[t] || []).slice();
  if (cur.indexOf(id) >= 0) cur.splice(cur.indexOf(id), 1);
  else if (REC.cat === "xd") { var g = WL.gender(id); cur = cur.filter(function (x) { return WL.gender(x) !== g; }); cur.push(id); cur.sort(function (a, b) { return WL.gender(a) === "m" ? -1 : WL.gender(b) === "m" ? 1 : 0; }); }
  else { cur.push(id); while (cur.length > c.size) cur.shift(); }
  REC.side[t] = cur; REC.err = []; render();
};
ACT.wlsave = function () { save(); };
ACT.wlclear = function () { REC.side = {}; REC.a = ""; REC.b = ""; REC.err = []; render(); };
ACT.wledit = function (v) { openEdit(v); };
ACT.cbday = function (v) { CB.date = v; render(); };
ACT.cbcourts = function (v) { var k = +v; if (!lead() || (k !== 2 && k !== 3)) return; fs().doc("dl/dec26").set({ courts: k }, { merge: true }).then(function () { toast(k + " courts"); }, oops); };
ACT.cbsave = function (v) { cbSave(v); };
ACT.cbadd = function (v) { addSheet(+v); };
ACT.cbaddp = function (v) { var p = String(v).split("|"); addSheet(+p[0], p[1], p[2]); };
ACT.cbppl = function (v) { pplSheet(v); };
ACT.cbmove = function (v) { moveSheet(v); };
ACT.cbwo = function (v) { woSheet(v); };
ACT.cbwoundo = function (v) { woUndo(v); };
ACT.cbdrop = function (v) { dropSheet(v); };
ACT.cbfill = function () { fillFromPlan(); };
ACT.cbclear = function () { clearUnplayed(); };
ACT.wlimpday = function (v) { var t = document.getElementById("wlimpt"); if (t) IMP.text = t.value; IMP.date = v; IMP.rows = null; render(); };
ACT.wlimpcheck = function () { var t = document.getElementById("wlimpt"); if (t) IMP.text = t.value; impCheck(); render(); };
ACT.wlimpsave = function () { impSave(); };
ACT.wlfixrev = function () { fixReversed(); };
ACT.wlundo = function (v) { openUndo(v); };
document.addEventListener("input", function (e) { var id = e.target && e.target.id; if (id === "wlsa") REC.a = e.target.value; else if (id === "wlsb") REC.b = e.target.value; });


/* ---------- Court board (Club Lead, match day): every court side by side, all matches open ---------- */
var CB = { date: "", draft: {}, busy: false };
var GAMEMIN = 10;
function cbDate() { return CB.date || (CB.date = defSunday()); }
function nCourts() { var s = WL.state.SEASON; return (s && +s.courts) || 3; }
function onDay(d) { return fxAll().filter(function (f) { return f.date === d && f.court && (f.status === "SCHEDULED" || f.status === "PLAYED" || f.status === "WALKOVER"); }); }
function courtList(d, c) { return onDay(d).filter(function (f) { return +f.court === c; }).sort(function (a, b) { return (a.slot == null ? 999 : a.slot) - (b.slot == null ? 999 : b.slot) || ((a.recAt || 0) - (b.recAt || 0)); }); }
function nextSlot(d, c) { var m = -1; courtList(d, c).forEach(function (f) { if (f.slot != null && +f.slot > m) m = +f.slot; }); return m + 1; }
function slotTime(i) { var t = 15 * 60 + i * GAMEMIN, h = Math.floor(t / 60), m = t % 60; return ((h % 12) || 12) + ":" + (m < 10 ? "0" : "") + m; }
function cbCard(f, i) {
  var a = f.pair[0], b = f.pair[1], c = CAT[f.cat], h = '<div class="cb-m ' + f.status.toLowerCase() + '"><div class="cb-top"><span>' + (i + 1) + " · " + esc(c.sh || c.n) + "</span><span>" + (f.status === "SCHEDULED" ? "~" + slotTime(i) : f.status === "WALKOVER" ? "Walkover" : esc(kindWord(f.kind))) + "</span></div>";
  h += '<div class="cb-sd"><b>' + tdot(a) + "</b><small>" + esc(names(f.side[a])) + "</small></div>";
  if (f.status === "SCHEDULED") {
    var dr = CB.draft[f.id] || ["", ""];
    h += '<div class="cb-sc"><input type="number" inputmode="numeric" min="0" max="30" data-cb="' + esc(f.id) + '|0" value="' + esc(dr[0]) + '" aria-label="' + esc(tname(a)) + ' score"><span>–</span><input type="number" inputmode="numeric" min="0" max="30" data-cb="' + esc(f.id) + '|1" value="' + esc(dr[1]) + '" aria-label="' + esc(tname(b)) + ' score"><button type="button" class="btn sm" data-act="cbsave" data-v="' + esc(f.id) + '">Save</button></div>';
  } else if (f.status === "PLAYED") {
    h += '<div class="cb-res"><b>' + scoreLine(f) + '</b><span class="pt">+' + WL.fmt(f.res[a] || 0) + " / +" + WL.fmt(f.res[b] || 0) + "</span></div>";
  } else {
    var w = (f.res[a] || 0) > 0 ? a : b;
    h += '<div class="cb-res"><b>W/O</b><span class="pt">' + esc(tname(w)) + " +" + WL.fmt(f.res[w] || 0) + "</span></div>";
  }
  h += '<div class="cb-sd"><b>' + tdot(b) + "</b><small>" + esc(names(f.side[b])) + "</small></div>";
  if (f.status === "SCHEDULED") h += '<div class="cb-acts"><button type="button" data-act="cbppl" data-v="' + esc(f.id) + '">Players</button><button type="button" data-act="cbmove" data-v="' + esc(f.id) + '">Court</button><button type="button" data-act="cbwo" data-v="' + esc(f.id) + '">Walkover</button><button type="button" data-act="cbdrop" data-v="' + esc(f.id) + '">Not played</button></div>';
  else h += '<div class="cb-acts">' + (f.status === "PLAYED" ? '<button type="button" data-act="wledit" data-v="' + esc(f.id) + '">Edit score</button><button type="button" class="red" data-act="wlundo" data-v="' + esc(f.id) + '">Undo</button>' : '<button type="button" class="red" data-act="cbwoundo" data-v="' + esc(f.id) + '">Undo walkover</button>') + "</div>";
  return h + "</div>";
}
function boardView() {
  css(); WL.start();
  var h = hdr("Court board", true) + '<div class="dlg dlg-board">';
  if (!lead()) return h + '<div class="empty">Only the Club Lead can use the court board.</div></div>';
  if (!WL.ready()) return h + loading() + "</div>";
  if (!fxAll().length) return h + '<div class="empty">Create the December fixtures first, in the Results desk.</div><button type="button" class="btn" data-act="wlgo" data-v="desk">Open the Results desk</button></div>';
  var d = cbDate(), n = nCourts(), all = onDay(d), left = all.filter(function (f) { return f.status === "SCHEDULED"; }).length, done = all.length - left;
  h += '<div class="cb-bar"><div class="dlg-chips">' + WL.sundays().map(function (x) { return '<button type="button" class="dlg-chip' + (x === d ? " on" : "") + '" data-act="cbday" data-v="' + x + '">' + esc(dLabel(x)) + "</button>"; }).join("") + '</div><div class="dlg-chips"><span class="dlg-note">Courts</span>' + [2, 3].map(function (k) { return '<button type="button" class="dlg-chip' + (k === n ? " on" : "") + '" data-act="cbcourts" data-v="' + k + '">' + k + "</button>"; }).join("") + "</div>" +
    '<span class="dlg-note">' + done + " done · " + left + " to play</span>";
  var canPlan = window.WLC && WLC.suggestions && WL.slDate() === d;
  if (canPlan) h += '<button type="button" class="btn sm" data-act="cbfill">Fill courts from the match plan</button>';
  if (left) h += '<button type="button" class="btn sm ghost" data-act="cbclear">Clear unplayed (' + left + ")</button>";
  h += "</div>";
  var extra = all.filter(function (f) { return +f.court > n; });
  h += '<div class="cb-grid" style="--n:' + n + '">';
  for (var c = 1; c <= n; c++) {
    var L = courtList(d, c).concat(c === n ? extra : []), lft = L.filter(function (f) { return f.status === "SCHEDULED"; }).length;
    h += '<div class="cb-col"><div class="cb-ch"><b>Court ' + c + "</b><small>" + L.length + " matches · " + lft + " left</small></div>" + L.map(cbCard).join("") +
      '<button type="button" class="cb-add" data-act="cbadd" data-v="' + c + '">+ Add match</button></div>';
  }
  h += "</div>";
  h += '<div class="cb-foot"><button type="button" class="dlg-link" data-act="wlgo" data-v="desk"><span>Results desk<small>Attendance and the full list</small></span><b>›</b></button></div>';
  return h + "</div>";
}
/* keep typed scores across re-draws */
document.addEventListener("input", function (e) { var t = e.target, k = t && t.getAttribute && t.getAttribute("data-cb"); if (!k) return; var p = k.split("|"), dr = CB.draft[p[0]] || (CB.draft[p[0]] = ["", ""]); dr[+p[1]] = t.value; });
function fxUp(f, up, what) {
  up.by = me(); up.at = sv(); up.audit = (f.audit || []).concat([{ at: Date.now(), by: me(), what: what }]);
  return fs().doc("dlFx/" + f.id).update(up);
}
function cbSave(id) {
  var f = WL.state.FX[id]; if (!f || f.status !== "SCHEDULED" || !lead() || CB.busy) return;
  var dr = CB.draft[id] || ["", ""], el0 = document.querySelector('[data-cb="' + id + '|0"]'), el1 = document.querySelector('[data-cb="' + id + '|1"]');
  if (el0) dr[0] = el0.value; if (el1) dr[1] = el1.value;
  var pr = f.pair, j = WL.judge(f.cat, dr[0] === "" ? NaN : +dr[0], dr[1] === "" ? NaN : +dr[1]);
  if (j.error) { toast(j.error); return; }
  var probs = WL.check({ id: f.id, pair: pr, cat: f.cat }, f.side);
  if (probs.length) { toast("Not saved: " + probs[0]); return; }
  var res = {}; res[pr[0]] = j.pts[0]; res[pr[1]] = j.pts[1];
  var sa = +dr[0], sb = +dr[1];
  CB.busy = true;
  fxUp(f, { status: "PLAYED", games: [{ 0: sa, 1: sb }], res: res, kind: j.kind, reason: "", recAt: Date.now(), was: { status: "SCHEDULED", side: f.side || {}, date: f.date || null, court: f.court == null ? null : f.court, slot: f.slot == null ? null : f.slot } },
    "Recorded " + tname(pr[0]) + " " + sa + "–" + sb + " " + tname(pr[1]) + " (" + names(f.side[pr[0]]) + " v " + names(f.side[pr[1]]) + ", " + dLabel(f.date) + ", court " + f.court + ")").then(function () {
    CB.busy = false; delete CB.draft[id]; toast("Saved: " + tname(pr[0]) + " " + sa + "–" + sb + " " + tname(pr[1])); redraw();
  }, function (e) { CB.busy = false; oops(e); });
}
function schedule(f, side, d, court, slot, what) {
  var probs = WL.check({ id: f.id, pair: f.pair, cat: f.cat }, side);
  if (probs.length) return probs[0];
  return fxUp(f, { status: "SCHEDULED", side: side, date: d, court: court, slot: slot }, what).then(function () { return "Added to court " + court; });
}
function pickSide(t, cat, sel) { return '<div class="dlg-side"><div class="dlg-attp">' + tdot(t) + '<span>choose ' + CAT[cat].size + "</span></div>" + checksBox("p_" + t, pickable(t, cat).map(function (id) { return { v: id, l: pname(id) }; }), sel || []) + "</div>"; }
function checksBox(name, opts, sel) { return '<div class="dlg-chips">' + opts.map(function (o) { return '<label class="dlg-chip cb-ck"><input type="checkbox" name="' + name + '" value="' + esc(o.v) + '"' + (sel.indexOf(o.v) >= 0 ? " checked" : "") + "> " + esc(o.l) + "</label>"; }).join("") + "</div>"; }
function ticked(form, name) { return Array.prototype.filter.call(form.querySelectorAll('input[name="' + name + '"]'), function (x) { return x.checked; }).map(function (x) { return x.value; }); }
function addSheet(court, pairK, cat) {
  var d = cbDate(), ps = WL.pairs(), pk = pairK || WL.pairKey(ps[0][0], ps[0][1]), pr = splitKey(pk); cat = cat || "ms";
  var body = '<span class="dlg-note">Teams</span><div class="dlg-chips">' + ps.map(function (p) { var k = WL.pairKey(p[0], p[1]); return '<button type="button" class="dlg-chip' + (k === pk ? " on" : "") + '" data-act="cbaddp" data-v="' + court + "|" + k + "|" + cat + '">' + esc(pairName(p)) + "</button>"; }).join("") + "</div>" +
    '<span class="dlg-note">Match</span><div class="dlg-chips">' + CATS.map(function (k) { var lf = WL.left(pr, k); return '<button type="button" class="dlg-chip' + (k === cat ? " on" : "") + '" data-act="cbaddp" data-v="' + court + "|" + pk + "|" + k + '">' + esc(CAT[k].n) + "<small>" + lf + " left</small></button>"; }).join("") + "</div>" + pr.map(function (t) { return pickSide(t, cat, []); }).join("");
  openSheet("Add a match · Court " + court, body, function (form) {
    var side = {}; pr.forEach(function (t) { side[t] = ticked(form, "p_" + t); });
    var slot = WL.state.FX ? fxAll().filter(function (f) { return f.status === "PENDING" && WL.pairKey(f.pair[0], f.pair[1]) === pk && f.cat === cat; }).sort(function (a, b) { return a.n - b.n; })[0] : null;
    if (!slot) return "All " + CAT[cat].n + " matches between " + pairName(pr) + " are already played or on a court.";
    return schedule(slot, side, d, court, nextSlot(d, court), "Put on court " + court + ": " + CAT[cat].n + " " + names(side[pr[0]]) + " v " + names(side[pr[1]]));
  }, { save: "Add to court " + court, wait: true });
}
function pplSheet(id) {
  var f = WL.state.FX[id]; if (!f || f.status !== "SCHEDULED") return;
  openSheet("Change players", '<p class="hint">' + esc(CAT[f.cat].n) + " · " + esc(pairName(f.pair)) + " · Court " + f.court + "</p>" + f.pair.map(function (t) { return pickSide(t, f.cat, f.side[t] || []); }).join(""), function (form) {
    var side = {}; f.pair.forEach(function (t) { side[t] = ticked(form, "p_" + t); });
    return schedule(f, side, f.date, f.court, f.slot, "Players changed: " + names(side[f.pair[0]]) + " v " + names(side[f.pair[1]]));
  }, { save: "Save players", wait: true });
}
function moveSheet(id) {
  var f = WL.state.FX[id]; if (!f || f.status !== "SCHEDULED") return;
  var n = nCourts(), body = '<p class="hint">' + esc(CAT[f.cat].n) + " · " + esc(names(f.side[f.pair[0]])) + " v " + esc(names(f.side[f.pair[1]])) + "</p>" + selBox("court", "Move to", Array.apply(null, Array(n)).map(function (x, i) { return { v: i + 1, l: "Court " + (i + 1) + (i + 1 === +f.court ? " (now)" : "") }; }), f.court) +
    selBox("pos", "Where", [{ v: "end", l: "At the end of the queue" }, { v: "next", l: "Next up on that court" }], "end");
  openSheet("Move to another court", body, function (form) {
    var v = F.vals(form, ["court", "pos"]), c = +v.court, d = f.date, L = courtList(d, c).filter(function (x) { return x.id !== f.id; });
    var slot = v.pos === "next" ? (function () { var sch = L.filter(function (x) { return x.status === "SCHEDULED"; }); return sch.length ? (sch[0].slot == null ? 0 : +sch[0].slot) - 0.5 : nextSlot(d, c); })() : nextSlot(d, c);
    return fxUp(f, { court: c, slot: slot }, "Moved to court " + c).then(function () { return "Moved to court " + c; });
  }, { save: "Move", wait: true });
}
function woSheet(id) {
  var f = WL.state.FX[id]; if (!f || f.status !== "SCHEDULED") return;
  var pr = f.pair;
  openSheet("Walkover", '<p class="hint">' + esc(CAT[f.cat].n) + ": " + esc(names(f.side[pr[0]])) + " v " + esc(names(f.side[pr[1]])) + '</p><p class="hint">Only when one team has refused or not turned up, and has nobody else who can play this match. Otherwise put it back as not played: it stays open until the end of the month.</p>' +
    selBox("win", "Walkover win goes to", pr.map(function (t) { return { v: t, l: tname(t) + " (the team that was ready)" }; }), pr[0]) + F.fld("text", "why", "Reason", "", 'placeholder="e.g. Spartans had no man free"'), function (form) {
    var v = F.vals(form, ["win", "why"]); if (!String(v.why || "").trim()) return "Write the reason. It goes in the match history.";
    var res = {}; pr.forEach(function (t) { res[t] = t === v.win ? WL.pts(f.cat, "walkover") : 0; });
    return fxUp(f, { status: "WALKOVER", res: res, kind: "walkover", games: [], reason: v.why, recAt: Date.now(), was: { status: "SCHEDULED", side: f.side || {}, date: f.date || null, court: f.court, slot: f.slot == null ? null : f.slot } }, "Walkover to " + tname(v.win) + ": " + v.why).then(function () { return "Walkover recorded"; });
  }, { save: "Record walkover", wait: true });
}
function woUndo(id) {
  var f = WL.state.FX[id]; if (!f || f.status !== "WALKOVER") return;
  openSheet("Undo this walkover?", '<p class="hint">The points come off the tables and the match goes back on its court, not played.</p>', function () {
    var w = f.was || {};
    return fxUp(f, { status: w.status || "PENDING", side: w.side || {}, date: w.date || null, court: w.court == null ? null : w.court, slot: w.slot == null ? null : w.slot, res: {}, kind: "", reason: "", games: [], was: null, recAt: null }, "Walkover undone").then(function () { return "Walkover undone"; });
  }, { save: "Undo walkover", wait: true });
}
function dropSheet(id) {
  var f = WL.state.FX[id]; if (!f || f.status !== "SCHEDULED") return;
  openSheet("Not played today?", '<p class="hint">' + esc(CAT[f.cat].n) + ": " + esc(names(f.side[f.pair[0]])) + " v " + esc(names(f.side[f.pair[1]])) + ". It comes off the court and goes back to the month's list of matches still to play. No points change.</p>", function () {
    return fxUp(f, { status: "PENDING", side: {}, date: null, court: null, slot: null }, "Taken off court " + f.court + " (not played)").then(function () { return "Back on the to-play list"; });
  }, { save: "Take it off the court", wait: true });
}
function fillFromPlan() {
  var d = cbDate(); if (WL.slDate() !== d) return toast("The match plan is only for today.");
  var r; try { r = WLC.suggestions(d); } catch (e) { r = null; }
  if (!r || r.sealed) return toast("The match plan opens at 3 PM, when the captains' lists unseal.");
  var q0 = (r.queue || []).filter(function (m) { var f = WL.state.FX[m.fid]; return f && f.status === "PENDING" && m.court <= nCourts(); });
  /* only today's fair share: by the end of Sunday k of 4, each team pair has at most ceil(quota x k/4) of each match type used */
  var suns = WL.sundays(), k = suns.indexOf(d) + 1 || 1, used = {};
  fxAll().forEach(function (f) { if (f.status !== "PENDING") { var key = WL.pairKey(f.pair[0], f.pair[1]) + "|" + f.cat; used[key] = (used[key] || 0) + 1; } });
  var q = [];
  q0.slice().sort(function (a, b) { return a.slot - b.slot || a.court - b.court; }).forEach(function (m) {
    var f = WL.state.FX[m.fid], key = WL.pairKey(f.pair[0], f.pair[1]) + "|" + f.cat, cap = Math.ceil(WL.QUOTA[f.cat] * k / suns.length);
    if ((used[key] || 0) < cap) { used[key] = (used[key] || 0) + 1; q.push(m); }
  });
  if (!q.length) return toast("Today's share of matches is already on the courts or played.");
  var base = {}, seq = {}; for (var c = 1; c <= nCourts(); c++) { base[c] = nextSlot(d, c); seq[c] = 0; }
  q.forEach(function (m) { m._slot = base[m.court] + seq[m.court]++; });
  openSheet("Fill the courts?", '<p class="hint">Adds ' + q.length + " legal matches from the match plan: today's fair share for each pair of teams, court by court, after anything already on the courts. You can still change players, move courts or take any match off.</p>", function () {
    var b = fs().batch(), n = 0;
    q.forEach(function (m) { var f = WL.state.FX[m.fid]; b.update(fs().doc("dlFx/" + f.id), { status: "SCHEDULED", side: m.side, date: d, court: m.court, slot: m._slot, by: me(), at: sv(), audit: (f.audit || []).concat([{ at: Date.now(), by: me(), what: "Put on court " + m.court + " from the match plan" }]) }); n++; });
    return b.commit().then(function () { return n + " matches added to the courts"; });
  }, { save: "Fill the courts", wait: true });
}
function clearUnplayed() {
  var d = cbDate(), L = onDay(d).filter(function (f) { return f.status === "SCHEDULED"; });
  if (!L.length) return toast("Nothing unplayed on the courts.");
  openSheet("Clear unplayed matches?", '<p class="hint">Takes all ' + L.length + " not-yet-played matches off today's courts. They go back to the month's to-play list. Played results and walkovers stay exactly as they are.</p>", function () {
    var b = fs().batch();
    L.forEach(function (f) { b.update(fs().doc("dlFx/" + f.id), { status: "PENDING", side: {}, date: null, court: null, slot: null, by: me(), at: sv(), audit: (f.audit || []).concat([{ at: Date.now(), by: me(), what: "Cleared from court " + f.court + " (not played)" }]) }); });
    return b.commit().then(function () { return L.length + " matches taken off the courts"; });
  }, { save: "Clear them", wait: true });
}

/* ---------- Paste results (Club Lead): check a whole day's results, then save them in one go ---------- */
var IMP = { text: "", date: "", rows: null, plan: null, busy: false };
var CATW = { ms: "ms", ws: "ws", md: "md", xd: "xd" };
function teamByName(w) { w = String(w || "").toLowerCase(); return TEAMS.filter(function (t) { return t === w || tname(t).toLowerCase() === w; })[0] || ""; }
function playerIn(t, nm) {
  var sq = WL.squads()[t] || [], n = String(nm || "").trim().toLowerCase(); if (!n) return { err: "missing player" };
  var ex = sq.filter(function (id) { return pname(id).toLowerCase() === n; });
  if (ex.length === 1) return { id: ex[0] };
  var st = sq.filter(function (id) { return pname(id).toLowerCase().indexOf(n) === 0 || pname(id).toLowerCase().split(" ")[0] === n; });
  if (st.length === 1) return { id: st[0] };
  return { err: st.length ? "\"" + nm + "\" matches more than one " + tname(t) + " player" : "\"" + nm + "\" isn't in the " + tname(t) + " squad" };
}
function impCheck() {
  var sqAll = WL.squads(), nSq = 0; TEAMS.forEach(function (t) { nSq += (sqAll[t] || []).length; });
  if (!nSq) { IMP.rows = null; IMP.plan = null; toast("The squads are still loading. Wait a few seconds and tap Check again."); return; }
  var d = IMP.date || (IMP.date = defSunday()), lines = IMP.text.split(/\n/).map(function (x) { return x.trim(); }).filter(function (x) { return /^(ms|ws|md|xd)\b/i.test(x); });
  var FX = WL.state.FX, backup = {}, ups = {}, rows = [];
  var FLDS = ["status", "side", "date", "court", "res", "games"];
  function keep(f) { if (backup[f.id]) return; var o = {}; FLDS.forEach(function (k) { o[k] = f[k] === undefined ? undefined : JSON.parse(JSON.stringify(f[k])); }); backup[f.id] = o; }
  /* 1. this Sunday's unplayed court matches come off first */
  fxAll().forEach(function (f) { if (f.status === "SCHEDULED" && f.date === d) { keep(f); f.status = "PENDING"; ups[f.id] = { status: "PENDING", side: {}, date: null, court: null, slot: null, audit: (f.audit || []).concat([{ at: Date.now(), by: me(), what: "Taken off court " + f.court + " (not played) when the day's results were pasted" }]) }; f.side = {}; f.date = null; f.court = null; } });
  var cleared = Object.keys(ups).length;
  /* 2. each line: read it, check it, give it a free slot, count it for the lines after it */
  lines.forEach(function (ln, i) {
    var r = { n: i + 1, line: ln, errs: [] };
    var m = ln.match(/^(ms|ws|md|xd)\s+(\S+)\s+(.+?)\s+v\s+(\S+)\s+(.+?)\s*:\s*(\d+)\s*[-–]\s*(\d+)\s*$/i);
    if (!m) { r.errs.push("Can't read this line. Use: MS Team Player v Team Player: 15-12"); rows.push(r); return; }
    var cat = m[1].toLowerCase(), a = teamByName(m[2]), b = teamByName(m[4]);
    if (!a) r.errs.push("Team \"" + m[2] + "\" not found"); if (!b) r.errs.push("Team \"" + m[4] + "\" not found");
    if (r.errs.length) { rows.push(r); return; }
    var side = {}; [[a, m[3]], [b, m[5]]].forEach(function (x) { side[x[0]] = x[1].split(/\s*&\s*/).map(function (nm) { var q = playerIn(x[0], nm); if (q.err) r.errs.push(q.err); return q.id; }); });
    var sa = +m[6], sb = +m[7], j = WL.judge(cat, sa, sb); if (j.error) r.errs.push(j.error);
    var pr = [a, b];
    if (!r.errs.length) {
      var key = WL.pairKey(a, b), slot = fxAll().filter(function (f) { return f.status === "PENDING" && f.cat === cat && WL.pairKey(f.pair[0], f.pair[1]) === key; }).sort(function (x, y) { return x.n - y.n; })[0];
      if (!slot) r.errs.push("All " + CAT[cat].n + " matches between " + tname(a) + " and " + tname(b) + " are already played");
      else {
        var probs = WL.check({ id: slot.id, pair: slot.pair, cat: cat }, side); probs.forEach(function (e) { r.errs.push(e); });
        if (!probs.length) {
          var res = {}; res[a] = j.pts[0]; res[b] = j.pts[1];
          /* scores are stored in the fixture's own team order (slot.pair), not the order of the pasted line */
          var g0 = slot.pair[0] === a ? sa : sb, g1 = slot.pair[0] === a ? sb : sa;
          keep(slot);
          var what = "Recorded " + tname(a) + " " + sa + "–" + sb + " " + tname(b) + " (" + names(side[a]) + " v " + names(side[b]) + ", " + dLabel(d) + ", pasted)";
          ups[slot.id] = { status: "PLAYED", side: side, games: [{ 0: g0, 1: g1 }], res: res, kind: j.kind, date: d, court: null, slot: null, reason: "", recAt: Date.now() + i, was: null, audit: (slot.audit || []).concat([{ at: Date.now(), by: me(), what: what }]) };
          slot.status = "PLAYED"; slot.side = side; slot.date = d; slot.res = res; slot.games = [[g0, g1]];
          r.ok = { a: a, b: b, cat: cat, side: side, sa: sa, sb: sb, pts: [j.pts[0], j.pts[1]], kind: j.kind };
        }
      }
    }
    rows.push(r);
  });
  /* 3. put the live data back exactly as it was: nothing is saved until "Save" */
  Object.keys(backup).forEach(function (id) { var f = FX[id], o = backup[id]; FLDS.forEach(function (k) { if (o[k] === undefined) delete f[k]; else f[k] = o[k]; }); });
  IMP.rows = rows; IMP.plan = { ups: ups, cleared: cleared, n: rows.filter(function (x) { return x.ok; }).length, bad: rows.filter(function (x) { return !x.ok; }).length };
}
function reversed() {
  return fxAll().filter(function (f) {
    if (f.status !== "PLAYED" || !f.pair || !f.res || !f.games || !f.games[0]) return false;
    var a = f.pair[0], b = f.pair[1], ra = +f.res[a] || 0, rb = +f.res[b] || 0, g = f.games[0], ga = +g[0], gb = +g[1];
    if (ra === rb || ga === gb) return false;
    return (ra > rb) !== (ga > gb);
  });
}
function fixReversed() {
  var L = reversed(); if (!L.length || !lead()) return;
  openSheet("Fix " + L.length + " reversed scores?", '<p class="hint">These scores were saved the wrong way round. The points are right; only the score order is wrong, which made the wins and losses wrong. Each one gets turned round:</p>' + L.map(function (f) { var a = f.pair[0], b = f.pair[1], g = f.games[0]; return '<div class="dlg-res"><span>' + tdot(a) + " " + esc(names(f.side[a])) + " " + g[0] + "–" + g[1] + " → <b>" + g[1] + "–" + g[0] + "</b> " + esc(names(f.side[b])) + " " + tdot(b) + "</span></div>"; }).join(""), function () {
    var b = fs().batch();
    L.forEach(function (f) { var g = f.games[0]; b.update(fs().doc("dlFx/" + f.id), { games: [{ 0: +g[1], 1: +g[0] }], by: me(), at: sv(), audit: (f.audit || []).concat([{ at: Date.now(), by: me(), what: "Score turned round: saved as " + g[0] + "–" + g[1] + ", should be " + g[1] + "–" + g[0] + " (points unchanged)" }]) }); });
    return b.commit().then(function () { return L.length + " scores fixed"; });
  }, { save: "Fix them", wait: true });
}
function impView() {
  css(); WL.start();
  var h = hdr("Paste results", true) + '<div class="dlg">';
  if (!lead()) return h + '<div class="empty">Only the Club Lead can do this.</div></div>';
  if (!WL.ready()) return h + loading() + "</div>";
  if (!fxAll().length) return h + '<div class="empty">Create the December fixtures first.</div></div>';
  var d = IMP.date || (IMP.date = defSunday());
  h += '<div class="dlg-sec"><h3>1 · Sunday</h3><div class="dlg-chips">' + WL.sundays().map(function (x) { return '<button type="button" class="dlg-chip' + (x === d ? " on" : "") + '" data-act="wlimpday" data-v="' + x + '">' + esc(dLabel(x)) + "</button>"; }).join("") + "</div></div>";
  h += '<div class="dlg-sec"><h3>2 · Paste the results</h3><span class="dlg-note">One match per line, like: MS Gladiators Bhasura v Samurais Dhanujaya: 17-15. Other lines are ignored.</span><textarea id="wlimpt" rows="9" style="width:100%;font:600 14px/1.5 Poppins,sans-serif;padding:12px;border-radius:14px;border:1px solid var(--edge,#2a2a48);background:var(--bg,#0b0b16);color:#fff">' + esc(IMP.text) + '</textarea><button type="button" class="btn" data-act="wlimpcheck">Check results</button></div>';
  if (IMP.rows) {
    var P = IMP.plan, tot = {};
    IMP.rows.forEach(function (r) { if (r.ok) { tot[r.ok.a] = (tot[r.ok.a] || 0) + r.ok.pts[0]; tot[r.ok.b] = (tot[r.ok.b] || 0) + r.ok.pts[1]; } });
    h += '<div class="dlg-sec"><h3>3 · Check<small>' + P.n + " ready" + (P.bad ? " · " + P.bad + " to fix" : "") + "</small></h3>";
    if (P.cleared) h += '<span class="dlg-note">Also takes ' + P.cleared + " unplayed matches off the courts for " + esc(dLabel(d)) + ".</span>";
    h += '<div class="dlg-card">' + IMP.rows.map(function (r) {
      if (!r.ok) return '<div class="dlg-res" style="border-left:3px solid #ff5f7e;padding-left:8px"><span><b>Line ' + r.n + "</b> " + esc(r.line) + '</span><span style="color:#ff8aa6">' + esc(r.errs.join(" · ")) + "</span></div>";
      var o = r.ok; return '<div class="dlg-res"><span>' + tdot(o.a) + " " + esc(names(o.side[o.a])) + " <b>" + o.sa + "–" + o.sb + "</b> " + esc(names(o.side[o.b])) + " " + tdot(o.b) + ' <small class="muted">' + esc(CAT[o.cat].sh || CAT[o.cat].n) + '</small></span><span class="dlg-note">+' + WL.fmt(o.pts[0]) + " / +" + WL.fmt(o.pts[1]) + " · " + esc(kindWord(o.kind)) + "</span></div>";
    }).join("") + "</div>";
    h += '<span class="dlg-note">Match points in this paste: ' + Object.keys(tot).map(function (t) { return esc(tname(t)) + " " + WL.fmt(tot[t]); }).join(" · ") + "</span>";
    h += P.bad ? '<span class="dlg-note" style="color:#ff8aa6">Fix the red lines in the box above and check again. Nothing is saved until every line is ready.</span>' : '<button type="button" class="btn" data-act="wlimpsave">Save ' + P.n + " results</button>";
    h += "</div>";
  }
  return h + "</div>";
}
function impSave() {
  if (!lead() || IMP.busy || !IMP.plan || IMP.plan.bad || !IMP.plan.n) return;
  impCheck(); if (IMP.plan.bad) { redraw(); return toast("Something changed: check the red lines."); }
  var ids = Object.keys(IMP.plan.ups), b = fs().batch();
  ids.forEach(function (id) { var u = IMP.plan.ups[id]; u.by = me(); u.at = sv(); b.update(fs().doc("dlFx/" + id), u); });
  IMP.busy = true;
  b.commit().then(function () { var n = IMP.plan.n; IMP.busy = false; IMP.text = ""; IMP.rows = null; IMP.plan = null; toast(n + " results saved"); ACT.wlgo("tables"); }, function (e) { IMP.busy = false; oops(e); });
}
function view(vid) { return vid === "desk" ? deskView() : vid === "courts" ? boardView() : vid === "paste" ? impView() : tablesView(); }
WL.view = view; WL.deskCard = deskCard; WL.deskView = deskView; WL.tablesView = tablesView; WL.tablesBody = tablesOnly; WL.dayCard = dayCard;
WL._desk = { REC: REC, ATTD: ATTD, save: save, makeFixtures: makeFixtures };
/* "Play this" from the captains' match plan: fill the Record a match form and open the desk */
WL.recordSheet = function (pf) {
  if (!pf || !pf.pair || !pf.cat || !CAT[pf.cat]) return;
  REC.pair = WL.pairKey(pf.pair[0], pf.pair[1]); REC.cat = pf.cat; REC.date = pf.date || ""; REC.a = ""; REC.b = ""; REC.err = [];
  REC.side = {}; Object.keys(pf.side || {}).forEach(function (t) { REC.side[t] = (pf.side[t] || []).slice(); });
  try { closeSheet(); } catch (e) {}
  ACT.wlgo("desk");
  setTimeout(function () { var el = document.getElementById("wlsa"); if (el) { el.scrollIntoView({ block: "center" }); } }, 120);
};
})();
