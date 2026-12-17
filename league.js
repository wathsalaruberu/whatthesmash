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
/* 14 Dec: captains help run the day (open the list, enter scores, mark their own team's attendance). The Club Lead still confirms the day. */
function capT() { var m = me(), f = ""; if (!m) return ""; try { TEAMS.forEach(function (t) { var x = A.TEAM && A.TEAM[t]; if (x && x.captain === m) f = t; }); } catch (e) {} return f; }
function helper() { return lead() || !!capT(); }
function oops(e) { console.error(e); var c = e && e.code; toast(c === "permission-denied" ? "Not allowed. The database rules may need updating." : "Couldn't save. Check the internet and try again."); }
function redraw() { try { F.soon(); } catch (e) { render(); } }
var CAT = WL.cat, CATS = WL.CATS, TEAMS = WL.TEAMS;
var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dLabel(d) { if (!d) return ""; var p = d.split("-"); return +p[2] + " " + MON[+p[1] - 1]; }
/* 13 Dec: green arrow = moved up since before the latest day, red = moved down */
function mvh(k, key) { var n = WL.move ? WL.move(k, key) : 0; if (!n) return ""; return '<span class="wmv ' + (n > 0 ? "up" : "dn") + '" title="' + (n > 0 ? "Up " : "Down ") + Math.abs(n) + '"><svg viewBox="0 0 10 7" width="8" height="6" aria-hidden="true"><path d="' + (n > 0 ? "M5 0L10 7H0z" : "M0 0H10L5 7z") + '" fill="currentColor"/></svg>' + Math.abs(n) + "</span>"; }
function tlg(t) { var u = F.tlogo ? F.tlogo(t) : ""; return u ? '<img class="dlg-tl" src="' + u + '" alt="">' : '<i style="background:' + tdef(t).color + '"></i>'; }
function tstrip(t) { return ' style="box-shadow:inset 4px 0 0 ' + tdef(t).color + '"'; }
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
    ".dlg-hero{border-radius:22px;padding:16px;background:var(--surface);border:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:6px}",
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
    ".wmv{display:inline-flex;align-items:center;gap:1px;font-size:8.5px;font-weight:900;line-height:1;letter-spacing:-.02em}", ".wmv.up{color:#3ddc84}", ".wmv.dn{color:#ff4d6d}", ".dlg-rk{position:relative;text-align:center}", ".dlg-tt td:first-child .dlg-rk{margin-right:3px}", ".dlg-pl .wmv,.dlg-tn .wmv{flex:none;margin-left:4px}", "@media (max-width:379px){.dlg-tt .dlg-pl .dlg-tl{display:none}}", "@media (max-width:340px){.dlg-tt td .dlg-pl .nm{font-size:12px!important;letter-spacing:-.02em}.dlg-tt td .dlg-pl .av{display:none}}", ".dlg-tlmv{display:inline-flex;align-items:center;gap:3px}", ".dlg-avmv{position:relative;display:inline-flex;flex:none}", ".dlg-avmv .wmv{position:absolute;left:-6px;bottom:-5px;background:#0b0b18;border-radius:6px;padding:1px 3px 1px 2px;box-shadow:0 0 0 1px rgba(255,255,255,.08)}",
    ".dlg-tn{display:inline-flex;align-items:center;gap:7px;font-weight:800}",
    ".dlg-tn i{width:10px;height:10px;border-radius:50%;flex:none}",
    ".dlg-pl{display:inline-flex;align-items:center;gap:8px;font-weight:800;max-width:100%;min-width:0;vertical-align:middle}", ".dlg-pl .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}", ".dlg-pl .av,.dlg-pl .dlg-tl{flex:none}", ".dlg-tt td:first-child .dlg-rk+.dlg-pl{max-width:calc(100% - 28px)}",
    ".dlg-pl .av{width:26px;height:26px;font-size:11px}", ".dlg-tt .dlg-pl{gap:6px}", ".dlg-tt .dlg-pl .nm{font-size:13px;letter-spacing:-.01em;white-space:normal;overflow-wrap:normal;word-break:normal;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}", ".dlg-tbl td:first-child .dlg-tt .nm, .dlg-tt td:first-child span.nm{white-space:normal}", ".dlg-tt .dlg-pl .dlg-tl{width:18px;height:18px}", "@media (max-width:359px){.dlg-tt .dlg-pl .dlg-tl{display:none}}",
    ".dlg-chips{display:flex;flex-wrap:wrap;gap:6px}",
    ".dlg-tabs{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:4px;border-radius:999px;background:var(--surface)}",
    ".dlg-tabs button{padding:9px 2px;border-radius:999px;font-weight:800;font-size:12.5px;white-space:nowrap;min-width:0;color:var(--sub);background:none;border:0}",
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
    ".dlg-link small{display:block;color:var(--sub);font-weight:600;font-size:12px}",
    ".dlg-tt{table-layout:fixed;font-size:13px}",
    ".dlg-bbh{display:inline-flex;gap:1px;justify-content:flex-end}.dlg-bbh img{width:17px;height:17px;object-fit:contain}",
    ".dlg-tt th{white-space:normal;line-height:1.15;padding:4px 3px;vertical-align:bottom}",
    ".dlg-tt td{padding:9px 3px}",
    ".dlg-tt td:first-child{padding-left:9px;overflow:hidden;text-overflow:ellipsis}",
    ".dlg-tt th:first-child{padding-left:9px}",
    ".dlg-tt .dlg-rk{min-width:14px}",
    ".dlg-nocard{overflow-x:visible}",
    "@media (max-width:360px){.dlg-tt{font-size:12px}.dlg-tt th{font-size:9px}.dlg-tt td:first-child{padding-left:8px}}",
    ".dlg-tl{width:22px;height:22px;object-fit:contain;flex:none}",
    ".dlg-sx{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:999px;background:rgba(255,255,255,.05)}",
    ".dlg-sx button{padding:8px 4px;border-radius:999px;font-weight:800;font-size:13px;color:var(--sub);background:none;border:0}",
    ".dlg-sx button.on{color:#0a0a14;background:var(--lime)}",
    ".dlg-tbl tr.np td{color:var(--dim);font-weight:600}",
    ".dlg-tbl tr.nph td{color:var(--sub);font-size:10px;letter-spacing:.04em;text-transform:uppercase;font-weight:800;text-align:left;padding-top:14px}",
    ".dlg-prov{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--gold);border:1px solid var(--gold);border-radius:999px;padding:2px 8px;margin-left:6px;vertical-align:2px;font-style:normal}",
    ".dlg-next .t small{color:var(--sub)}",
    ".dlg-pday{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px 14px;border-radius:16px;background:var(--surface);border:0;color:var(--ink)}",
    ".dlg-pday .dt{display:flex;flex-direction:column;align-items:center;min-width:42px;font-size:11px;font-weight:800;color:var(--sub);line-height:1.1}",
    ".dlg-pday .dt b{font-size:20px;color:#fff;font-weight:900}",
    ".dlg-pday .t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}",
    ".dlg-pday .t b{font-size:15px;font-weight:800}",
    ".dlg-pday .t small{font-size:12px;color:var(--sub);font-weight:700}",
    ".dlg-pday .w{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:800;color:var(--lime)}",
    ".dlg-pday .w img{width:18px;height:18px;object-fit:contain}",
    ".dlg-cats{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:8px}",
    ".dlg-hero.dlg-brand{flex-direction:row;align-items:center;gap:12px}.dlg-brand img{width:46px;height:46px;object-fit:contain;flex:none}.dlg-brand>span{display:flex;flex-direction:column;gap:4px;min-width:0;color:inherit}.dlg-brand>span>b{color:#fff}",
    ".dlg-cats>div{background:var(--surface);border-radius:16px;padding:10px 8px;display:flex;flex-direction:column;align-items:center;gap:1px;text-align:center}",
    ".dlg-cats em{font-style:normal;font-size:12.5px;font-weight:800;color:#ff8aa6}",
    ".dlg-cats small{font-size:11px;font-weight:900;color:var(--c);border:1.5px solid var(--c);border-radius:999px;padding:0 9px;margin-bottom:3px}",
    ".dlg-cats b{font-size:17px;font-weight:900}",
    ".dlg-cats span{font-size:12px;font-weight:800;color:var(--lime)}",
    ".dlg-lim{padding:10px 0;border-bottom:1px solid var(--edge,#2a2a48);display:flex;flex-direction:column;gap:6px}",
    ".dlg-lim>b{font-size:14.5px}",
    ".dlg-lim .r{display:grid;grid-template-columns:40px 92px 1fr;align-items:center;gap:6px;font-size:12.5px}",
    ".dlg-lim .c{font-size:11px;font-weight:900;color:var(--c);border:1.5px solid var(--c);border-radius:999px;text-align:center;padding:1px 0}",
    ".dlg-lim .n{font-weight:900;font-size:15px}.dlg-lim .n small{font-size:11px;color:var(--sub);font-weight:700}",
    ".dlg-lim .v{color:var(--sub);font-weight:700;font-size:11.5px}"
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
var SEX = "m", TTAB = "teams", MOREPUB = false, MOREDESK = false, ATTOPEN = false;
var TABS = [["teams", "Teams"], ["singles", "Singles"], ["doubles", "Doubles"], ["trivia", "Trivia"], ["left", "Left"]];
function tablesBody() {
  var st = WL.standings(), h = "", tab = TTAB;
  h += '<div class="dlg-tabs">' + TABS.map(function (x) { return '<button type="button" class="' + (x[0] === tab ? "on" : "") + '" data-act="wltab" data-v="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>";
  if (tab === "teams") {
  h += '<div class="dlg-sec"><h3>Team table<small>' + played().length + " played</small></h3><div class=\"dlg-card dlg-nocard\"><table class=\"dlg-tbl dlg-tt\"><colgroup><col style=\"width:17%\"><col style=\"width:18%\"><col style=\"width:10%\"><col style=\"width:17%\"><col style=\"width:15%\"><col style=\"width:23%\"></colgroup><tr><th>Team</th><th>Match<br>pts</th><th>Turn-<br>up</th><th>Trivia</th><th>" + (window.WG && WG.art && WG.art("red") ? '<span class="dlg-bbh" title="Baubles"><img src="' + WG.art("red") + '" alt="Red bauble"><img src="' + WG.art("gold") + '" alt="Golden bauble"></span>' : "Bau-<br>bles") + "</th><th>Total</th></tr>" +
    st.teams.map(function (x, i) { var lg = F.tlogo ? F.tlogo(x.team) : ""; return '<tr class="' + (i === 0 && x.total > 0 ? "top" : "") + '"><td' + tstrip(x.team) + '>' + '<span class="dlg-tlmv">' + (lg ? '<img class="dlg-tl" style="width:26px;height:26px;display:block" src="' + lg + '" alt="' + esc(tname(x.team)) + '" title="' + esc(tname(x.team)) + '">' : "<b>" + esc(tname(x.team)) + "</b>") + mvh("teams", x.team) + "</span></td><td>" + x.fxShow + "</td><td>" + x.att + "</td><td>" + WL.fmtN(x.triv || 0) + "</td><td>" + WL.fmtN(x.baub || 0) + '</td><td class="tot">' + x.totalShow + "</td></tr>"; }).join("") + "</table></div></div>";
  var od = openDays();
  h += '<span class="dlg-note">Total = match points + turn-up points + trivia points + bauble points. Points are exact: 4.125 means 4⅛.' + (od.length ? " Includes " + od.map(function (d) { return "Day " + (WL.sundays().indexOf(d) + 1); }).join(" and ") + ": provisional until the Club Lead confirms the day." : "") + "</span>";
  var pl = played(), n = MOREPUB ? pl.length : 5;
  if (pl.length) h += '<div class="dlg-sec"><h3>Latest results<small>' + pl.length + ' played</small></h3><div class="dlg-card">' + pl.slice(0, n).map(function (f) { return resRow(f, false); }).join("") + (pl.length > 5 ? '<button type="button" class="dlg-more" data-act="wlmore" data-v="pub">' + (MOREPUB ? "Show fewer" : "Show all " + pl.length) + "</button>" : "") + "</div></div>";
  }
  function race(list, title, empty) {
    var rows = list.filter(function (x) { return x.mp > 0; }), rest = list.filter(function (x) { return !x.mp; }).sort(function (a, b) { return a.team < b.team ? -1 : a.team > b.team ? 1 : pname(a.id).localeCompare(pname(b.id)); });
    var row = function (x, i, np) { return '<tr class="' + (np ? "np" : i === 0 ? "top" : "") + '"><td' + tstrip(x.team) + '><span class="dlg-rk">' + (np ? "" : x.rk) + '</span><span class="dlg-pl">' + av(x.id) + '<span class="nm">' + esc(pname(x.id)) + "</span>" + tlg(x.team) + (np ? "" : mvh(list === st.ws ? "ws" : "ms", x.id)) + '</span></td><td>' + (np ? "–" : x.mp) + "</td><td>" + (np ? "–" : x.w) + '</td><td class="tot">' + (np ? "–" : x.show) + "</td></tr>"; };
    return '<div class="dlg-sec"><h3>' + title + "<small>Pl = singles played · W = won</small></h3><div class=\"dlg-card dlg-nocard\">" + (rows.length || rest.length ? '<table class="dlg-tbl dlg-tt"><colgroup><col style="width:63%"><col style="width:10%"><col style="width:9%"><col style="width:18%"></colgroup><tr><th>Player</th><th>Pl</th><th>W</th><th>Pts</th></tr>' + (rows.length ? "" : '<tr class="nph"><td colspan="4">' + empty + "</td></tr>") + rows.map(function (x, i) { return row(x, i, false); }).join("") + (rest.length ? '<tr class="nph"><td colspan="4">Not played yet · ' + rest.length + "</td></tr>" + rest.map(function (x, i) { return row(x, i, true); }).join("") : "") + "</table>" : '<span class="dlg-note">' + empty + "</span>") + "</div></div>";
  }
  if (tab === "teams") h += triviaWeeks();
  if (tab === "trivia") { h += window.WG && WG.board ? WG.board() : '<div class="empty">Trivia results are loading.</div>'; return h; }   /* 16 Dec: trivia and bauble hunt board */
  if (tab === "singles") {
  h += '<div class="dlg-sx"><button type="button" class="' + (SEX === "m" ? "on" : "") + '" data-act="wlsex" data-v="m">Men</button><button type="button" class="' + (SEX === "f" ? "on" : "") + '" data-act="wlsex" data-v="f">Women</button></div>';
  h += SEX === "f" ? race(st.ws, "Women's Singles race", "No women's singles played yet.") : race(st.ms, "Men's Singles race", "No men's singles played yet.");
  }
  function tt(list, title) { if (!list.some(function (x) { return x.e > 0; }) && !played().some(function (f) { return f.cat === (title.indexOf("Mixed") === 0 ? "xd" : "md"); })) return '<div class="dlg-sec"><h3>' + title + '<small>Team totals</small></h3><span class="dlg-note">No ' + title.toLowerCase() + ' played yet.</span></div>'; return '<div class="dlg-sec"><h3>' + title + "<small>Team totals</small></h3><div class=\"dlg-card\"><table class=\"dlg-tbl\"><tr><th>Team</th><th>Points</th></tr>" + list.map(function (x, i) { return '<tr class="' + (i === 0 && x.e > 0 ? "top" : "") + '"><td><span class="dlg-rk">' + x.rk + '</span><span class="dlg-tn">' + tlg(x.team) + esc(tname(x.team)) + mvh(list === st.xd ? "xd" : "md", x.team) + '</span></td><td class="tot">' + x.show + "</td></tr>"; }).join("") + "</table></div></div>"; }
  if (tab === "doubles") {
  h += tt(st.md, "Men's Doubles");
  h += tt(st.xd, "Mixed Doubles");
  }
  if (tab === "left") h += '<div class="dlg-sec"><h3>Matches left<small>Not yet played</small></h3><div class="dlg-card"><table class="dlg-tbl dlg-left"><tr><th>Teams</th><th>MS</th><th>WS</th><th>MD</th><th>XD</th><th>All</th></tr>' +
    st.left.map(function (x) { return "<tr><td>" + esc(tname(x.pair[0])) + " v " + esc(tname(x.pair[1])) + "</td>" + CATS.map(function (c) { return '<td class="' + (x[c] ? "" : "z") + '">' + x[c] + "</td>"; }).join("") + "<td><b>" + x.all + "</b></td></tr>"; }).join("") + "</table></div></div>";
  return h;
}
function resRow(f, edit, me) {
  var a = f.pair[0], b = f.pair[1], g = f.games && f.games[0] || [0, 0], mt = me ? sideTeam(f, me) : "", mw = mt && wonBy(f, mt), wl = !mt ? esc(kindWord(f.kind)) : mw ? '<b style="color:var(--lime)">' + (f.kind === "dominant" ? "Dominant win" : "Won") + "</b>" : '<b style="color:#ff8aa6">' + (f.kind === "competitive" ? "Competitive loss" : f.kind === "close" ? "Close loss" : "Lost") + "</b>";
  return '<div class="dlg-res"><div class="l1"><span>' + esc(CAT[f.cat].n) + " · " + esc(dLabel(f.date)) + "</span><span>" + wl + "</span></div>" +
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
  return '<div class="set ladm"><div class="h">December League<span>Club Lead</span></div><button type="button" class="r" data-act="wlgo" data-v="desk"><span><span style="color:var(--lime)">Results desk</span><small>' + esc(sub) + '</small></span><b>›</b></button><button type="button" class="r" data-act="wlgo" data-v="courts"><span><span style="color:var(--lime)">Today\'s matches</span><small>Match day: attendance, today\'s list and scores</small></span><b>›</b></button><button type="button" class="r" data-act="wlgo" data-v="tables"><span><span>League tables</span><small>What everyone sees</small></span><b>›</b></button></div>';
}

function deskView() {
  css(); WL.start();
  var h = hdr("Results desk", true) + '<div class="dlg">';
  if (!lead()) return h + '<div class="empty">Only the Club Lead can record results.</div></div>';
  if (!WL.ready()) return h + loading() + "</div>";
  if (!fxAll().length) {
    return h + '<div class="dlg-hero"><b>Set up December</b><span>Creates the 162 match slots for the month (27 for each pair of teams: 12 men\'s singles, 3 women\'s singles, 8 men\'s doubles, 4 mixed doubles) and the four Sundays. You only do this once.</span></div><button type="button" class="btn" data-act="wlmake">Create December fixtures</button></div>';
  }
  h += '<button type="button" class="dlg-link" data-act="wlgo" data-v="tracker"><span>Today\'s matches<small>Match day: attendance, today\'s list, scores, swaps, walkovers</small></span><b>›</b></button>';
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
function attDraft(date) { if (!ATTD[date]) { var a = WL.state.ATT[date], o = {}; if (a && a.otw) Object.keys(a.otw).forEach(function (p) { if (a.otw[p]) o[p] = "otw"; }); if (a && a.present) Object.keys(a.present).forEach(function (p) { if (a.present[p]) o[p] = true; }); ATTD[date] = o; } return ATTD[date]; }
function attSaved(date) { var a = WL.state.ATT[date], o = {}; if (!a) return o; if (a.otw) Object.keys(a.otw).forEach(function (p) { if (a.otw[p]) o[p] = "otw"; }); if (a.present) Object.keys(a.present).forEach(function (p) { if (a.present[p]) o[p] = true; }); return o; }
function attBox() {
  var date = ATTDATE || (ATTDATE = defSunday()), d = attDraft(date), sq = WL.squads(), saved = WL.state.ATT[date], LD = lead(), CT = LD ? "" : capT();
  var mine = function (id) { return LD || (CT && sq[CT].indexOf(id) >= 0); };
  var dirty = JSON.stringify(sortObj(d, mine)) !== JSON.stringify(sortObj(attSaved(date), mine));
  var h = '<div class="dlg-sec"><h3>Sunday attendance<small>' + (saved ? (dirty ? "Changed, not saved" : "Saved") : "Not saved yet") + '</small></h3><div class="dlg-card"><div class="dlg-chips">' +
    WL.sundays().filter(function (s) { return LD || !dayFinal(s) || s === date; }).map(function (s) { return '<button type="button" class="dlg-chip' + (s === date ? " on" : "") + '" data-act="wlattd" data-v="' + s + '">' + esc(dLabel(s)) + "</button>"; }).join("") + "</div>" +
    '<span class="dlg-note">Tap once: here. Tap again: on the way (their matches wait lower in the list, no turn-up points yet). Tap again: not here. Each team gets 3 points a man (up to 3) and 3 for a woman (up to 1): 12 at most.' + (CT ? " You can mark your own team." : "") + "</span>";
  TEAMS.forEach(function (t) {
    if (!LD && t !== CT) return;
    var m = 0, w = 0; sq[t].forEach(function (id) { if (d[id] === true) { if (WL.gender(id) === "m") m++; else if (WL.gender(id) === "f") w++; } });
    h += '<div class="dlg-side"><div class="dlg-attp">' + tdot(t) + "<span>" + m + (m === 1 ? " man" : " men") + ", " + w + (w === 1 ? " woman" : " women") + " · <b>" + WL.attendanceFor({ men: m, women: w }) + " pts</b></span></div><div class=\"dlg-chips\">" +
      sq[t].map(function (id) { return '<button type="button" class="dlg-chip' + (d[id] === true ? " on" : d[id] === "otw" ? " otw" : "") + '" data-act="wlatt" data-v="' + esc(id) + '">' + esc(pname(id)) + (d[id] === "otw" ? " <small>on the way</small>" : "") + "</button>"; }).join("") + "</div></div>";
  });
  if (saved && ATTOPEN && !dirty) h += '<button type="button" class="dlg-more" data-act="wlattclose">Done</button>';
  return h + '<button type="button" class="btn" data-act="wlattsave"' + (dirty || !saved ? "" : " disabled") + ">Save attendance for " + esc(dLabel(date)) + "</button></div></div>";
}
function sortObj(o, ok) { var r = {}; Object.keys(o).sort().forEach(function (k) { if (o[k] && (!ok || ok(k))) r[k] = o[k]; }); return r; }
function saveAtt() {
  var LD = lead(), CT = LD ? "" : capT();
  if (!LD && !CT) return;
  var date = ATTDATE, dr = attDraft(date), pr = {}, ow = {};
  if (BUSY) return; BUSY = true;
  var w;
  if (LD) {
    Object.keys(dr).sort().forEach(function (p) { if (dr[p] === true) pr[p] = true; else if (dr[p] === "otw") ow[p] = true; });
    var cf = WL.state.ATT[date] && WL.state.ATT[date].confirmed, doc0 = { date: date, present: pr, otw: ow, at: sv(), by: me() }; if (cf) doc0.confirmed = cf;
    w = fs().doc("dlAtt/" + date).set(doc0);
  } else {
    /* a captain writes only their own team's players, and leaves everyone else as it is */
    (WL.squads()[CT] || []).forEach(function (p) { pr[p] = dr[p] === true; ow[p] = dr[p] === "otw"; });
    w = fs().doc("dlAtt/" + date).set({ date: date, present: pr, otw: ow, at: sv(), by: me() }, { merge: true });
  }
  w.then(function () { BUSY = false; ATTOPEN = false; toast("Attendance saved for " + dLabel(date)); redraw(); }, function (e) { BUSY = false; oops(e); });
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
  var f = WL.state.FX[id]; if (!f || f.status !== "PLAYED" || !helper()) return;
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
  var f = WL.state.FX[id]; if (!f || f.status !== "PLAYED" || !helper()) return;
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
function dayCard(date, info) {
  css(); WL.start();
  if (!WL.ready()) return "";
  var su0 = WL.sundays(), k0 = su0.indexOf(date) + 1, p0 = date.split("-"), t0 = today();
  if (!tkList(date).length && date >= t0) {
    var inf = info || (F.dayInfo ? F.dayInfo(date) : null) || {};
    return '<div class="dlg-sec"><h3>' + (date === t0 ? "Today" : "Next day") + '<small>' + (k0 === su0.length ? "Deciding day" : "Day " + k0 + " of " + su0.length) + '</small></h3><div class="dlg-pday dlg-next" style="cursor:default"><span class="dt">Sun<b>' + (+p0[2]) + "</b>" + MON[+p0[1] - 1] + '</span><span class="t"><b>Day ' + k0 + " · Sunday " + (+p0[2]) + " " + MON[+p0[1] - 1] + "</b><small>" + esc((inf.time ? inf.time + (inf.end ? " – " + inf.end : "") : "3:00 pm – 6:00 pm") + " · " + (inf.venue || "Shuttle Arena")) + "</small><small>" + (date === t0 ? "Today's matches start at 3 PM." : "Today's matches open here on the day.") + "</small></span></div>" +
      (lead() || capT() ? '<button type="button" class="btn big" data-act="tkgo" data-v="' + date + '">' + (date === t0 ? "Open today's matches" : "Open Day " + k0 + "'s matches") + "</button>" : "") + cwBlock(date) + "</div>";
  }
  if (tkList(date).length) return (capT() && !lead() && !dayFinal(date) ? '<button type="button" class="dlg-link" data-act="tkgo" data-v="' + date + '" style="margin-bottom:12px"><span>Attendance, top up and more<small>Mark late arrivals, add matches for them, move the unplayed at the end</small></span><b>›</b></button>' : "") + tkBody(date, false) + (lead() ? '<button type="button" class="dlg-link" data-act="wlgo" data-v="tracker" style="margin-top:12px"><span>Full screen<small>For a tablet held sideways</small></span><b>›</b></button>' : "");
  var pl = fxAll().filter(function (f) { return f.status === "PLAYED" && f.date === date; });
  return '<div class="dlg-sec"><h3>Day ' + k0 + provTag(date) + '<small>' + esc(dLabel(date)) + " · " + pl.length + " played</small></h3>" + (pl.length ? '<div class="dlg-card">' + pl.map(function (f) { return resRow(f, false); }).join("") + "</div>" : "") + "</div>";
}

/* trivia and app games by weekend, from frozen weekends only. No projections. */
var TWK = ["2026-12-04", "2026-12-11", "2026-12-18", "2026-12-25"];
function triviaWeeks() {
  var SC = WL.state.SC || {}, done = TWK.filter(function (w) { var d = SC[w]; return d && d.final && d.teams; }), nw = WL.now(), left = TWK.filter(function (w) { var p = w.split("-"); return nw < Date.UTC(+p[0], +p[1] - 1, +p[2] + 2, 15, 0) - 330 * 60000; }).length;
  var v = function (w, t) { var x = SC[w].teams[t]; return typeof x === "number" ? x : x && typeof x.tot === "number" ? x.tot : 0; };
  var rows = TEAMS.slice().sort(function (a, b) { var sa = 0, sb = 0; done.forEach(function (w) { sa += v(w, a); sb += v(w, b); }); return sb - sa; });
  var h = '<div class="dlg-sec"><h3>Trivia and baubles by weekend<small>Up to 32 a weekend</small></h3><div class="dlg-card dlg-nocard"><table class="dlg-tbl dlg-tt"><colgroup><col style="width:32%">' + TWK.map(function () { return '<col style="width:13%">'; }).join("") + '<col style="width:16%"></colgroup><tr><th>Team</th>' + TWK.map(function (w, i) { return "<th>W" + (i + 1) + "</th>"; }).join("") + "<th>Total</th></tr>" +
    rows.map(function (t) { var tot = 0; return "<tr><td" + tstrip(t) + "><b>" + esc(tname(t)) + "</b></td>" + TWK.map(function (w) { if (done.indexOf(w) < 0) return '<td class="z">–</td>'; var x = v(w, t); tot += x; return "<td>" + WL.fmtN(x) + "</td>"; }).join("") + '<td class="tot">' + WL.fmtN(Math.min(128, tot)) + "</td></tr>"; }).join("") + "</table></div>";
  h += '<span class="dlg-note">Each weekend: up to 25 trivia points and up to 7 bauble points (6 red, 1 golden). Still to play: up to 32 points a weekend, ' + left + (left === 1 ? " weekend" : " weekends") + " left. Each weekend's quiz points show here once it closes on Sunday at 3 PM; its match picks count once that Sunday's results are confirmed.</span></div>";
  return h;
}
function dayTopCount(t) { var n = 0; WL.sundays().forEach(function (d) { if (!fxAll().some(function (f) { return f.status === "PLAYED" && f.date === d; })) return; var top = dayTeams(d); if (top[0] && top[0].team === t && top[0].tot > (top[1] ? top[1].tot : -1)) n++; }); return n; }

/* ---------- December days already played (Play tab) and the day report ---------- */
function dayTeams(date) {
  var pl = fxAll().filter(function (f) { return f.status === "PLAYED" && f.date === date; }), o = {};
  TEAMS.forEach(function (t) { o[t] = { team: t, fx: 0, n: 0, w: 0, l: 0, att: WL.attendancePts(date, t) }; });
  pl.forEach(function (f) { f.pair.forEach(function (t, i) { if (!o[t]) return; o[t].fx += +(f.res && f.res[t]) || 0; o[t].n++; var g = f.games && f.games[0]; if (g && (i === 0 ? g[0] > g[1] : g[1] > g[0])) o[t].w++; else o[t].l++; }); });
  return TEAMS.map(function (t) { var x = o[t]; x.tot = x.fx / 8 + x.att; return x; }).sort(function (a, b) { return b.tot - a.tot || b.fx - a.fx; });
}
/* Player of the Day: most wins that day, then the biggest points margin (points won minus points lost, all matches). Still level: joint. */
function potd(date) {
  var o = {};
  fxAll().forEach(function (f) {
    if (f.status !== "PLAYED" || f.date !== date) return; var g = f.games && f.games[0]; if (!g) return;
    f.pair.forEach(function (t, i) { var my = i === 0 ? g[0] : g[1], op = i === 0 ? g[1] : g[0]; (f.side[t] || []).forEach(function (p) { var z = o[p] = o[p] || { id: p, team: t, n: 0, w: 0, mg: 0 }; z.n++; if (my > op) z.w++; z.mg += my - op; }); });
  });
  var L = Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return b.w - a.w || b.mg - a.mg; });
  if (!L.length || !L[0].w) return [];
  return L.filter(function (z) { return z.w === L[0].w && z.mg === L[0].mg; });
}
function pnT(id, t) { t = t || teamOfP(id); return pname(id) + (t ? " from " + tname(t) : ""); }
function potdLine(date) { var P = potd(date); return P.length ? (P.length > 1 ? "Joint Players of the Day: " : "Player of the Day: ") + P.map(function (z) { return pnT(z.id, z.team); }).join(" & ") : ""; }
function dayFinal(d) { return WL.dayFinal ? WL.dayFinal(d) : true; }
function provTag(d) { return dayFinal(d) ? "" : '<em class="dlg-prov">Provisional</em>'; }
function openDays() { return WL.sundays().filter(function (d) { return !dayFinal(d) && fxAll().some(function (f) { return f.status === "PLAYED" && f.date === d; }); }); }
function pastDays() {
  css(); WL.start();
  if (!WL.ready()) return "";
  var t = today(), su = WL.sundays().filter(function (d) { return d < t || fxAll().some(function (f) { return f.status === "PLAYED" && f.date === d; }); });
  su = su.filter(function (d) { return fxAll().some(function (f) { return f.status === "PLAYED" && f.date === d; }); }).reverse();
  if (!su.length) return "";
  return '<div class="dlg"><div class="dlg-sec"><h3>Previous days<small>This season</small></h3>' + su.map(function (d) {
    var all = WL.sundays(), n = fxAll().filter(function (f) { return f.status === "PLAYED" && f.date === d; }).length, top = dayTeams(d)[0], p = d.split("-");
    return '<button type="button" class="dlg-pday" data-act="dayview" data-v="' + d + '"><span class="dt">Sun<b>' + (+p[2]) + "</b>" + MON[+p[1] - 1] + '</span><span class="t"><b>Day ' + (all.indexOf(d) + 1) + provTag(d) + "</b><small>" + n + (n === 1 ? " match" : " matches") + " played</small>" + (potdLine(d) ? '<small style="color:var(--gold)">' + esc(potdLine(d)) + "</small>" : "") + (top && top.tot > 0 ? '<span class="w">' + (F.tlogo ? '<img src="' + F.tlogo(top.team) + '" alt="">' : "") + esc(tname(top.team)) + " top team · " + WL.fmtN(top.tot) + " pts</span>" : "") + '</span><b>›</b></button>';
  }).join("") + "</div></div>";
}
function dayReport(date) {
  css(); WL.start();
  var h = '<div class="dlg">';
  if (!WL.ready()) return h + loading() + "</div>";
  var all = WL.sundays(), pl = fxAll().filter(function (f) { return f.status === "PLAYED" && f.date === date; }).sort(function (a, b) { return (a.recAt || 0) - (b.recAt || 0) || (a.id < b.id ? -1 : 1); }), p = date.split("-");
  h += '<div class="dlg-hero"><b>Day ' + (all.indexOf(date) + 1) + " · Sunday " + (+p[2]) + " " + MON[+p[1] - 1] + "</b><span>December League · " + pl.length + (pl.length === 1 ? " match" : " matches") + " played</span>" + (dayFinal(date) ? "" : '<span style="color:var(--gold)">Provisional until the Club Lead confirms the day.</span>') + "</div>";
  var pd = potd(date);
  if (pd.length) h += '<div class="dlg-sec"><h3>' + (pd.length > 1 ? "Joint Players of the Day" : "Player of the Day") + '<small>Most wins, then points margin</small></h3>' + pd.map(function (z) { return '<div class="dlg-pday" style="cursor:default"><span class="dlg-pl">' + av(z.id) + "</span><span class=\"t\"><b>" + esc(pname(z.id)) + "</b><small>" + esc(tname(z.team)) + " · won " + z.w + " of " + z.n + " · margin " + (z.mg > 0 ? "+" : "") + z.mg + " points</small></span></div>"; }).join("") + "</div>";
  var dt = dayTeams(date);
  h += '<div class="dlg-sec"><h3>Points on the day<small>Match + turn-up</small></h3><div class="dlg-card dlg-nocard"><table class="dlg-tbl dlg-tt"><colgroup><col style="width:40%"><col style="width:15%"><col style="width:15%"><col style="width:13%"><col style="width:17%"></colgroup><tr><th>Team</th><th>W–L</th><th>Match<br>pts</th><th>Turn-<br>up</th><th>Total</th></tr>' +
    dt.map(function (x, i) { return '<tr class="' + (i === 0 && x.tot > 0 ? "top" : "") + '"><td' + tstrip(x.team) + "><b>" + esc(tname(x.team)) + "</b></td><td>" + x.w + "–" + x.l + "</td><td>" + WL.fmt(x.fx) + "</td><td>" + x.att + '</td><td class="tot">' + WL.fmtN(x.tot) + "</td></tr>"; }).join("") + "</table></div></div>";
  h += '<div class="dlg-sec"><h3>All matches<small>' + pl.length + "</small></h3>" + (pl.length ? '<div class="dlg-card">' + pl.map(function (f) { return resRow(f, false); }).join("") + "</div>" : '<span class="dlg-note">No matches recorded for this day.</span>') + "</div>";
  return h + "</div>";
}

/* ---------- December profile and team page sections ---------- */
var CATCOL = { ms: "#ff4d7d", ws: "#22d3ee", md: "#a970ff", xd: "#f4c542" };
function teamOfP(pid) { var sq = WL.squads(), f = ""; TEAMS.forEach(function (t) { if (sq[t].indexOf(pid) >= 0) f = t; }); return f; }
function sideTeam(f, pid) { var k = ""; Object.keys(f.side || {}).forEach(function (t) { if ((f.side[t] || []).indexOf(pid) >= 0) k = t; }); return k; }
function wonBy(f, t) { var g = f.games && f.games[0], i = f.pair.indexOf(t); return !!g && (i === 0 ? g[0] > g[1] : g[1] > g[0]); }
function byNewest(a, b) { return (b.date || "") < (a.date || "") ? -1 : (b.date || "") > (a.date || "") ? 1 : (b.recAt || 0) - (a.recAt || 0); }
function playerBody(pid) {
  css(); WL.start();
  var h = '<div class="dlg" style="margin-top:12px">';
  if (!WL.ready()) return h + loading() + "</div>";
  var t = teamOfP(pid), g = WL.gender(pid), cats = g === "f" ? ["ws", "xd"] : ["ms", "md", "xd"], k = {};
  cats.forEach(function (c) { k[c] = { n: 0, w: 0, e: 0 }; });
  var mine = fxAll().filter(function (f) { return f.status === "PLAYED" && sideTeam(f, pid); }).sort(byNewest);
  mine.forEach(function (f) { var tm = sideTeam(f, pid), z = k[f.cat] = k[f.cat] || { n: 0, w: 0, e: 0 }; z.n++; if (wonBy(f, tm)) z.w++; z.e += (+(f.res && f.res[tm]) || 0) / Math.max(1, (f.side[tm] || []).length); });
  var tot = 0, won = 0; Object.keys(k).forEach(function (c) { tot += k[c].e; won += k[c].w; });
  h += '<div class="dlg-hero dlg-brand">' + (t && F.tlogo && F.tlogo(t) ? '<img src="' + F.tlogo(t) + '" alt="">' : "") + '<span><b>December League</b><span>' + (t ? esc(tname(t)) + " · " : "Not in a December squad · ") + mine.length + (mine.length === 1 ? " match" : " matches") + " · won " + won + " · " + WL.fmt(tot) + " pts</span></span></div>";
  h += '<div class="dlg-cats" style="--n:' + cats.length + '">' + cats.map(function (c) { var z = k[c]; return '<div style="--c:' + CATCOL[c] + '"><small>' + c.toUpperCase() + "</small><b>Won " + z.w + "</b><em>Lost " + (z.n - z.w) + "</em><span>+" + WL.fmt(z.e) + " pts</span></div>"; }).join("") + "</div>" + (k.md && k.md.n || k.xd && k.xd.n ? '<span class="dlg-note">Doubles points are shared between the two partners.</span>' : "");
  var st = WL.standings(), race = g === "f" ? st.ws : st.ms, me = race.filter(function (x) { return x.id === pid; })[0];
  if (me && me.mp) h += '<span class="dlg-note">' + (g === "f" ? "Women's" : "Men's") + " Singles race: " + me.rk + (me.rk === 1 ? "st" : me.rk === 2 ? "nd" : me.rk === 3 ? "rd" : "th") + " · " + me.show + " pts from " + me.mp + " played</span>";
  var showAll = !!PMALL[pid], vis = showAll ? mine : mine.slice(0, 3);
  h += '<div class="dlg-sec"><h3>December matches<small>' + (mine.length > 3 && !showAll ? "Latest 3 of " + mine.length : mine.length) + "</small></h3>" + (mine.length ? '<div class="dlg-card">' + vis.map(function (f) { return resRow(f, false, pid); }).join("") + "</div>" + (mine.length > 3 ? '<button type="button" class="dlg-more" data-act="wlallm" data-v="' + pid + '">' + (showAll ? "Show only the latest 3" : "Show all " + mine.length + " matches") + "</button>" : "") : '<span class="dlg-note">No December matches yet.</span>') + "</div>";
  return h + "</div>";
}
var PMALL = {};
ACT.wlallm = function (v) { PMALL[v] = !PMALL[v]; render(); };
/* one line for the profile's season list: team, singles race position, own points (doubles shared), won and lost */
function playerSum(pid) {
  if (!WL.ready()) return null;
  var t = teamOfP(pid); if (!t) return null;
  var w = 0, l = 0, e = 0;
  fxAll().forEach(function (f) { if (f.status !== "PLAYED") return; var tm = sideTeam(f, pid); if (!tm) return; if (wonBy(f, tm)) w++; else l++; e += (+(f.res && f.res[tm]) || 0) / Math.max(1, (f.side[tm] || []).length); });
  var st = WL.standings(), race = WL.gender(pid) === "f" ? st.ws : st.ms, me = race.filter(function (x) { return x.id === pid; })[0];
  return { team: t, w: w, l: l, pts: WL.fmt(e), rk: me && me.mp ? me.rk : 0 };
}
function teamBody(t) {
  css(); WL.start();
  var h = '<div class="dlg" style="margin:6px 0 14px">';
  if (!WL.ready()) return h + loading() + "</div>";
  var st = WL.standings(), x = st.byTeam[t]; if (!x) return "";
  h += '<div class="dlg-hero dlg-brand" style="margin-bottom:12px">' + (F.tlogo && F.tlogo(t) ? '<img src="' + F.tlogo(t) + '" alt="">' : "") + "<span><b>December League · " + esc(tname(t)) + "</b><span>" + WL.fmtN(x.total) + " points · " + (st.teams.filter(function (y) { return y.team === t; })[0] || {}).rk + (function (r) { return r === 1 ? "st" : r === 2 ? "nd" : r === 3 ? "rd" : "th"; })((st.teams.filter(function (y) { return y.team === t; })[0] || {}).rk) + " of " + st.teams.length + "</span></span></div>";
  h += '<div class="dlg-sec"><h3>Points by match type<small>' + WL.fmtN(x.total) + " total</small></h3>";
  var tw = {}; CATS.forEach(function (c) { tw[c] = { w: 0, l: 0 }; }); played().forEach(function (f) { if (f.pair.indexOf(t) < 0) return; if (wonBy(f, t)) tw[f.cat].w++; else tw[f.cat].l++; });
  h += '<div class="dlg-cats" style="--n:4">' + CATS.map(function (c) { return '<div style="--c:' + CATCOL[c] + '"><small>' + c.toUpperCase() + "</small><b>Won " + tw[c].w + "</b><em>Lost " + tw[c].l + "</em><span>+" + WL.fmt(x.k[c]) + " pts</span></div>"; }).join("") + "</div>";
  h += '<span class="dlg-note">Plus ' + x.att + " turn-up points, " + WL.fmtN(x.triv || 0) + " trivia points and " + WL.fmtN(x.baub || 0) + " bauble points.</span></div>";
  var sq = WL.squads()[t] || [], pl = {};
  sq.forEach(function (id) { pl[id] = { id: id, n: 0, w: 0, e: 0 }; });
  fxAll().forEach(function (f) { if (f.status !== "PLAYED" || f.pair.indexOf(t) < 0) return; (f.side[t] || []).forEach(function (id) { var z = pl[id] = pl[id] || { id: id, n: 0, w: 0, e: 0 }; z.n++; if (wonBy(f, t)) z.w++; z.e += (+(f.res && f.res[t]) || 0) / Math.max(1, (f.side[t] || []).length); }); });
  var rows = Object.keys(pl).map(function (id) { return pl[id]; }).sort(function (a, b) { return b.e - a.e || b.w - a.w || pname(a.id).localeCompare(pname(b.id)); });
  h += '<div class="dlg-sec"><h3>Players<small>December</small></h3><div class="dlg-card dlg-nocard"><table class="dlg-tbl dlg-tt"><colgroup><col style="width:52%"><col style="width:15%"><col style="width:13%"><col style="width:20%"></colgroup><tr><th>Player</th><th>Played</th><th>W–L</th><th>Points</th></tr>' +
    rows.map(function (z) { return '<tr class="' + (z.n ? "" : "np") + '"><td><span class="dlg-pl">' + av(z.id) + '<span class="nm">' + esc(pname(z.id)) + "</span></span></td><td>" + (z.n || "–") + "</td><td>" + (z.n ? z.w + "–" + (z.n - z.w) : "–") + '</td><td class="tot">' + (z.n ? WL.fmt(z.e) : "–") + "</td></tr>"; }).join("") + "</table></div><span class=\"dlg-note\">Doubles points are shared between the two partners, so players add up to the team's match points. Turn-up, trivia and bauble points count for the team only.</span></div>";
  h += '<button type="button" class="dlg-link" data-act="wllimits" data-v="' + t + '"><span>Limits left<small>How many matches each player can still play, by type and by team</small></span><b>›</b></button>';
  var lf = st.left.filter(function (y) { return y.pair.indexOf(t) >= 0; });
  h += '<div class="dlg-sec"><h3>Matches left<small>' + lf.reduce(function (a, y) { return a + y.all; }, 0) + "</small></h3><div class=\"dlg-card dlg-nocard\"><table class=\"dlg-tbl dlg-tt\"><colgroup><col style=\"width:36%\"><col style=\"width:12%\"><col style=\"width:12%\"><col style=\"width:12%\"><col style=\"width:12%\"><col style=\"width:16%\"></colgroup><tr><th>Against</th><th>MS</th><th>WS</th><th>MD</th><th>XD</th><th>All</th></tr>" +
    lf.map(function (y) { var o = y.pair[0] === t ? y.pair[1] : y.pair[0]; return "<tr><td" + tstrip(o) + "><b>" + esc(tname(o)) + "</b></td>" + CATS.map(function (c) { return '<td class="' + (y[c] ? "" : "z") + '">' + y[c] + "</td>"; }).join("") + "<td><b>" + y.all + "</b></td></tr>"; }).join("") + "</table></div></div>";
  var rs = played().filter(function (f) { return f.pair.indexOf(t) >= 0; }).sort(byNewest);
  if (rs.length) h += '<div class="dlg-sec"><h3>Latest results<small>' + rs.length + ' played</small></h3><div class="dlg-card">' + rs.slice(0, 5).map(function (f) { return resRow(f, false); }).join("") + "</div></div>";
  return h + "</div>";
}

/* ---------- limits left (what each player can still play this month) ---------- */
function limitsHtml(t) {
  css(); WL.start(); if (!WL.ready()) return loading();
  var u = WL.usage(), sq = (WL.squads()[t] || []).slice().sort(function (a, b) { return (WL.gender(a) === "f") - (WL.gender(b) === "f") || pname(a).localeCompare(pname(b)); }), opps = TEAMS.filter(function (x) { return x !== t; });
  return '<p class="hint">Counts played matches and matches already on a Sunday\'s list. The app checks these limits on every score and every list.</p>' + sq.map(function (p) {
    var g = WL.gender(p), cats = g === "f" ? ["ws", "xd"] : ["ms", "md", "xd"];
    return '<div class="dlg-lim"><b>' + esc(pname(p)) + "</b>" + cats.map(function (c) {
      var cp = WL.capOf(c, p); if (!cp) return ""; var x = u[p] && u[p][c] || { n: 0, vs: {} }, lf = Math.max(0, cp.all - x.n);
      var by = cp.vs ? opps.map(function (o) { return esc(tname(o)) + " " + Math.max(0, Math.min(lf, cp.vs - (x.vs[o] || 0))); }).join(" · ") : "any team";
      return '<div class="r"><span class="c" style="--c:' + CATCOL[c] + '">' + c.toUpperCase() + '</span><span class="n">' + lf + '<small> of ' + cp.all + ' left</small></span><span class="v">' + by + "</span></div>";
    }).join("") + "</div>";
  }).join("");
}
function limitsSheet(t) { openSheet("Limits left · " + tname(t), limitsHtml(t), null, { save: "Close" }); }

/* ---------- actions ---------- */
ACT.wlgo = function (v) { if (A.S.view === "league") { A.S.vid = v; render(); window.scrollTo(0, 0); } else go("league", v); };
ACT.wlmake = function () { makeFixtures(); };
ACT.wlattd = function (v) { ATTDATE = v; render(); };
ACT.wlatt = function (v) { var d = attDraft(ATTDATE || defSunday()), CT = lead() ? "" : capT(); if (!lead() && !(CT && (WL.squads()[CT] || []).indexOf(v) >= 0)) return; if (d[v] === true) d[v] = "otw"; else if (d[v] === "otw") delete d[v]; else d[v] = true; render(); };
ACT.wlattsave = function () { saveAtt(); };
ACT.wlattopen = function () { ATTOPEN = true; render(); };
ACT.wlattclose = function () { ATTOPEN = false; render(); };
ACT.wltab = function (v) { var p = String(v || "").split("|"); TTAB = p[0]; if (p[1]) SEX = p[1]; MOREPUB = false; render(); };
ACT.wlsex = function (v) { SEX = v === "f" ? "f" : "m"; render(); };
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
  return fxUp(f, { status: "SCHEDULED", side: side, date: d, court: court, slot: slot }, what).then(function () { return court ? "Added to court " + court : "Saved"; });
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
  var f = WL.state.FX[id]; if (!f || f.status !== "SCHEDULED" || !lead()) return;   /* walkovers: Club Lead only */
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
/* 16 Dec: every move to a later Sunday records why, and who was due to play */
function whyOpts(f) { var a = f.pair[0], b = f.pair[1]; return [{ v: "time", l: "Ran out of time" }, { v: "absent|" + a, l: tname(a) + ": player didn't come / wouldn't play" }, { v: "absent|" + b, l: tname(b) + ": player didn't come / wouldn't play" }, { v: "absent|both", l: "Both teams: players didn't come" }, { v: "injury|" + a, l: tname(a) + ": injury" }, { v: "injury|" + b, l: tname(b) + ": injury" }]; }
function moveRec(f, d, v) { var p = String(v || "time").split("|"), o = { d: d, why: p[0] }; if (p[1]) o.team = p[1]; var sd = {}; (f.pair || []).forEach(function (t) { sd[t] = (f.side && f.side[t] || []).slice(); }); o.side = sd; return o; }
function whyWord(m) { return m.why === "absent" ? (m.team === "both" ? "both teams' players didn't come" : tname(m.team) + " player didn't come") : m.why === "injury" ? tname(m.team) + " injury" : "ran out of time"; }
function dropSheet(id) {
  var f = WL.state.FX[id]; if (!f || f.status !== "SCHEDULED" || !helper()) return;
  openSheet("Move to a later Sunday?", '<p class="hint">' + esc(CAT[f.cat].n) + ": " + esc(names(f.side[f.pair[0]])) + " v " + esc(names(f.side[f.pair[1]])) + ". It comes off today's list and goes back to the month's matches still to play. No points change.</p>" + selBox("why", "Why isn't it being played?", whyOpts(f), "time") + '<p class="hint">Ran out of time or injury: played first on a later Sunday. A player who didn\'t come: played last, and if it\'s never played the other team gets a walkover.</p>', function (form) {
    var v = form.elements.why ? form.elements.why.value : "time", mr = moveRec(f, f.date, v);
    return fxUp(f, { status: "PENDING", side: {}, date: null, court: null, slot: null, movedOn: (f.movedOn || []).concat(f.date ? [f.date] : []), moves: (f.moves || []).concat([mr]) }, "Not played on " + dLabel(f.date) + " (" + whyWord(mr) + "; " + names(mr.side[f.pair[0]]) + " v " + names(mr.side[f.pair[1]]) + "): back on the month's list").then(function () { return "Moved to a later Sunday"; });
  }, { save: "Move it", wait: true });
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

/* ---------- Match tracker (match day): one numbered list, no courts. The Club Lead scores; everyone can watch ---------- */
var TK = { date: "", filter: "all", cat: "", team: "", pl: "", busy: false, att: false };
/* 14 Dec: pick a player to see only their matches */
document.addEventListener("change", function (e) { var el = e.target; if (el && el.getAttribute && el.getAttribute("data-tkpl") != null) { TK.pl = el.value || ""; render(); } });
var TKCOL = { ms: "#b6f23a", ws: "#ff6fa5", md: "#22d3ee", xd: "#f4c542" };
function tkCss() {
  if ($("tkcss")) return;
  var c = [
    ".tk-wrap{display:flex;flex-direction:column;gap:12px;min-width:0}",
    ".tk-hero{border-radius:22px;padding:16px 16px 14px;background:var(--surface);border:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:4px}",
    ".tk-hero .tk-live{color:#ff4d7d;font-size:11px;font-weight:900}",
    ".tk-live{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;padding:3px 10px 3px 8px;border-radius:999px;background:rgba(255,23,79,.18);color:#ff4d7d;font-size:11px;font-weight:900;letter-spacing:.12em}",
    ".tk-live i{width:8px;height:8px;border-radius:50%;background:#ff174f;box-shadow:0 0 0 0 rgba(255,23,79,.7);animation:tkpulse 1.6s infinite}",
    "@keyframes tkpulse{0%{box-shadow:0 0 0 0 rgba(255,23,79,.7)}70%{box-shadow:0 0 0 8px rgba(255,23,79,0)}100%{box-shadow:0 0 0 0 rgba(255,23,79,0)}}",
    "@media (prefers-reduced-motion:reduce){.tk-live i{animation:none}}",
    ".tk-hero small{font-size:11px;font-weight:900;letter-spacing:.12em;color:var(--lime);text-transform:uppercase}",
    ".tk-hero b{font-size:28px;font-weight:900;font-style:italic;letter-spacing:-.02em;line-height:1.05}",
    ".tk-hero span{font-size:13px;color:var(--sub);font-weight:600}",
    ".tk-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}",
    ".tk-tile{background:var(--surface);border-radius:14px;padding:9px 6px 8px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;min-width:0}",
    ".tk-tile .h{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0}.tk-tile img{width:24px;height:24px;object-fit:contain;flex:none}.tk-tile .h small{display:none}",
    "@media (min-width:600px){.tk-tile .h small{display:block}}",
    ".tk-tile b{font-size:clamp(15px,5vw,22px);font-weight:900;line-height:1.1;white-space:nowrap;letter-spacing:-.02em}",
    ".tk-tile small{font-size:10.5px;font-weight:800;color:var(--sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".tk-bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap}",
    ".tk-bar button{padding:8px 14px;border-radius:999px;border:0;background:rgba(255,255,255,.06);color:var(--sub);font-weight:800;font-size:13.5px}",
    ".tk-bar button.on{color:#fff;background:linear-gradient(135deg,#ff174f,#c02cff)}",
    ".tk-bar .r{margin-left:auto;font-size:12px;color:var(--sub);font-weight:700}",
    ".tk-list{display:grid;grid-template-columns:1fr;gap:8px}",
    ".tk-m{display:flex;flex-direction:column;gap:8px;width:100%;text-align:left;background:var(--surface);border:1px solid rgba(255,255,255,.06);border-radius:16px;padding:10px 12px;color:var(--ink);font:inherit}",
    ".tk-m.done{opacity:.86}",
    ".tk-m.ro{cursor:default}",
    ".tk-top{display:flex;align-items:center;gap:8px;min-width:0}",
    ".tk-n{min-width:20px;font-weight:900;color:var(--sub);font-size:14px}",
    ".tk-n.ok{color:var(--lime)}",
    ".tk-b{padding:1px 8px;border-radius:999px;border:1.5px solid var(--cc);color:var(--cc);font-size:11px;font-weight:900}",
    ".tk-cn{font-size:12.5px;font-weight:700;color:var(--sub);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".tk-st{font-size:10.5px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.06);color:var(--sub);white-space:nowrap}",
    ".tk-st.ok{background:var(--lime);color:#0a0a14}",
    ".tk-st.wo{background:var(--gold);color:#0a0a14}",
    ".tk-row{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center}",
    ".tk-sd{display:flex;flex-direction:column;gap:1px;min-width:0;padding-left:9px;border-left:3px solid var(--tc)}",
    ".tk-sd.r{padding-left:0;padding-right:9px;border-left:0;border-right:3px solid var(--tc);text-align:right}",
    ".tk-sd b{font-size:15px;font-weight:800;overflow-wrap:anywhere;line-height:1.2}",
    ".tk-sd small{font-size:10.5px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:var(--tc)}",
    ".tk-sd i{font-style:normal;font-size:11.5px;font-weight:800;color:var(--lime)}",
    ".tk-v{font-size:16px;font-weight:900;color:var(--sub);text-align:center;white-space:nowrap}",
    ".tk-v.sc{color:#fff;font-size:18px}",
    ".tk-warn{font-size:12px;font-weight:700;color:#ffc2cf;background:rgba(255,90,122,.1);border-radius:10px;padding:5px 9px}", ".tk-warn.otw{color:#ffe28a;background:rgba(244,197,66,.12)}",
    ".st-row{background:rgba(255,255,255,.04);border-radius:14px;padding:10px 12px;margin:8px 0}", ".st-h{font-weight:800}", ".st-row small{display:block;color:var(--sub);margin:2px 0 6px}",
    ".tk-mvh{margin:14px 2px 6px;font-weight:900;font-style:italic;font-size:15px;color:var(--sub)}", ".tk-mv{background:var(--surface);border:1px dashed rgba(255,255,255,.14);border-radius:16px;padding:10px 12px}",
    ".tk-mvt{display:flex;align-items:center;gap:8px;flex-wrap:wrap}", ".tk-mvt b{font-weight:800;font-size:14px}", ".tk-mvt .why{margin-left:auto;font-size:11.5px;font-weight:800;padding:3px 8px;border-radius:8px;background:rgba(255,255,255,.06);color:var(--sub)}",
    ".tk-mvt .why.absent{color:#ffc2cf;background:rgba(255,90,122,.12)}", ".tk-mvt .why.injury{color:#ffe28a;background:rgba(244,197,66,.12)}",
    ".tk-mvp{font-size:13px;font-weight:700;margin-top:6px}", ".tk-mvp.dim{color:var(--dim);font-weight:600}", ".tk-mvn{font-size:12px;font-weight:700;color:var(--lime);margin-top:4px}",
    ".tk-flt{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:1px 0}", ".tk-flt::-webkit-scrollbar{display:none}",
    ".tk-flt button{flex:none;display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:999px;border:1.5px solid transparent;background:rgba(255,255,255,.06);color:var(--sub);font-weight:800;font-size:13px}",
    ".tk-flt button small{font-weight:700;opacity:.8}", ".tk-flt button img{width:18px;height:18px;object-fit:contain}",
    ".tk-pl{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.06);border-radius:14px;padding:6px 6px 6px 14px}", ".tk-pl span{font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--sub)}",
    ".tk-pl select{flex:1;min-width:0;appearance:none;-webkit-appearance:none;background:var(--surface2,#1e1e36) url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23b6f23a' stroke-width='2' fill='none'/%3E%3C/svg%3E\") no-repeat right 12px center;border:1px solid rgba(255,255,255,.1);border-radius:10px;color:#fff;font:inherit;font-weight:700;font-size:14px;padding:9px 32px 9px 12px}",
    ".tk-flt.tm{display:grid;grid-template-columns:repeat(5,1fr);overflow:visible}", ".tk-flt.tm button{justify-content:center;padding:6px 4px}", ".tk-flt.tm button img{width:28px;height:28px}",
    ".tk-flt button.on{color:#fff;border-color:var(--cc,var(--tc,var(--lime)));background:rgba(255,255,255,.1)}",
    ".dlg-chip.otw{border-color:#f4c542;background:rgba(244,197,66,.14);color:#fff}", ".dlg-chip.otw small{color:#f4c542}",
    ".tk-acts{display:flex;gap:8px}",
    ".tk-acts .btn{flex:1}",
    ".tk-step{background:var(--surface);border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:8px}",
    ".tk-step b{font-size:15px;font-weight:800}",
    ".tk-step span{font-size:13px;color:var(--sub);font-weight:600}",
    ".tk-sheet .dlg-score{margin:4px 0 8px}",
    ".tk-more{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}",
    ".tk-more button{padding:11px 8px;border-radius:14px;border:0;background:rgba(255,255,255,.07);color:var(--ink);font-weight:800;font-size:13.5px}",
    ".tk-more button.red{color:#ff8aa6}",
    ".tk-foot{position:sticky;bottom:0;z-index:3;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 0 calc(10px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--bg,#0b0b16) 30%)}",
    ".tk-foot button{padding:13px 8px;border-radius:999px;border:0;font-weight:900;font-size:14.5px;color:#fff;background:rgba(255,255,255,.08)}",
    ".tk-foot button.go{background:linear-gradient(135deg,#ff174f,#c02cff)}",
    "body:has(.tk-full) #app{max-width:none!important;columns:auto!important;display:flex!important;padding-left:14px;padding-right:14px}",
    "body:has(.tk-full) .nav{display:none!important}",
    ".tk-full{width:100%}",
    "@media (min-width:760px){.tk-full .tk-list{grid-template-columns:repeat(2,minmax(0,1fr))}.tk-full .tk-hero{flex-direction:row;align-items:baseline;flex-wrap:wrap;gap:4px 14px;padding:12px 16px}.tk-full .tk-hero span{display:none}.tk-full .tk-hero b{font-size:26px;order:-1}.tk-full .tk-tile{flex-direction:row;align-items:center;justify-content:center;gap:10px;padding:8px 12px}.tk-full .tk-tile small{font-size:13px}.tk-full .tk-tile img{width:22px;height:22px}}",
    "@media (min-width:1280px){.tk-full .tk-list{grid-template-columns:repeat(3,minmax(0,1fr))}}",
    "@media (max-width:360px){.tk-tile b{font-size:17px}.tk-sd b{font-size:14px}}"
  ].join("\n");
  var st = document.createElement("style"); st.id = "tkcss"; st.textContent = c; document.head.appendChild(st);
}
function tkDate() { var su = WL.sundays(), t = today(); if (TK.date && su.indexOf(TK.date) >= 0) return TK.date; return su.indexOf(t) >= 0 ? t : defSunday(); }
function tkList(d) { return fxAll().filter(function (f) { return f.date === d && (f.status === "SCHEDULED" || f.status === "PLAYED" || f.status === "WALKOVER"); }); }
function tkDone(f) { return f.status === "PLAYED" || f.status === "WALKOVER"; }
function tkSorted(d) {
  var L = tkList(d), done = L.filter(tkDone).sort(function (a, b) { return (a.recAt || 0) - (b.recAt || 0) || (a.id < b.id ? -1 : 1); }), otw = tkOtw(d), todo = L.filter(function (f) { return f.status === "SCHEDULED"; }).sort(function (a, b) { return (tkWaits(a, otw) && !a.upAt ? 1 : 0) - (tkWaits(b, otw) && !b.upAt ? 1 : 0) || (a.slot == null ? 9999 : +a.slot) - (b.slot == null ? 9999 : +b.slot) || (a.id < b.id ? -1 : 1); });
  return { done: done, todo: todo };
}
function tkNextSlot(d) { var m = -1; tkList(d).forEach(function (f) { if (f.slot != null && +f.slot > m) m = +f.slot; }); return Math.floor(m) + 1; }
function tkPresent(d) { var a = WL.state.ATT[d]; return a && a.present ? a.present : null; }
function tkOtw(d) { var a = WL.state.ATT[d], o = {}; if (a && a.otw) Object.keys(a.otw).forEach(function (p) { if (a.otw[p] && !(a.present && a.present[p])) o[p] = true; }); return o; }
function tkWaits(f, otw) { return [f.pair[0], f.pair[1]].some(function (t) { return (f.side && f.side[t] || []).some(function (p) { return otw[p]; }); }); }
function tkCapState(d) { try { var s = window.WLC && WLC._t && WLC._t.state(); return s && s.OPENED === d ? s : null; } catch (e) { return null; } }
function tkOpen(d) { return Date.now() + (window.__wgSkew || 0) >= Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), 15, 0) - 330 * 60000; }
function tkSide(f, t, right) {
  var pts = tkDone(f) ? '<i>+' + WL.fmt(f.res && f.res[t] || 0) + "</i>" : "";
  return '<div class="tk-sd' + (right ? " r" : "") + '" style="--tc:' + tdef(t).light + '"><b>' + esc(names(f.side && f.side[t])) + "</b><small>" + esc(tname(t)) + "</small>" + pts + "</div>";
}
function tkCard(f, num, ro, pres, otw) {
  var a = f.pair[0], b = f.pair[1], c = CAT[f.cat], done = tkDone(f), st, mid;
  if (f.status === "PLAYED") { st = '<span class="tk-st ok">' + esc(kindWord(f.kind) || "Played") + "</span>"; mid = '<span class="tk-v sc">' + scoreLine(f) + "</span>"; }
  else if (f.status === "WALKOVER") { st = '<span class="tk-st wo">' + (f.kind === "nobody" ? "No points" : "Walkover") + '</span>'; mid = '<span class="tk-v sc">W/O</span>'; }
  else { st = '<span class="tk-st">To play</span>'; mid = '<span class="tk-v">v</span>'; }
  var away = !done && pres ? [a, b].reduce(function (o, t) { return o.concat((f.side && f.side[t] || []).filter(function (p) { return !pres[p]; })); }, []) : [];
  return '<button type="button" class="tk-m' + (done ? " done" : "") + (ro ? " ro" : "") + '"' + (ro ? "" : ' data-act="tkopen" data-v="' + esc(f.id) + '"') + '><div class="tk-top"><span class="tk-n' + (done ? " ok" : "") + '">' + (done ? "✓" : num) + '</span><span class="tk-b" style="--cc:' + TKCOL[f.cat] + '">' + esc((c.sh || f.cat).toUpperCase()) + '</span><span class="tk-cn">' + esc(c.n) + "</span>" + st + "</div>" +
    '<div class="tk-row">' + tkSide(f, a, false) + mid + tkSide(f, b, true) + "</div>" + (away.length ? (function () { var ow = away.filter(function (p) { return otw && otw[p]; }), no = away.filter(function (p) { return !(otw && otw[p]); }); return (ow.length ? '<div class="tk-warn otw">' + esc(ow.map(pname).join(" & ")) + " on the way · this match waits</div>" : "") + (no.length ? '<div class="tk-warn">' + esc(no.map(pname).join(" & ")) + (no.length === 1 ? " isn't" : " aren't") + " marked present</div>" : ""); })() : "") + "</button>";
}
function tkBody(d, full) {
  tkCss(); css(); WL.start();
  var LD = lead(), CT = LD ? "" : capT(), ro = !LD && !CT, h = '<div class="tk-wrap' + (full ? " tk-full" : "") + '">';
  if (!WL.ready()) return h + loading() + "</div>";
  var su = WL.sundays(), k = su.indexOf(d) + 1, p = d.split("-"), S2 = tkSorted(d), all = S2.done.concat(S2.todo), pres = tkPresent(d);
  var nowMs = Date.now() + (window.__wgSkew || 0), d0 = Date.UTC(+p[0], +p[1] - 1, +p[2]) - 330 * 60000, live = nowMs >= d0 + 15 * 3600000 && nowMs < d0 + 20 * 3600000;
  h += '<div class="tk-hero">' + (live ? '<span class="tk-live"><i></i>LIVE</span>' : "") + '<small>December League · Day ' + k + " · Sun " + (+p[2]) + " " + MON[+p[1] - 1] + "</small><b>" + (today() === d ? "Today's matches" : "Matches · " + esc(dLabel(d))) + (S2.done.length ? provTag(d) : "") + "</b><span>" + (ro ? "Live from the courts. Scores update as they are saved." : CT ? "Tap a match to enter or fix a score, change players or move it to a later Sunday. Walkovers and confirming the day are for the Club Lead." : "Tap a match to enter the score, change players, give a walkover or move it to a later Sunday.") + "</span></div>";
  var tp = {}; TEAMS.forEach(function (t) { tp[t] = 0; }); S2.done.forEach(function (f) { f.pair.forEach(function (t) { tp[t] += +(f.res && f.res[t]) || 0; }); });
  h += '<div class="tk-tiles">' + TEAMS.slice().sort(function (x, y) { return tp[y] - tp[x]; }).map(function (t) { return '<div class="tk-tile"><b>' + WL.fmt(tp[t]) + '</b><span class="h">' + (F.tlogo && F.tlogo(t) ? '<img src="' + F.tlogo(t) + '" alt="">' : "") + "<small>" + esc(tname(t)) + "</small></span></div>"; }).join("") + "</div>";
  if (!ro && full) {
    var cs = tkCapState(d), saved = !!pres, open = tkOpen(d), isToday = today() === d;
    if (!all.length) {
      h += '<div class="tk-step"><b>1 · Who turned up</b><span>' + (saved ? "Saved. " + tkAttLine(d) : open && cs ? "Ticked from the captains' lists. Untick anyone who isn't here, tick anyone extra, then save." : isToday ? "The captains' lists open at 3 PM. You can tick players by hand now." : "Attendance for this Sunday.") + "</span>" + '<button type="button" class="btn sm ghost" data-act="tkatt" data-v="' + d + '">' + (saved ? "Edit attendance" : "Take attendance") + "</button></div>";
      h += '<div class="tk-step"><b>2 · Make today\'s list</b><span>' + (!isToday ? "Available on the day." : !open ? "Opens at 3 PM with the captains' lists." : !saved ? "Save attendance first." : "Builds today's fair share of legal matches for the players here, in an order that gives everyone a rest between games.") + '</span><button type="button" class="btn sm"' + (isToday && open && saved ? "" : " disabled") + ' data-act="tkmake" data-v="' + d + '">Make today\'s list</button></div>';
    } else if (isToday && open && saved && !TK.att) h += '<button type="button" class="dlg-link" data-act="tkmake" data-v="' + d + '"><span>Top up the list<small>Adds legal matches for players who arrived late or have matches left</small></span><b>+</b></button>';
    if (all.length && !TK.att) h += '<button type="button" class="dlg-fold" data-act="tkatt" data-v="' + d + '"><span><b>Attendance' + (saved ? " saved" : " not saved") + "</b><small>" + (saved ? tkAttLine(d) : "Tap to take attendance") + "</small></span><i>Edit ›</i></button>";
    if (TK.att) { ATTDATE = d; h += '<div class="dlg">' + attBox() + '<button type="button" class="dlg-more" data-act="tkatt" data-v="' + d + '">Close attendance</button></div>'; }
  }
  var flt = TK.filter, n1 = S2.todo.length, n2 = S2.done.length, otw = tkOtw(d);
  /* 14 Dec: filter by match type and by team. Numbers keep the day's order. */
  var fc = TK.cat, ft = TK.team, fp = TK.pl, inM = function (f, p) { return [f.pair[0], f.pair[1]].some(function (t) { return (f.side && f.side[t] || []).indexOf(p) >= 0; }); };
  if (fp && !all.some(function (f) { return inM(f, fp); })) fp = TK.pl = "";
  var keep = function (f) { return (!fc || f.cat === fc) && (!ft || f.pair[0] === ft || f.pair[1] === ft) && (!fp || inM(f, fp)); }, numOf = {};
  S2.todo.forEach(function (f, i) { numOf[f.id] = i + 1; });
  if (all.length) {
    h += '<div class="tk-flt tm"><button type="button" class="' + (!fc ? "on" : "") + '" data-act="tkfc" data-v="">All</button>' + CATS.map(function (c) { var n = all.filter(function (f) { return f.cat === c; }).length; return true ? '<button type="button" class="' + (fc === c ? "on" : "") + '" data-act="tkfc" data-v="' + c + '" style="--cc:' + TKCOL[c] + '">' + esc((CAT[c].sh || c).toUpperCase()) + " <small>" + n + "</small></button>" : ""; }).join("") + "</div>";
    h += '<div class="tk-flt tm"><button type="button" class="' + (!ft ? "on" : "") + '" data-act="tkft" data-v="">All</button>' + TEAMS.map(function (t) { var lg = F.tlogo ? F.tlogo(t) : ""; return '<button type="button" class="' + (ft === t ? "on" : "") + '" data-act="tkft" data-v="' + t + '" style="--tc:' + tdef(t).color + '" aria-label="' + esc(tname(t)) + '" title="' + esc(tname(t)) + '">' + (lg ? '<img src="' + lg + '" alt="">' : esc(tname(t))) + "</button>"; }).join("") + "</div>";
    var inDay = {}; all.forEach(function (f) { [f.pair[0], f.pair[1]].forEach(function (t) { (f.side && f.side[t] || []).forEach(function (p) { inDay[p] = t; }); }); });
    h += '<label class="tk-pl"><span>Player</span><select data-tkpl="1"><option value="">All players</option>' + TEAMS.map(function (t) { var ps = Object.keys(inDay).filter(function (p) { return inDay[p] === t; }).sort(function (x, y) { return pname(x).localeCompare(pname(y)); }); return ps.length ? '<optgroup label="' + esc(tname(t)) + '">' + ps.map(function (p) { return '<option value="' + esc(p) + '"' + (fp === p ? " selected" : "") + ">" + esc(pname(p)) + "</option>"; }).join("") + "</optgroup>" : ""; }).join("") + "</select></label>";
  }
  h += '<div class="tk-bar"><button type="button" class="' + (flt === "all" ? "on" : "") + '" data-act="tkf" data-v="all">All ' + all.length + '</button><button type="button" class="' + (flt === "todo" ? "on" : "") + '" data-act="tkf" data-v="todo">To play ' + n1 + '</button><button type="button" class="' + (flt === "done" ? "on" : "") + '" data-act="tkf" data-v="done">Played ' + n2 + '</button><span class="r">Match points only</span></div>';
  var showD = (flt !== "todo" ? S2.done : []).filter(keep), showT = (flt !== "done" ? S2.todo : []).filter(keep);
  if (!showD.length && !showT.length) h += '<div class="empty">' + (all.length ? (fc || ft || fp ? "No matches for this filter." : "Nothing here.") : "No matches on the list for " + esc(dLabel(d)) + " yet.") + "</div>";
  else h += '<div class="tk-list">' + showD.map(function (f) { return tkCard(f, 0, ro, pres, otw); }).join("") + showT.map(function (f) { return tkCard(f, numOf[f.id], ro, pres, otw); }).join("") + "</div>";
  /* 16 Dec: matches moved off this day, with the reason, the players due to play (saved from 16 Dec) and what happened later */
  if (flt === "all") {
    var MV = movedOff(d).filter(function (x) { var f = x.f, sd = x.m.side || {}; return (!fc || f.cat === fc) && (!ft || f.pair[0] === ft || f.pair[1] === ft) && (!fp || [f.pair[0], f.pair[1]].some(function (t) { return (sd[t] || []).indexOf(fp) >= 0; })); });
    if (MV.length) h += '<div class="tk-mvh">Moved to a later Sunday · ' + MV.length + '</div><div class="tk-list">' + MV.map(function (x) { return mvCard(x.f, x.m); }).join("") + "</div>";
    /* 16 Dec: matches moved off earlier Sundays and waiting for this one */
    var CW = carriedTo(d).filter(function (x) { var f = x.f, sd = x.m.side || {}; return (!fc || f.cat === fc) && (!ft || f.pair[0] === ft || f.pair[1] === ft) && (!fp || [f.pair[0], f.pair[1]].some(function (t) { return (sd[t] || []).indexOf(fp) >= 0; })); });
    if (CW.length) h += '<div class="tk-mvh">Moved here from earlier Sundays · ' + CW.length + '</div><div class="tk-list">' + CW.map(function (x) { return mvCard(x.f, x.m, x.r === 2 ? "From " + dLabel(x.m.d) + " · goes at the end of the list" : "From " + dLabel(x.m.d) + " · goes near the top of the list"); }).join("") + "</div>";
  }
  if (!ro && (LD || !dayFinal(d))) h += (full ? '<div class="tk-foot">' : '<div class="tk-foot" style="position:static">') + '<button type="button" data-act="tkadd" data-v="' + d + '">+ Add match</button><button type="button" class="go" data-act="tkcopy" data-v="' + d + '">Copy results</button></div>' +
    (n1 && full ? '<button type="button" class="dlg-more" data-act="tkclear" data-v="' + d + '">Move the ' + n1 + " unplayed to a later Sunday</button>" : "");
  if (LD && full) { var su0 = WL.sundays(); if (d === su0[su0.length - 1] && settleOpen()) { var nl = settleList().length; if (nl) h += '<div class="tk-step"><b>Settle unplayed matches</b><span>' + nl + " matches weren't played this month. The app suggests a walkover or shared points for each; you check and save.</span><button type=\"button\" class=\"btn sm\" data-act=\"tksettle\">Settle " + nl + " matches</button></div>"; } }
  if (LD && full && n2 && d <= today()) {
    var conf = WL.state.ATT[d] && WL.state.ATT[d].confirmed;
    if (dayFinal(d)) h += '<div class="tk-step"><b>Day confirmed</b><span>' + (conf ? "Results are final. " : "") + "Trivia match picks for this Sunday are scored. If you fix a result later, the points update by themselves.</span></div>";
    else h += '<div class="tk-step"><b>Confirm the day</b><span>' + (n1 ? "Finish, walk over or move the " + n1 + " unplayed first." : "Check the results, then confirm. Results become final, Player of the Day is set and this Sunday's trivia match picks are scored.") + '</span><button type="button" class="btn sm"' + (n1 ? " disabled" : "") + ' data-act="tkconfirm" data-v="' + d + '">Confirm Day ' + k + "</button></div>";
  }
  return h + "</div>";
}
function tkAttLine(d) { var sq = WL.squads(), pr = tkPresent(d) || {}; return TEAMS.map(function (t) { var m = 0, w = 0; sq[t].forEach(function (id) { if (pr[id]) { if (WL.gender(id) === "m") m++; else w++; } }); return tname(t) + " " + (m + w); }).join(" · ") + " here"; }
function trackerView() {
  css(); WL.start();
  var h = hdr("Matches", true);
  if (!WL.ready()) return h + '<div class="dlg">' + loading() + "</div>";
  if (!fxAll().length) return h + '<div class="empty">The December fixtures haven\'t been set up yet.</div>';
  var d = tkDate();
  h += '<div class="dlg-chips" style="margin:0 0 10px">' + WL.sundays().map(function (x) { return '<button type="button" class="dlg-chip' + (x === d ? " on" : "") + '" data-act="tkday" data-v="' + x + '">' + esc(dLabel(x)) + "</button>"; }).join("") + "</div>";
  return h + tkBody(d, true);
}
/* attendance sheet: starts from the saved list, or from the captains' lists once they open at 3 PM */
function tkAttSheet(d) {
  if (!helper()) return;
  ATTDATE = d;
  if (!ATTD[d]) {
    /* start from what is saved; a team nobody has marked yet starts from its captain's list and the players who said they're coming */
    var cs = tkCapState(d), o = attSaved(d), raw = WL.state.ATT[d] || {}, seen = {}, sq = WL.squads(), inf = F.dayInfo ? F.dayInfo(d) : null;
    [raw.present || {}, raw.otw || {}].forEach(function (m) { Object.keys(m).forEach(function (p) { seen[p] = 1; }); });
    TEAMS.forEach(function (t) {
      if ((sq[t] || []).some(function (p) { return seen[p]; })) return;
      var av = cs && cs.AV && cs.AV[t] && cs.AV[t].avail || [];
      (sq[t] || []).forEach(function (p) { if (av.indexOf(p) >= 0 || (inf && inf.yes || []).indexOf(p) >= 0) o[p] = true; });
    });
    ATTD[d] = o;
  }
  TK.att = !TK.att; render();
}
function tkMake(d) {
  if (!helper() || today() !== d) return toast("Today's list can only be made on the day.");
  if (!tkPresent(d)) return toast("Save attendance first.");
  var r; try { r = WLC.suggestions(d); } catch (e) { r = null; }
  if (!r || r.sealed) return toast("The list opens at 3 PM, when the captains' lists unseal.");
  var q = (r.queue || []).concat(r.extra || []).filter(function (m) { var f = WL.state.FX[m.fid]; return f && f.status === "PENDING"; });
  /* 16 Dec: matches moved earlier for time or injury go to the top of today's order; matches moved because of absence go to the end */
  try { if (WLC.moveRank) q = q.map(function (m, i) { return [m, i]; }).sort(function (a, b) { return WLC.moveRank(WL.state.FX[a[0].fid]) - WLC.moveRank(WL.state.FX[b[0].fid]) || a[1] - b[1]; }).map(function (p) { return p[0]; }); } catch (e) {}
  q = tkOrder(q, nCourts());
  if (!q.length) return toast((r.blocked && r.blocked[0] ? "No legal match: " + tname(r.blocked[0].pair[0]) + " v " + tname(r.blocked[0].pair[1]) + ", " + r.blocked[0].why : "Today's share of matches is already on the list or played."));
  var base = tkNextSlot(d), cnt = {}; q.forEach(function (m) { cnt[m.cat] = (cnt[m.cat] || 0) + 1; });
  var body = '<p class="hint">' + q.length + " legal matches from today's attendance: " + CATS.filter(function (c) { return cnt[c]; }).map(function (c) { return cnt[c] + " " + CAT[c].n.toLowerCase(); }).join(", ") + ". Today's fair share for each pair of teams, in an order where nobody plays two games in a row when it can be avoided.</p>" +
    (r.blocked && r.blocked.length ? '<p class="hint">Not possible today: ' + esc(r.blocked.map(function (x) { return tname(x.pair[0]) + " v " + tname(x.pair[1]) + " " + CAT[x.cat].n.toLowerCase() + " (" + x.why + ")"; }).join("; ")) + ".</p>" : "") + '<p class="hint">You can change players, add matches or move any match to a later Sunday afterwards.</p>';
  openSheet(tkList(d).length ? "Add these to today's list?" : "Make today's list?", body, function () {
    var b = fs().batch();
    q.forEach(function (m, i) { var f = WL.state.FX[m.fid]; b.update(fs().doc("dlFx/" + f.id), { status: "SCHEDULED", side: m.side, date: d, court: null, slot: base + i, by: me(), at: sv(), audit: (f.audit || []).concat([{ at: Date.now(), by: me(), what: "Put on today's list (" + dLabel(d) + ")" }]) }); });
    return b.commit().then(function () { return q.length + " matches on today's list"; });
  }, { save: "Make the list", wait: true });
}
/* one queue for all courts: the next few matches never share a player, and each player gets a rest when possible; match types mixed through the day */
function movedOff(d) { var o = []; fxAll().forEach(function (f) { if (!f.pair || !window.WLC || !WLC.moveWhys) return; if (f.date === d) return; WLC.moveWhys(f).forEach(function (m) { if (m.d === d) o.push({ f: f, m: m }); });   /* a match moved and then put back and played the same day is not "moved" */ }); return o.sort(function (a, b) { var pa = a.f.pair.join("~"), pb = b.f.pair.join("~"); return (pa < pb ? -1 : pa > pb ? 1 : 0) || CATS.indexOf(a.f.cat) - CATS.indexOf(b.f.cat) || (a.f.id < b.f.id ? -1 : 1); }); }
/* still-unplayed matches whose last move was off an earlier Sunday: shown on this and later Sundays (not on past ones). Time and injury first, absence last. */
/* 16 Dec: the "Next day" card also lists matches waiting from earlier Sundays, for everyone */
function cwBlock(d) { var CW = carriedTo(d); if (!CW.length) return ""; tkCss(); return '<div class="tk-mvh">Moved here from earlier Sundays · ' + CW.length + '</div><div class="tk-list">' + CW.map(function (x) { return mvCard(x.f, x.m, x.r === 2 ? "From " + dLabel(x.m.d) + " · goes at the end of the list" : "From " + dLabel(x.m.d) + " · goes near the top of the list"); }).join("") + "</div>"; }
function carriedTo(d) { var o = []; if (!window.WLC || !WLC.moveWhys || d < today()) return o; fxAll().forEach(function (f) { if (!f.pair || f.status !== "PENDING" || f.date === d) return; var w = WLC.moveWhys(f), m = w[w.length - 1]; if (m && m.d < d) o.push({ f: f, m: m, r: m.why === "absent" ? 2 : 0 }); }); return o.sort(function (a, b) { var pa = a.f.pair.join("~"), pb = b.f.pair.join("~"); return a.r - b.r || (pa < pb ? -1 : pa > pb ? 1 : 0) || CATS.indexOf(a.f.cat) - CATS.indexOf(b.f.cat) || (a.f.id < b.f.id ? -1 : 1); }); }
function mvCard(f, m, note) {
  var a = f.pair[0], b = f.pair[1], sd = m.side || {}, has = (sd[a] || []).length || (sd[b] || []).length, now;
  if (f.status === "PLAYED") now = "Played on " + dLabel(f.date) + " · " + scoreLine(f);
  else if (f.status === "SCHEDULED") now = "On the list for " + dLabel(f.date);
  else if (f.status === "WALKOVER") now = f.kind === "nobody" ? "Settled: no points for either team" : "Walkover to " + tname((f.res[a] || 0) > 0 ? a : b);
  else if (f.status === "SHARED") now = "Shared points";
  else now = "Still to play";
  if (note) now = note;
  return '<div class="tk-mv"><div class="tk-mvt"><span class="tk-b" style="--cc:' + TKCOL[f.cat] + '">' + esc((CAT[f.cat].sh || f.cat).toUpperCase()) + "</span><b>" + esc(tname(a)) + " v " + esc(tname(b)) + '</b><span class="why ' + esc(m.why) + '">' + esc(m.why === "absent" && m.team === "both" ? "Both teams' players didn't come" : m.why === "absent" ? tname(m.team) + " player didn't come" : m.why === "injury" ? tname(m.team) + " injury" : "Ran out of time") + "</span></div>" +
    (has ? '<div class="tk-mvp">' + esc(names(sd[a])) + " v " + esc(names(sd[b])) + "</div>" : '<div class="tk-mvp dim">Players not recorded</div>') + '<div class="tk-mvn">' + esc(now) + "</div></div>";
}
function tkOrder(q, courts) {
  var ps = function (m) { var o = []; Object.keys(m.side).forEach(function (t) { o = o.concat(m.side[t]); }); return o; };
  var cc = {}, ci = {}; q.forEach(function (m) { cc[m.cat] = (cc[m.cat] || 0) + 1; });
  /* 16 Dec: moved for time or injury: front of the day; moved because of absence: back of the day; the rest keeps types spread out */
  var rk = function (m) { try { return WLC.moveRank ? WLC.moveRank(WL.state.FX[m.fid]) : 1; } catch (e) { return 1; } };
  q.forEach(function (m, i) { ci[m.cat] = (ci[m.cat] || 0) + 1; m._cp = (ci[m.cat] - 0.5) / cc[m.cat] + (rk(m) - 1); m._i = i; m._p = ps(m); });
  var left = q.slice().sort(function (a, b) { return a._cp - b._cp || a._i - b._i; }), out = [], W = Math.max(1, courts || 3), R = W + 2;
  var hit = function (m, k) { var recent = {}; out.slice(-k).forEach(function (x) { x._p.forEach(function (p) { recent[p] = 1; }); }); return m._p.filter(function (p) { return recent[p]; }).length; };
  while (left.length) {
    var pick = -1;
    [R, W, 2, 1].some(function (k) { for (var i = 0; i < left.length; i++) if (!hit(left[i], k)) { pick = i; return true; } return false; });
    if (pick < 0) { var best = 1e9; left.forEach(function (m, i) { var h = hit(m, W); if (h < best) { best = h; pick = i; } }); }
    out.push(left.splice(pick, 1)[0]);
  }
  return out;
}
function tkOpenSheet(id) {
  var f = WL.state.FX[id]; if (!f || !helper()) return;
  var LD = lead(), a = f.pair[0], b = f.pair[1], t1 = CAT[f.cat].n + " · " + tname(a) + " v " + tname(b);
  if (f.status === "SCHEDULED") {
    var body = '<div class="tk-sheet"><p class="hint">' + esc(names(f.side[a])) + " v " + esc(names(f.side[b])) + '</p><div class="dlg-score"><label>' + esc(tname(a)) + '<input name="sa" type="number" inputmode="numeric" min="0" max="30" autocomplete="off"></label><span>–</span><label>' + esc(tname(b)) + '<input name="sb" type="number" inputmode="numeric" min="0" max="30" autocomplete="off"></label></div>' +
      /* 16 Dec: captains can change players, move a match and reorder; walkovers stay with the Club Lead */
      '<div class="tk-more"><button type="button" data-act="tkppl" data-v="' + esc(id) + '">Change players</button>' + (LD ? '<button type="button" data-act="tkwo" data-v="' + esc(id) + '">Walkover</button>' : "") + '<button type="button" data-act="tkdrop" data-v="' + esc(id) + '">Move to a later Sunday</button><button type="button" data-act="tkup" data-v="' + esc(id) + '">Play next</button></div>' + (LD ? "" : '<p class="hint">Walkovers: ask the Club Lead.</p>') + '</div>';
    openSheet(t1, body, function (form) { return tkSave(f, form.elements.sa.value, form.elements.sb.value); }, { save: "Save score", wait: true });
    return;
  }
  var info = f.status === "PLAYED" ? names(f.side[a]) + " " + scoreLine(f) + " " + names(f.side[b]) : "Walkover to " + tname((f.res[a] || 0) > 0 ? a : b) + (f.reason ? ": " + f.reason : "");
  if (!LD && f.status !== "PLAYED") { openSheet(t1, '<p class="hint">' + esc(info) + '</p><p class="hint">To undo a walkover, ask the Club Lead.</p>'); return; }
  openSheet(t1, '<p class="hint">' + esc(info) + '</p><div class="tk-more">' + (f.status === "PLAYED" ? '<button type="button" data-act="wledit" data-v="' + esc(id) + '">Edit score</button><button type="button" class="red" data-act="wlundo" data-v="' + esc(id) + '">Undo result</button>' : '<button type="button" class="red" data-act="cbwoundo" data-v="' + esc(id) + '">Undo walkover</button>') + "</div>", null, { save: "Close" });
}
function tkSave(f, va, vb) {
  if (f.status !== "SCHEDULED" || TK.busy) return "This match isn't open for a score.";
  var pr = f.pair, j = WL.judge(f.cat, va === "" ? NaN : +va, vb === "" ? NaN : +vb);
  if (j.error) return j.error;
  var probs = WL.check({ id: f.id, pair: pr, cat: f.cat }, f.side);
  if (probs.length) return "Not saved: " + probs[0];
  var res = {}; res[pr[0]] = j.pts[0]; res[pr[1]] = j.pts[1];
  var sa = +va, sb = +vb, d = f.date, pres = tkPresent(d) || {}, add = {};
  pr.forEach(function (t) { (f.side[t] || []).forEach(function (p) { if (!pres[p]) add[p] = true; }); });
  TK.busy = true;
  return fxUp(f, { status: "PLAYED", games: [{ 0: sa, 1: sb }], res: res, kind: j.kind, reason: "", recAt: Date.now(), was: { status: "SCHEDULED", side: f.side || {}, date: d || null, court: f.court == null ? null : f.court, slot: f.slot == null ? null : f.slot } },
    "Recorded " + tname(pr[0]) + " " + sa + "–" + sb + " " + tname(pr[1]) + " (" + names(f.side[pr[0]]) + " v " + names(f.side[pr[1]]) + ", " + dLabel(d) + ")").then(function () {
    /* whoever played was here: add them to the day's attendance */
    var ks = Object.keys(add);
    if (ks.length) { var up = {}, nw = {}; ks.forEach(function (p) { up[p] = true; nw[p] = false; if (ATTD[d]) ATTD[d][p] = true; }); fs().doc("dlAtt/" + d).set({ date: d, present: up, otw: nw, at: sv(), by: me() }, { merge: true }).catch(oops); }
    TK.busy = false; return "Saved: " + tname(pr[0]) + " " + sa + "–" + sb + " " + tname(pr[1]) + (ks.length ? " · " + ks.map(pname).join(" & ") + " marked present" : "");
  }, function (e) { TK.busy = false; throw e; });
}
function tkPplSheet(id) {
  var f = WL.state.FX[id]; if (!f || f.status !== "SCHEDULED" || !helper()) return;
  var pres = tkPresent(f.date) || {};
  var side = function (t) { var sel = f.side[t] || [], ids = pickable(t, f.cat).sort(function (x, y) { return (pres[y] ? 1 : 0) - (pres[x] ? 1 : 0) || pname(x).localeCompare(pname(y)); }); return '<div class="dlg-side"><div class="dlg-attp">' + tdot(t) + "<span>choose " + CAT[f.cat].size + "</span></div>" + checksBox("p_" + t, ids.map(function (x) { return { v: x, l: pname(x) + (pres[x] ? "" : " (not here)") }; }), sel) + "</div>"; };
  openSheet("Change players", '<p class="hint">' + esc(CAT[f.cat].n) + " · " + esc(pairName(f.pair)) + ". Any team-mate within their limits can step in.</p>" + f.pair.map(side).join(""), function (form) {
    var sd = {}; f.pair.forEach(function (t) { sd[t] = ticked(form, "p_" + t); });
    return schedule(f, sd, f.date, f.court == null ? null : f.court, f.slot, "Players changed: " + names(sd[f.pair[0]]) + " v " + names(sd[f.pair[1]]));
  }, { save: "Save players", wait: true });
}
function tkUp(id) {
  var f = WL.state.FX[id]; if (!f || f.status !== "SCHEDULED" || !helper()) return;
  var td = tkSorted(f.date).todo, first = td[0];
  if (!first || first.id === id) return toast("It's already next.");
  closeSheet();
  fxUp(f, { slot: (first.slot == null ? 0 : +first.slot) - 0.5, upAt: Date.now() }, "Moved up to play next").then(function () { toast("Moved to the top of the list"); }, oops);
}
function tkAddSheet(d, pairK, cat) {
  if (!helper()) return;
  var ps = WL.pairs(), pk = pairK || WL.pairKey(ps[0][0], ps[0][1]), pr = splitKey(pk); cat = cat || "ms";
  var body = '<span class="dlg-note">Teams</span><div class="dlg-chips">' + ps.map(function (p) { var k = WL.pairKey(p[0], p[1]); return '<button type="button" class="dlg-chip' + (k === pk ? " on" : "") + '" data-act="tkaddp" data-v="' + d + "|" + k + "|" + cat + '">' + esc(pairName(p)) + "</button>"; }).join("") + "</div>" +
    '<span class="dlg-note">Match</span><div class="dlg-chips">' + CATS.map(function (k) { var lf = WL.left(pr, k); return '<button type="button" class="dlg-chip' + (k === cat ? " on" : "") + '" data-act="tkaddp" data-v="' + d + "|" + pk + "|" + k + '">' + esc(CAT[k].n) + "<small>" + lf + " left</small></button>"; }).join("") + "</div>" + pr.map(function (t) { return pickSide(t, cat, []); }).join("");
  openSheet("Add a match · " + dLabel(d), body, function (form) {
    var side = {}; pr.forEach(function (t) { side[t] = ticked(form, "p_" + t); });
    var slot = fxAll().filter(function (f) { return f.status === "PENDING" && WL.pairKey(f.pair[0], f.pair[1]) === pk && f.cat === cat; }).sort(function (a, b) { return a.n - b.n; })[0];
    if (!slot) return "All " + CAT[cat].n + " matches between " + pairName(pr) + " are already played or on the list.";
    return schedule(slot, side, d, null, tkNextSlot(d), "Added to the list for " + dLabel(d) + ": " + CAT[cat].n + " " + names(side[pr[0]]) + " v " + names(side[pr[1]]));
  }, { save: "Add to the list", wait: true });
}
function tkCopyText(d) {
  var L = tkSorted(d).done;
  return L.map(function (f) { var a = f.pair[0], b = f.pair[1]; if (f.status === "WALKOVER") return f.cat.toUpperCase() + " " + tname(a) + " " + names(f.side[a]) + " v " + tname(b) + " " + names(f.side[b]) + ": walkover to " + tname((f.res[a] || 0) > 0 ? a : b); return f.cat.toUpperCase() + " " + tname(a) + " " + names(f.side[a]) + " v " + tname(b) + " " + names(f.side[b]) + ": " + scoreLine(f).replace("–", "-"); }).join("\n");
}
function tkCopy(d) {
  var txt = tkCopyText(d); if (!txt) return toast("No results yet for " + dLabel(d) + ".");
  var done = function () { toast(tkSorted(d).done.length + " results copied"); };
  try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done, function () { tkCopySheet(txt); }); return; } } catch (e) {}
  tkCopySheet(txt);
}
function tkCopySheet(txt) { openSheet("Results", '<textarea rows="12" style="width:100%;font:600 13px/1.5 Poppins,sans-serif;padding:10px;border-radius:12px;background:var(--surface2);color:#fff;border:1px solid var(--edge)" readonly onfocus="this.select()">' + esc(txt) + '</textarea><p class="hint">Press and hold to copy.</p>', null, { save: "Close" }); }
function tkClear(d) {
  if (!helper()) return;
  var L = tkList(d).filter(function (f) { return f.status === "SCHEDULED"; });
  if (!L.length) return toast("Nothing unplayed on the list.");
  openSheet("Move the unplayed matches?", '<p class="hint">' + L.length + " matches not played today go back to the month's list. Say why for each: ran out of time or injury are played first on a later Sunday; a player who didn't come is played last, and if never played the other team gets a walkover.</p>" +
    L.map(function (f) { return '<div class="st-row"><div class="st-h">' + esc(CAT[f.cat].n) + " · " + esc(tname(f.pair[0])) + " v " + esc(tname(f.pair[1])) + "</div><small>" + esc(names(f.side[f.pair[0]])) + " v " + esc(names(f.side[f.pair[1]])) + "</small>" + selBox("w_" + f.id, "", whyOpts(f), "time") + "</div>"; }).join(""), function (form) {
    var b = fs().batch();
    L.forEach(function (f) { var el = form.elements["w_" + f.id], mr = moveRec(f, d, el ? el.value : "time"); b.update(fs().doc("dlFx/" + f.id), { status: "PENDING", side: {}, date: null, court: null, slot: null, movedOn: (f.movedOn || []).concat([d]), moves: (f.moves || []).concat([mr]), by: me(), at: sv(), audit: (f.audit || []).concat([{ at: Date.now(), by: me(), what: "Not played on " + dLabel(d) + " (" + whyWord(mr) + "; " + names(mr.side[f.pair[0]]) + " v " + names(mr.side[f.pair[1]]) + "): back on the month's list" }]) }); });
    return b.commit().then(function () { return L.length + " matches moved to a later Sunday"; });
  }, { save: "Move them", wait: true });
}
ACT.tkopen = function (v) { tkOpenSheet(v); };
ACT.tkf = function (v) { TK.filter = v; render(); };
ACT.tkfc = function (v) { TK.cat = v || ""; render(); };
ACT.tkft = function (v) { TK.team = v || ""; render(); };
ACT.tkday = function (v) { TK.date = v; render(); };
ACT.tkatt = function (v) { tkAttSheet(v); };
ACT.tkgo = function (v) { TK.date = v; go("league", "courts"); };
ACT.tkconfirm = function (v) {
  if (!lead() || BUSY) return; if (tkSorted(v).todo.length) { toast("Finish, walk over or move the unplayed matches first."); return; }
  BUSY = true;
  fs().doc("dlAtt/" + v).set({ date: v, confirmed: { at: Date.now(), by: me() } }, { merge: true }).then(function () { BUSY = false; toast("Day confirmed. Results are final."); if (window.WG && WG.auto) WG.auto(); redraw(); }, function (e) { BUSY = false; oops(e); });
};
ACT.tkmake = function (v) { tkMake(v); };
ACT.tkppl = function (v) { tkPplSheet(v); };
ACT.tkwo = function (v) { woSheet(v); };
ACT.tkdrop = function (v) { dropSheet(v); };
ACT.tkup = function (v) { tkUp(v); };
ACT.tkadd = function (v) { tkAddSheet(v); };
ACT.tkaddp = function (v) { var p = String(v).split("|"); tkAddSheet(p[0], p[1], p[2]); };
ACT.tkcopy = function (v) { tkCopy(v); };
ACT.tkclear = function (v) { tkClear(v); };
ACT.tksettle = function () { settleSheet(); };

/* ---------- 16 Dec: settle the matches still unplayed after the last Sunday (Club Lead) ----------
   Moved from an earlier Sunday because one team didn't have enough players there: walkover to the team that did.
   Anything else (both teams had players, or never reached): shared points, half a win each. The app suggests; the Club Lead confirms. */
var NEED = { ms: { m: 1, f: 0 }, ws: { m: 0, f: 1 }, md: { m: 2, f: 0 }, xd: { m: 1, f: 1 } };
function shortOn(t, cat, d) {
  var a = WL.state.ATT[d], pr = a && a.present || {}, m = 0, w = 0;
  (WL.squads()[t] || []).forEach(function (p) { if (pr[p]) { if (WL.gender(p) === "f") w++; else m++; } });
  return m < NEED[cat].m || w < NEED[cat].f;
}
function settleSuggest(f) {
  /* One rule for every match (17 Dec): a team whose player didn't come gets nothing; if the other team turned up it gets
     the walkover; if neither did, nobody gets points. Moved for time or injury: shared points.
     Never moved: checked on the last Sunday; a team without enough players there counts as not turning up. */
  var a = f.pair[0], b = f.pair[1], ws = window.WLC && WLC.moveWhys ? WLC.moveWhys(f) : [], ab = ws.filter(function (m) { return m.why === "absent" && (m.team === a || m.team === b || m.team === "both"); });
  var abT = {}; ab.forEach(function (m) { if (m.team === "both") { abT[a] = abT[a] || m.d; abT[b] = abT[b] || m.d; } else abT[m.team] = m.d; });
  var ks = Object.keys(abT);
  if (ks.length === 1) { var s0 = ks[0]; return { v: "wo_" + (s0 === a ? b : a), why: tname(s0) + " player didn't come on " + dLabel(abT[s0]) }; }
  if (ks.length > 1) return { v: "zero", why: "Players from both teams didn't come" + (abT[a] === abT[b] ? " on " + dLabel(abT[a]) : "") };
  if (ws.length) { var lw = ws[ws.length - 1]; return { v: "shared", why: "Moved from " + dLabel(lw.d) + ": " + whyWord(lw) }; }
  var su = WL.sundays(), last = su[su.length - 1], sa = shortOn(a, f.cat, last), sb = shortOn(b, f.cat, last);
  if (sa && sb) return { v: "zero", why: "Neither team had enough players on " + dLabel(last) };
  if (sa && !sb) return { v: "wo_" + b, why: tname(a) + " didn't have enough players on " + dLabel(last) };
  if (sb && !sa) return { v: "wo_" + a, why: tname(b) + " didn't have enough players on " + dLabel(last) };
  return { v: "shared", why: "Time ran out; both teams had players" };
}
function settleList() { return fxAll().filter(function (f) { return f.status === "PENDING" && f.pair; }).sort(function (x, y) { var px = x.pair.join("~"), py = y.pair.join("~"); return (px < py ? -1 : px > py ? 1 : 0) || CATS.indexOf(x.cat) - CATS.indexOf(y.cat) || (x.id < y.id ? -1 : 1); }); }
function settleOpen() { var su = WL.sundays(), last = su[su.length - 1]; return !!last && today() >= last && !!(WL.dayFinal && WL.dayFinal(last)); }
function settleSheet() {
  if (!lead()) return;
  if (!settleOpen()) return toast("This opens once the last Sunday is confirmed.");
  var L = settleList(); if (!L.length) return toast("Nothing left to settle.");
  var body = '<p class="hint">' + L.length + " matches weren't played this month. Each has a suggestion from one rule: a team whose player didn't come (or that didn't have enough players on the last Sunday) gets nothing, and the other team gets the walkover if it turned up; if neither did, no points for either; otherwise shared points (half a win each). Change any you disagree with, then save.</p>" +
    L.map(function (f) {
      var s = settleSuggest(f), a = f.pair[0], b = f.pair[1];
      return '<div class="st-row"><div class="st-h">' + esc(CAT[f.cat].n) + " · " + esc(tname(a)) + " v " + esc(tname(b)) + "</div><small>" + esc(s.why) + "</small>" +
        selBox("s_" + f.id, "", [{ v: "wo_" + a, l: "Walkover to " + tname(a) }, { v: "wo_" + b, l: "Walkover to " + tname(b) }, { v: "shared", l: "Shared points (half each)" }, { v: "zero", l: "No points for either team" }, { v: "none", l: "Leave unplayed for now" }], s.v) + "</div>";
    }).join("");
  openSheet("Settle unplayed matches", body, function (form) {
    var b = fs().batch(), n = 0, su = WL.sundays(), last = su[su.length - 1];
    L.forEach(function (f) {
      var el = form.elements["s_" + f.id], v = el ? el.value : "shared", a = f.pair[0], c = f.pair[1], s = settleSuggest(f), res = {}, up;
      if (v === "none") return;
      if (v === "shared") { res[a] = WL.PTS[f.cat].shared; res[c] = WL.PTS[f.cat].shared; up = { status: "SHARED", kind: "shared", res: res, reason: s.why }; }
      else if (v === "zero") { res[a] = 0; res[c] = 0; up = { status: "WALKOVER", kind: "nobody", res: res, reason: v === s.v ? s.why : "Settled by the Club Lead" }; }
      else { var w = v.slice(3); res[w] = WL.PTS[f.cat].walkover; res[w === a ? c : a] = 0; up = { status: "WALKOVER", kind: "walkover", res: res, reason: v === s.v ? s.why : "Settled by the Club Lead" }; }
      up.games = []; up.settled = last; up.recAt = Date.now(); up.was = { status: "PENDING" }; up.by = me(); up.at = sv();
      up.audit = (f.audit || []).concat([{ at: Date.now(), by: me(), what: "Settled after the last Sunday: " + (up.status === "SHARED" ? "shared points" : v === "zero" ? "no points for either team" : "walkover to " + tname(v.slice(3))) }]);
      b.update(fs().doc("dlFx/" + f.id), up); n++;
    });
    if (!n) return Promise.resolve("Nothing changed");
    return b.commit().then(function () { return n + " matches settled"; });
  }, { save: "Save all", wait: true });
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
  var onList = fxAll().filter(function (f) { return f.status === "SCHEDULED" && f.date === d; }).length;
  if (onList) h += '<div class="dlg-warn"><span><b>' + onList + " unplayed " + (onList === 1 ? "match is" : "matches are") + " on today's list for " + esc(dLabel(d)) + ".</b> Pasting takes " + (onList === 1 ? "it" : "them") + ' off the list. To keep the list, score them in Today\'s matches instead.</span><button type="button" class="btn sm ghost" data-act="wlgo" data-v="tracker">Open today\'s matches</button></div>';
  h += '<div class="dlg-sec"><h3>2 · Paste the results</h3><span class="dlg-note">One match per line, like: MS Gladiators Bhasura v Samurais Dhanujaya: 17-15. Other lines are ignored.</span><textarea id="wlimpt" rows="9" style="width:100%;font:600 14px/1.5 Poppins,sans-serif;padding:12px;border-radius:14px;border:1px solid var(--edge,#2a2a48);background:var(--bg,#0b0b16);color:#fff">' + esc(IMP.text) + '</textarea><button type="button" class="btn" data-act="wlimpcheck">Check results</button></div>';
  if (IMP.rows) {
    var P = IMP.plan, tot = {};
    IMP.rows.forEach(function (r) { if (r.ok) { tot[r.ok.a] = (tot[r.ok.a] || 0) + r.ok.pts[0]; tot[r.ok.b] = (tot[r.ok.b] || 0) + r.ok.pts[1]; } });
    h += '<div class="dlg-sec"><h3>3 · Check<small>' + P.n + " ready" + (P.bad ? " · " + P.bad + " to fix" : "") + "</small></h3>";
    if (P.cleared) h += '<span class="dlg-note">Also takes ' + P.cleared + " unplayed matches off today\'s list for " + esc(dLabel(d)) + ".</span>";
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
function view(vid) { return vid === "desk" ? deskView() : vid === "courts" || vid === "tracker" ? trackerView() : vid === "board" ? boardView() : vid === "paste" ? impView() : tablesView(); }
WL.view = view; WL.deskCard = deskCard; WL.deskView = deskView; WL.tablesView = tablesView; WL.tablesBody = tablesOnly; WL.dayCard = dayCard; WL.pastDays = pastDays; WL.dayReport = dayReport; WL.playerBody = playerBody; WL.playerSum = playerSum; WL.teamBody = teamBody; WL.limitsSheet = limitsSheet; WL.potd = potd; WL.dayTopCount = dayTopCount;
ACT.wllimits = function (v) { limitsSheet(v); };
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
