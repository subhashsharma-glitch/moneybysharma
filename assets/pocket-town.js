/* Pocket Town – Kids Corner. Vanilla JS, no third-party requests.
   Progress is stored only in localStorage under mbs-pocket-town-v1.
   No names or free text are stored. */
(function () {
  "use strict";
  var KEY = "mbs-pocket-town-v1";
  var dataEl = document.getElementById("pt-data");
  var root = document.getElementById("pt-app");
  if (!dataEl || !root) return;
  var DATA;
  try { DATA = JSON.parse(dataEl.textContent); }
  catch (err) { return; }

  var COINS = [
    { p: 1, label: "1p", kind: "copper" },
    { p: 2, label: "2p", kind: "copper" },
    { p: 5, label: "5p", kind: "silver" },
    { p: 10, label: "10p", kind: "silver" },
    { p: 20, label: "20p", kind: "silver" },
    { p: 50, label: "50p", kind: "silver" },
    { p: 100, label: "£1", kind: "gold" },
    { p: 200, label: "£2", kind: "gold" },
    { p: 500, label: "£5", kind: "note" },
    { p: 1000, label: "£10", kind: "note" },
    { p: 2000, label: "£20", kind: "note" }
  ];
  var TRAY_MAX = { 1: 200, 2: 1000, 3: 2000 };
  var FEWEST = [2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
  var COUNT_KEYS = [
    "visits", "changeCorrect", "payCorrect", "fewestCorrect", "goalsReached",
    "keptSaving", "plansCompared", "needFinished", "needUnderBudget",
    "coveredOthersNeed", "tillLevelsDone", "piggyHillGamesPlayed",
    "playedSave", "playedNeed", "tillL1", "tillL2", "tillL3",
    "rushFinished", "rushQuickTrick", "mysterySolved", "mysterySecondWay",
    "tricksSpotted", "wiseChoices",
    "stallFinished", "stallProfit", "stallFairTest", "partyPlanned", "partyTwistSolved"
  ];
  var AVATAR_IDS = (DATA.avatars || []).map(function (a) { return a.id; });
  var BADGE_IDS = (DATA.badges || []).map(function (b) { return b.id; });
  var DEFAULT_AVATAR = AVATAR_IDS[0] || "fox";

  var state = loadState();
  var session = { startedAt: Date.now() };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmt(p) {
    p = Math.round(Number(p) || 0);
    var sign = p < 0 ? "−" : "";
    p = Math.abs(p);
    if (p < 100) return sign + p + "p";
    var pounds = Math.floor(p / 100);
    var pence = p % 100;
    if (pence === 0) return sign + "£" + pounds;
    return sign + "£" + pounds + "." + String(pence).padStart(2, "0");
  }
  function copy(path, fallback) {
    var cur = DATA, i, parts = path.split(".");
    for (i = 0; i < parts.length; i++) {
      if (cur == null) return fallback;
      cur = cur[parts[i]];
    }
    return cur == null || cur === "" ? fallback : cur;
  }
  function fill(s, vars) {
    return String(s == null ? "" : s).replace(/\{(\w+)\}/g, function (_, k) {
      return vars && vars[k] != null ? String(vars[k]) : "";
    });
  }
  function clampLevel(n) {
    n = parseInt(n, 10);
    if (n === 2 || n === 3) return n;
    return 1;
  }
  function num(n) {
    n = parseInt(n, 10);
    return isFinite(n) && n > 0 ? Math.min(n, 9999) : 0;
  }
  function emptyCounts() {
    var c = {}, i;
    for (i = 0; i < COUNT_KEYS.length; i++) c[COUNT_KEYS[i]] = 0;
    return c;
  }
  function sanitizeProfile(p) {
    p = p || {};
    var levels = p.levels || {};
    var counts = p.counts || {};
    var out = emptyCounts();
    COUNT_KEYS.forEach(function (k) { out[k] = num(counts[k]); });
    return {
      avatar: AVATAR_IDS.indexOf(p.avatar) >= 0 ? p.avatar : DEFAULT_AVATAR,
      levels: {
        till: clampLevel(levels.till),
        save: clampLevel(levels.save),
        need: clampLevel(levels.need),
        rush: clampLevel(levels.rush),
        mystery: clampLevel(levels.mystery),
        trick: clampLevel(levels.trick),
        stall: clampLevel(levels.stall),
        party: clampLevel(levels.party)
      },
      badges: Array.isArray(p.badges) ? p.badges.filter(function (id) { return BADGE_IDS.indexOf(id) >= 0; }).slice(0, 40) : [],
      counts: out
    };
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return { v: 1, active: 0, profiles: [] };
      var s = JSON.parse(raw);
      if (!s || s.v !== 1 || !Array.isArray(s.profiles)) return { v: 1, active: 0, profiles: [] };
      var profiles = s.profiles.slice(0, 4).map(sanitizeProfile);
      var active = parseInt(s.active, 10);
      if (!isFinite(active) || active < 0 || active >= profiles.length) active = 0;
      return { v: 1, active: active, profiles: profiles };
    } catch (e) {
      return { v: 1, active: 0, profiles: [] };
    }
  }
  function writeState() {
    if (!state.profiles.length) {
      localStorage.removeItem(KEY);
      return;
    }
    localStorage.setItem(KEY, JSON.stringify({
      v: 1,
      active: state.active || 0,
      profiles: state.profiles
    }));
  }
  function emptyProfile(avatar) {
    return sanitizeProfile({ avatar: avatar || DEFAULT_AVATAR });
  }
  function current() {
    if (!state.profiles.length) return null;
    return state.profiles[state.active] || state.profiles[0];
  }
  function ensureProfile() {
    if (!state.profiles.length) {
      state.profiles.push(emptyProfile(DEFAULT_AVATAR));
      state.active = 0;
      writeState();
    }
    return current();
  }
  function awardBadges(p) {
    (DATA.badges || []).forEach(function (b) {
      if (p.badges.indexOf(b.id) < 0 && (p.counts[b.countKey] || 0) >= b.need) {
        p.badges.push(b.id);
      }
    });
  }
  function bumpCount(key, by) {
    var p = ensureProfile();
    p.counts[key] = (p.counts[key] || 0) + (by || 1);
    if (key === "playedSave" || key === "playedNeed") {
      p.counts.piggyHillGamesPlayed = (p.counts.playedSave ? 1 : 0) + (p.counts.playedNeed ? 1 : 0);
    }
    awardBadges(p);
    writeState();
  }
  function setFlag(key) {
    var p = ensureProfile();
    if (p.counts[key]) return;
    p.counts[key] = 1;
    if (key === "playedSave" || key === "playedNeed") {
      p.counts.piggyHillGamesPlayed = (p.counts.playedSave ? 1 : 0) + (p.counts.playedNeed ? 1 : 0);
    }
    if (key === "tillL1" || key === "tillL2" || key === "tillL3") {
      p.counts.tillLevelsDone = (p.counts.tillL1 ? 1 : 0) + (p.counts.tillL2 ? 1 : 0) + (p.counts.tillL3 ? 1 : 0);
    }
    awardBadges(p);
    writeState();
  }
  function setLevelTried(game, level) {
    var p = ensureProfile();
    p.levels[game] = Math.max(p.levels[game] || 1, clampLevel(level));
    writeState();
  }
  function markVisit() {
    if (!current()) return;
    if (!(current().counts.visits)) bumpCount("visits", 1);
  }

  function piggySvg(size) {
    size = size || 80;
    return '<svg class="pt-piggy" width="' + size + '" height="' + size + '" viewBox="0 0 96 96" aria-hidden="true" focusable="false">' +
      '<ellipse cx="48" cy="62" rx="30" ry="22" fill="#f4c6b5" stroke="#0f4c45" stroke-width="2.5"/>' +
      '<ellipse cx="26" cy="26" rx="10" ry="12" fill="#f4c6b5" stroke="#0f4c45" stroke-width="2.5"/>' +
      '<ellipse cx="70" cy="26" rx="10" ry="12" fill="#f4c6b5" stroke="#0f4c45" stroke-width="2.5"/>' +
      '<ellipse cx="26" cy="28" rx="5" ry="6" fill="#e89a8a"/>' +
      '<ellipse cx="70" cy="28" rx="5" ry="6" fill="#e89a8a"/>' +
      '<circle cx="48" cy="42" r="24" fill="#f4c6b5" stroke="#0f4c45" stroke-width="2.5"/>' +
      '<ellipse cx="48" cy="50" rx="11" ry="8" fill="#d9822b" stroke="#0f4c45" stroke-width="1.8"/>' +
      '<circle cx="44" cy="50" r="1.8" fill="#1e1206"/>' +
      '<circle cx="52" cy="50" r="1.8" fill="#1e1206"/>' +
      '<circle cx="39" cy="38" r="2.5" fill="#0f4c45"/>' +
      '<circle cx="57" cy="38" r="2.5" fill="#0f4c45"/>' +
      '<path d="M40 60q8 7 16 0" fill="none" stroke="#0f4c45" stroke-width="1.8" stroke-linecap="round"/>' +
      '</svg>';
  }
  function avatarSvg(id, size) {
    size = size || 56;
    var body = {
      fox: '<ellipse cx="48" cy="64" rx="26" ry="18" fill="#d9822b" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="48" cy="46" r="20" fill="#d9822b" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M28 40L18 18l22 14zM68 40L78 18 56 32z" fill="#d9822b" stroke="#0f4c45" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="40" cy="44" r="2.4" fill="#0f4c45"/><circle cx="56" cy="44" r="2.4" fill="#0f4c45"/>' +
        '<ellipse cx="48" cy="54" rx="7" ry="5" fill="#f4c6b5"/>',
      owl: '<ellipse cx="48" cy="56" rx="26" ry="28" fill="#e7f2ef" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="36" cy="44" r="10" fill="#fff" stroke="#0f4c45" stroke-width="2"/>' +
        '<circle cx="60" cy="44" r="10" fill="#fff" stroke="#0f4c45" stroke-width="2"/>' +
        '<circle cx="36" cy="44" r="3" fill="#0f4c45"/><circle cx="60" cy="44" r="3" fill="#0f4c45"/>' +
        '<path d="M44 58l4 8 4-8z" fill="#d9822b"/>',
      hedgehog: '<ellipse cx="48" cy="58" rx="30" ry="22" fill="#d9822b" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M22 50l8-22 10 16 10-20 10 20 10-16 8 22" fill="none" stroke="#0f4c45" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="36" cy="62" r="2.2" fill="#0f4c45"/><ellipse cx="28" cy="66" rx="6" ry="4" fill="#f4c6b5"/>',
      robin: '<ellipse cx="50" cy="58" rx="24" ry="18" fill="#6b4a2b" stroke="#0f4c45" stroke-width="3"/>' +
        '<ellipse cx="42" cy="60" rx="12" ry="10" fill="#c44b2b"/>' +
        '<circle cx="58" cy="44" r="12" fill="#6b4a2b" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="62" cy="42" r="2.2" fill="#0f4c45"/>' +
        '<path d="M70 44l10 2-10 3z" fill="#d9822b"/>',
      otter: '<ellipse cx="50" cy="60" rx="28" ry="16" fill="#8a5a38" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="28" cy="50" r="14" fill="#8a5a38" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="24" cy="46" r="2.2" fill="#0f4c45"/>' +
        '<path d="M16 54h10" stroke="#0f4c45" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M78 62q8 10 4 18" fill="none" stroke="#0f4c45" stroke-width="3" stroke-linecap="round"/>',
      badger: '<ellipse cx="48" cy="62" rx="28" ry="18" fill="#3a3a3a" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="48" cy="44" r="18" fill="#ece6d8" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M48 26v36" stroke="#3a3a3a" stroke-width="10"/>' +
        '<circle cx="38" cy="44" r="2.2" fill="#0f4c45"/><circle cx="58" cy="44" r="2.2" fill="#0f4c45"/>',
      squirrel: '<ellipse cx="46" cy="62" rx="20" ry="16" fill="#d9822b" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="40" cy="46" r="14" fill="#d9822b" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M58 62q22-8 18-32q-18 8-20 28" fill="#c47322" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="36" cy="44" r="2.2" fill="#0f4c45"/>',
      frog: '<ellipse cx="48" cy="62" rx="28" ry="16" fill="#5a9a4a" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="34" cy="42" r="10" fill="#5a9a4a" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="62" cy="42" r="10" fill="#5a9a4a" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="34" cy="42" r="3" fill="#0f4c45"/><circle cx="62" cy="42" r="3" fill="#0f4c45"/>' +
        '<path d="M40 62q8 6 16 0" fill="none" stroke="#0f4c45" stroke-width="2"/>',
      tortoise: '<ellipse cx="48" cy="58" rx="28" ry="20" fill="#6b8f3a" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M32 50h32M48 42v28M36 44l24 24M60 44L36 68" stroke="#0f4c45" stroke-width="2"/>' +
        '<circle cx="22" cy="60" r="8" fill="#c6d97a" stroke="#0f4c45" stroke-width="2"/>' +
        '<circle cx="20" cy="58" r="1.6" fill="#0f4c45"/>',
      ladybird: '<ellipse cx="48" cy="56" rx="24" ry="22" fill="#c44b2b" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M48 34v44" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="48" cy="30" r="8" fill="#1e1206"/>' +
        '<circle cx="38" cy="52" r="4" fill="#1e1206"/><circle cx="58" cy="52" r="4" fill="#1e1206"/>' +
        '<circle cx="36" cy="66" r="3.2" fill="#1e1206"/><circle cx="60" cy="66" r="3.2" fill="#1e1206"/>',
      acorn: '<path d="M28 44h40c0 28-10 40-20 40s-20-12-20-40z" fill="#d9822b" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M24 40q24-24 48 0v8H24z" fill="#6b4a2b" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M48 20v10" stroke="#0f4c45" stroke-width="3" stroke-linecap="round"/>',
      kite: '<path d="M48 12L80 48 48 84 16 48z" fill="#d9822b" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M16 48h64M48 12v72" stroke="#0f4c45" stroke-width="2"/>' +
        '<path d="M48 84l-6 10 10 2-6 8" fill="none" stroke="#0f4c45" stroke-width="2" stroke-linecap="round"/>',
      lantern: '<rect x="34" y="28" width="28" height="40" rx="4" fill="#f7e27a" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M34 28h28M34 68h28" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M48 16v12M40 16h16" stroke="#0f4c45" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="40" y="68" width="16" height="8" fill="#0f4c45"/>',
      compass: '<circle cx="48" cy="50" r="26" fill="#e7f2ef" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M48 28l8 22-8 22-8-22z" fill="#d9822b" stroke="#0f4c45" stroke-width="2"/>' +
        '<circle cx="48" cy="50" r="4" fill="#0f4c45"/>'
    };
    return '<svg class="pt-av-svg" width="' + size + '" height="' + size + '" viewBox="0 0 96 96" aria-hidden="true" focusable="false">' +
      (body[id] || body.fox) + "</svg>";
  }

  function mapArt() {
    return '<svg class="pt-map-art" viewBox="0 0 800 500" role="img" aria-label="An illustrated map of Pocket Town">' +
      '<rect width="800" height="500" fill="#dceee9"/>' +
      '<rect y="210" width="800" height="290" fill="#c8df9a"/>' +
      '<path d="M0 230c80-40 140-70 240-40 90 26 120 10 200-20 90-34 160-10 230 20 60 26 90 8 130-10v40H0z" fill="#b7d48a"/>' +
      '<ellipse cx="640" cy="130" rx="150" ry="80" fill="#9ec96f" stroke="#0f4c45" stroke-width="2"/>' +
      '<path d="M80 500C140 300 220 280 300 360c70 70 160 20 220-10 80-40 160 10 280 70v80H80z" fill="#e8d9a8" stroke="#0f4c45" stroke-width="3"/>' +
      '<circle cx="120" cy="80" r="28" fill="#f7e27a"/>' +
      '<ellipse cx="200" cy="200" rx="26" ry="36" fill="#3d7a4a"/>' +
      '<rect x="188" y="228" width="24" height="22" fill="#6b4226"/>' +
      '<ellipse cx="520" cy="200" rx="22" ry="32" fill="#3d7a4a"/>' +
      '<rect x="510" y="224" width="20" height="18" fill="#6b4226"/>' +
      '<g transform="translate(40,250)">' +
      '<rect x="8" y="40" width="150" height="100" rx="4" fill="#fff" stroke="#0f4c45" stroke-width="3"/>' +
      '<path d="M0 48h166l-12-36H12z" fill="#d9822b" stroke="#0f4c45" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="28" y="70" width="44" height="36" fill="#e7f2ef" stroke="#0f4c45" stroke-width="2"/>' +
      '<rect x="88" y="70" width="44" height="70" fill="#0f4c45"/>' +
      '<circle cx="124" cy="108" r="4" fill="#d9822b"/>' +
      '</g>' +
      '<g transform="translate(330,250)">' +
      '<circle cx="70" cy="70" r="48" fill="#b8d4cf" stroke="#0f4c45" stroke-width="3"/>' +
      '<circle cx="70" cy="70" r="22" fill="#e7f2ef" stroke="#0f4c45" stroke-width="2"/>' +
      '<rect x="64" y="30" width="12" height="40" fill="#0f4c45"/>' +
      '<ellipse cx="70" cy="28" rx="14" ry="8" fill="#7eb6ad"/>' +
      '</g>' +
      '<g transform="translate(590,300)">' +
      '<rect x="0" y="20" width="140" height="90" rx="6" fill="#e7f2ef" stroke="#0f4c45" stroke-width="3"/>' +
      '<rect x="20" y="0" width="24" height="30" fill="#0f4c45"/>' +
      '<rect x="18" y="40" width="44" height="28" fill="#fff" stroke="#0f4c45" stroke-width="2"/>' +
      '<circle cx="100" cy="56" r="16" fill="#fff" stroke="#0f4c45" stroke-width="2"/>' +
      '<path d="M92 56h16M100 48v16" stroke="#0f4c45" stroke-width="2"/>' +
      '</g>' +
      '<g transform="translate(150,360)">' +
      '<rect x="70" y="20" width="10" height="70" fill="#0f4c45"/>' +
      '<circle cx="75" cy="16" r="14" fill="#f7e27a" stroke="#0f4c45" stroke-width="2"/>' +
      '<path d="M20 90h80" stroke="#0f4c45" stroke-width="4" stroke-linecap="round"/>' +
      '</g>' +
      '<g transform="translate(600,70) scale(0.7)">' +
      '<ellipse cx="48" cy="62" rx="30" ry="22" fill="#f4c6b5" stroke="#0f4c45" stroke-width="3"/>' +
      '<circle cx="48" cy="42" r="24" fill="#f4c6b5" stroke="#0f4c45" stroke-width="3"/>' +
      '<ellipse cx="48" cy="50" rx="11" ry="8" fill="#d9822b"/>' +
      '<circle cx="39" cy="38" r="2.5" fill="#0f4c45"/><circle cx="57" cy="38" r="2.5" fill="#0f4c45"/>' +
      '</g>' +
      '</svg>';
  }

  function hintFor(view) {
    if (view === "till" && session.till) {
      var r = tillRound();
      if (r && r.hint) return r.hint;
    }
    if (view === "need" && session.need && session.need.selected) {
      var card = needCardById(session.need.selected);
      if (card && card.hint) return card.hint;
    }
    if (view === "map") return copy("hints.map", "");
    if (view === "avatar") return copy("hints.avatar", "");
    if (view === "badges") return copy("hints.badges", "");
    if (DATA.hints && DATA.hints[view]) return DATA.hints[view];
    if (view === "number-lab" || view === "soon-lab") return zoneWelcome("number-lab");
    if (view === "detective-lane" || view === "soon-detective") return zoneWelcome("detective-lane");
    if (view === "market-square" || view === "soon-market") return copy("hints.market-square", zoneWelcome("market-square"));
    if (view.indexOf("soon") === 0) return copy("hints.soon", copy("copy.comingSoon", ""));
    if (view === "shop" || view === "hill") return copy("hints.map", "");
    return copy("hints.map", "");
  }

  function parseView() {
    var h = (location.hash || "#map").replace(/^#\/?/, "");
    if (!h) h = "map";
    return h;
  }
  function go(view) {
    var next = "#" + view;
    if (location.hash !== next) location.hash = view;
    else render();
  }

  function btn(cls, action, label, extra) {
    return '<button type="button" class="pt-btn ' + (cls || "") + '" data-go="' + esc(action) + '"' +
      (extra || "") + ">" + label + "</button>";
  }
  function toolbar(view) {
    var p = current();
    var av = p ? avatarSvg(p.avatar, 28) : "";
    var bits = [
      btn("pt-btn-ghost", "map", esc(copy("copy.backToMap", "Back to the map"))),
      btn("", "avatar", av + " " + (p ? esc(avatarLabel(p.avatar)) : esc(copy("copy.avatarTitle", "Pick a character")))),
      btn("", "badges", esc(copy("copy.badgesTitle", "Badge shelf"))),
      '<a class="pt-btn pt-btn-ghost" href="../pocket-town/parent.html">' + esc(copy("copy.grownUps", "For grown-ups")) + "</a>",
      '<button type="button" class="pt-btn pt-btn-orange" data-act="reset" id="pt-reset">' + esc(copy("copy.resetLabel", "Reset")) + "</button>"
    ];
    if (view === "map") bits.shift();
    return '<div class="pt-bar" role="toolbar" aria-label="Pocket Town">' + bits.join("") + "</div>";
  }
  function avatarLabel(id) {
    var a = (DATA.avatars || []).filter(function (x) { return x.id === id; })[0];
    return a ? a.label : id;
  }
  function guide(view) {
    return '<div class="pt-guide"><div>' + piggySvg(80) + '</div><div class="pt-bubble">' +
      '<span class="pt-who">Pocket</span><p>' + esc(hintFor(view)) + "</p></div></div>";
  }
  function breakBanner() {
    if (session.breakDismissed) return "";
    if (!session.startedAt || (Date.now() - session.startedAt) < 10 * 60 * 1000) return "";
    return '<div class="pt-break" role="status"><p>Time for a break?</p>' +
      '<button type="button" class="pt-btn" data-act="dismiss-break">OK</button></div>';
  }
  function live(msg) {
    return '<div class="pt-live" id="pt-live" aria-live="polite">' + esc(msg || "") + "</div>";
  }

  function render() {
    var keepKey = ptFocusKey();
    renderInner();
    if (keepKey && (!document.activeElement || document.activeElement === document.body)) {
      var again = root.querySelector(keepKey);
      if (again && !again.disabled) { try { again.focus({ preventScroll: true }); } catch (e) { again.focus(); } }
    }
  }
  function renderInner() {
    var view = parseView();
    if (view !== "rush") stopRushTimer();
    if (view === "map") markVisit();
    var inner = "";
    if (view === "avatar") inner = viewAvatar();
    else if (view === "badges") inner = viewBadges();
    else if (view === "till") inner = viewTill();
    else if (view === "save") inner = viewSave();
    else if (view === "need") inner = viewNeed();
    else if (view === "rush") inner = viewRush();
    else if (view === "mystery") inner = viewMystery();
    else if (view === "trick") inner = viewTrick();
    else if (view === "stall") inner = viewStall();
    else if (view === "party") inner = viewParty();
    else if (view === "shop") inner = viewZone("corner-shop");
    else if (view === "hill") inner = viewZone("piggy-hill");
    else if (view === "number-lab" || view === "soon-lab") inner = viewZone("number-lab");
    else if (view === "detective-lane" || view === "soon-detective") inner = viewZone("detective-lane");
    else if (view === "soon-market" || view === "market-square") inner = viewZone("market-square");
    else inner = viewMap();
    root.innerHTML = guide(view) + toolbar(view) + breakBanner() + live() + inner;
    var heading = root.querySelector("h2, h1");
    if (heading) heading.setAttribute("tabindex", "-1");
    if (heading && session.focusHeading) {
      heading.focus();
      session.focusHeading = false;
    }
  }

  function zoneWelcome(id) {
    var z = zoneById(id);
    return (z && z.blurb) || copy("hints.map", "");
  }
  function zoneById(id) {
    return (DATA.zones || []).filter(function (z) { return z.id === id; })[0];
  }
  function viewMap() {
    var zones = DATA.zones || [];
    var items = zones.map(function (z) {
      var soon = !z.games || !z.games.length;
      var target = z.id === "corner-shop" ? "shop" : z.id === "piggy-hill" ? "hill" :
        z.id === "number-lab" ? "number-lab" : z.id === "detective-lane" ? "detective-lane" :
        z.id === "market-square" ? "market-square" : "map";
      return '<li><button type="button" class="pt-zone pt-z-' + esc(z.id) + (soon ? " is-soon" : "") +
        '" data-go="' + target + '">' + esc(z.name) +
        (soon ? "<span>" + esc(copy("copy.comingSoon", "Coming soon")) + "</span>" : "<span>" + esc(z.blurb) + "</span>") +
        "</button></li>";
    }).join("");
    var g = DATA.galleryLink || {};
    var off = '<div class="pt-offmap pt-agecard"><span class="pt-agecard-ic" aria-hidden="true">\uD83D\uDD8D\uFE0F</span><div class="pt-agecard-tx"><strong>' +
      esc(g.label || copy("copy.galleryLink", "Ages 7 to 11")) + "</strong>" + (g.blurb ? "<span>" + esc(g.blurb) + "</span>" : "") +
      '</div><a class="pt-btn pt-btn-orange" href="' + esc(g.href || "../ages-7-11/") + '">Open the ages 7 to 11 page</a></div>';
    /* H1 and the welcome paragraph live in the page hero only. Do not repeat them here. */
    return '<div class="pt-map-wrap">' + mapArt() +
      '<ul class="pt-map-zones">' + items + "</ul></div>" + off;
  }
  function viewZone(id) {
    var z = zoneById(id) || { name: id, games: [], blurb: "" };
    var games = (z.games || []).map(function (gid) {
      var g = DATA.games[gid] || { title: gid };
      return btn("pt-btn-teal", gid, esc(g.title));
    }).join("");
    return '<div class="pt-panel"><h2 class="pt-h">' + esc(z.name) + "</h2>" +
      "<p>" + esc(z.blurb) + "</p><div class=\"pt-bar\">" + games + "</div></div>";
  }
  function viewSoon(id) {
    var z = zoneById(id) || { name: id, blurb: "" };
    return '<div class="pt-panel"><h2 class="pt-h">' + esc(z.name) + "</h2>" +
      "<p>" + esc(copy("copy.comingSoon", "Coming soon")) + "</p>" +
      (z.blurb ? "<p>" + esc(z.blurb) + "</p>" : "") +
      '<div class="pt-bar">' + btn("pt-btn-teal", "map", esc(copy("copy.backToMap", "Back to the map"))) + "</div></div>";
  }

  function viewAvatar() {
    var p = current();
    var avatars = (DATA.avatars || []).map(function (a) {
      var on = p && p.avatar === a.id ? " is-on" : "";
      return '<button type="button" class="pt-btn pt-av-btn' + on + '" data-act="pick-avatar" data-id="' + esc(a.id) + '">' +
        avatarSvg(a.id, 56) + "<span>" + esc(a.label) + "</span></button>";
    }).join("");
    var switches = "";
    if (state.profiles.length) {
      switches = '<p class="pt-sub">' + esc(copy("copy.switchProfile", "Switch character")) + "</p>" +
        '<div class="pt-profiles">' + state.profiles.map(function (pr, i) {
          var on = i === state.active ? " pt-btn-teal" : "";
          return '<button type="button" class="pt-btn' + on + '" data-act="switch" data-i="' + i + '">' +
            avatarSvg(pr.avatar, 28) + " " + esc(avatarLabel(pr.avatar)) + "</button>";
        }).join("") + "</div>";
    }
    var add = state.profiles.length < 4
      ? btn("", "avatar", esc(copy("copy.addProfile", "Add a character")), ' data-act="add-profile"')
      : "";
    return '<div class="pt-panel"><h2 class="pt-h">' + esc(copy("copy.avatarTitle", "Pick a character")) + "</h2>" +
      "<p>" + esc(copy("copy.avatarIntro", "")) + "</p>" +
      '<div class="pt-avs">' + avatars + "</div>" + switches +
      '<div class="pt-bar">' + add +
      '<button type="button" class="pt-btn pt-btn-orange" data-act="reset" id="pt-reset-shelf">' +
      esc(copy("copy.resetLabel", "Reset")) + "</button></div></div>";
  }
  function viewBadges() {
    var p = current();
    var have = p ? p.badges : [];
    var items = (DATA.badges || []).map(function (b) {
      var got = have.indexOf(b.id) >= 0;
      var count = p && p.counts ? (p.counts[b.countKey] || 0) : 0;
      return '<div class="pt-badge' + (got ? " is-got" : "") + '"><div class="pt-badge-mark" aria-hidden="true">' +
        (got ? "✓" : "–") + "</div><div><h3 class=\"pt-h\" style=\"margin:0 0 .2rem\">" + esc(b.name) + "</h3>" +
        "<p>" + esc(b.how) + "</p>" +
        "<p class=\"pt-sub\">" + (got ? "" : count + " / " + b.need) + "</p></div></div>";
    }).join("");
    return '<div class="pt-panel"><h2 class="pt-h">' + esc(copy("copy.badgesTitle", "Badge shelf")) + "</h2>" +
      "<p>" + esc(copy("copy.badgesIntro", "")) + "</p>" +
      '<div class="pt-badges">' + items + "</div>" +
      '<div class="pt-bar"><button type="button" class="pt-btn pt-btn-orange" data-act="reset" id="pt-reset-shelf">' +
      esc(copy("copy.resetLabel", "Reset")) + "</button></div></div>";
  }

  function levelPicker(game, currentLevel) {
    var g = DATA.games[game];
    var bits = [1, 2, 3].map(function (n) {
      var lv = g.levels[String(n)] || {};
      var on = Number(currentLevel) === n ? " pt-btn-teal" : "";
      return '<button type="button" class="pt-btn' + on + '" data-act="level" data-n="' + n + '">' +
        esc(lv.label || copy("copy.levels." + n, String(n))) + "</button>";
    }).join("");
    return '<p class="pt-sub">' + esc(copy("copy.levelPicker", "Choose a level")) + "</p>" +
      '<div class="pt-levels">' + bits + "</div>";
  }

  /* ---------- Till ---------- */
  function startTill(level) {
    level = clampLevel(level || (current() && current().levels.till) || 1);
    session.till = { level: level, round: 0, tray: [], feedback: null, done: {} };
    setLevelTried("till", level);
  }
  function tillRound() {
    var g = DATA.games.till;
    var lv = g.levels[String(session.till.level)];
    var rounds = lv.rounds || [];
    return rounds[session.till.round % rounds.length];
  }
  function tillTarget(r) {
    var items = r.items || [];
    var total = items.reduce(function (s, it) { return s + it.pence; }, 0);
    if (r.mode === "change") return r.tendered - total;
    return total;
  }
  function traySum(tray) {
    return tray.reduce(function (s, c) { return s + c.p * c.n; }, 0);
  }
  function fewestCount(pence, level) {
    var max = TRAY_MAX[level] || 2000;
    var n = 0, i, p = pence;
    for (i = 0; i < FEWEST.length; i++) {
      if (FEWEST[i] > max) continue;
      n += Math.floor(p / FEWEST[i]);
      p = p % FEWEST[i];
    }
    return n;
  }
  function trayCount(tray) {
    return tray.reduce(function (s, c) { return s + c.n; }, 0);
  }
  function coinButtons(level) {
    var max = TRAY_MAX[level] || 200;
    return '<div class="pt-coins" role="group" aria-label="Coins and notes">' +
      COINS.filter(function (c) { return c.p <= max; }).map(function (c) {
        var kind = c.kind === "note" ? "note pt-coin-note is-note" : c.kind;
        return '<button type="button" class="pt-coin pt-coin-' + kind + '" draggable="true" data-act="add-coin" data-p="' + c.p + '">' +
          esc(c.label) + "</button>";
      }).join("") + "</div>";
  }

  function binIcon() {
    return '<svg class="pt-bin" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path fill="none" stroke="#0f4c45" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
      'd="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13M10 11v6M14 11v6"/></svg>';
  }

  function trayHtml(tray) {
    var items = tray.map(function (c, i) {
      return "<li><button type=\"button\" class=\"pt-btn pt-takeout\" data-act=\"remove-coin\" data-i=\"" + i + "\" aria-label=\"Take out: " + esc(c.label) + "\">" +
        "<span>" + esc(c.label) + (c.n > 1 ? " × " + c.n : "") + "</span>" + binIcon() + "</button></li>";
    }).join("");
    return '<div class="pt-tray" data-drop="tray" tabindex="0" aria-label="Your till tray. Drop coins here, or use the coin buttons.">' +
      (items ? "<ul>" + items + "</ul>" : "<p>" + esc(copy("games.till.intro", "")) + "</p>") +
      "</div>";
  }
  function viewTill() {
    if (!session.till) startTill();
    var g = DATA.games.till;
    var t = session.till;
    var lv = g.levels[String(t.level)] || {};
    var r = tillRound();
    var items = r.items || [];
    var total = items.reduce(function (s, it) { return s + it.pence; }, 0);
    var target = tillTarget(r);
    var prompt;
    if (r.mode === "change") {
      prompt = items.map(function (it) { return it.name + " (" + fmt(it.pence) + ")"; }).join(", ") +
        " comes to " + fmt(total) + ". The customer paid " + fmt(r.tendered) + ".";
    } else {
      prompt = items.map(function (it) { return it.name + " (" + fmt(it.pence) + ")"; }).join(", ") +
        " comes to " + fmt(total) + ".";
    }
    var paid = traySum(t.tray);
    var fb = "";
    if (t.feedback) {
      fb = '<div class="pt-fb ' + (t.feedback.ok ? "is-ok" : "is-fix") + '" id="pt-feedback"><p>' +
        esc(t.feedback.msg) + "</p></div>";
    }
    var hint = r.hint ? '<div class="pt-hint"><p>' + esc(r.hint) + "</p></div>" : "";
    return '<div class="pt-panel"><h2 class="pt-h">' + esc(g.title) + "</h2>" +
      "<p>" + esc(g.intro) + "</p>" +
      "<p>" + esc(copy("copy.madeUpPrices", "")) + "</p>" +
      levelPicker("till", t.level) +
      "<p>" + esc(lv.blurb || "") + "</p>" +
      '<div class="pt-basket"><p><strong>' + esc(prompt) + "</strong></p></div>" +
      hint +
      coinButtons(t.level) + trayHtml(t.tray) +
      '<p class="pt-sum">' + esc(g.youPaid) + " " + fmt(paid) + "</p>" + fb +
      '<div class="pt-bar">' +
      '<button type="button" class="pt-btn pt-btn-teal" data-act="check-till">' + esc(g.check || "Check") + "</button>" +
      '<button type="button" class="pt-btn" data-act="clear-till">' + esc(g.clear || "Clear") + "</button>" +
      (t.feedback && t.feedback.ok ? '<button type="button" class="pt-btn pt-btn-orange" data-act="next-till">' + esc(g.next || "Next") + "</button>" : "") +
      "</div></div>";
  }
  function checkTill() {
    var t = session.till, r = tillRound(), g = DATA.games.till;
    var target = tillTarget(r);
    var paid = traySum(t.tray);
    var amountOk = paid === target;
    var fewestOk = !r.fewest || trayCount(t.tray) <= fewestCount(target, t.level);
    var ok = amountOk && fewestOk;
    var msg;
    if (!amountOk) {
      msg = fill(g.feedbackWrong, { counted: fmt(paid), target: fmt(target) });
    } else if (r.fewest && !fewestOk) {
      msg = g.feedbackFewestNo;
    } else if (r.fewest) {
      msg = g.feedbackFewestYes;
    } else {
      msg = g.feedbackRight;
    }
    t.feedback = { ok: ok, msg: msg };
    if (ok) {
      if (r.mode === "change") bumpCount("changeCorrect", 1);
      if (r.mode === "pay") bumpCount("payCorrect", 1);
      if (r.fewest) bumpCount("fewestCorrect", 1);
      t.done[t.round] = true;
      var rounds = (g.levels[String(t.level)].rounds || []).length;
      var all = true, i;
      for (i = 0; i < rounds; i++) if (!t.done[i]) all = false;
      if (all) setFlag("tillL" + t.level);
    }
    render();
    var liveEl = document.getElementById("pt-live");
    if (liveEl) liveEl.textContent = msg;
    var fb = document.getElementById("pt-feedback");
    if (fb) { fb.setAttribute("tabindex", "-1"); fb.focus(); }
  }

  /* ---------- Save-Up ---------- */
  function goalsFor(level) {
    var g = DATA.games.save;
    var lv = g.levels[String(level)] || {};
    var byId = {};
    (g.goals || []).forEach(function (goal) { byId[goal.id] = goal; });
    var ids = lv.goalIds;
    var list;
    if (ids && ids.length) {
      list = ids.map(function (id) { return byId[id]; }).filter(Boolean);
    } else {
      list = (g.goals || []).slice();
    }
    if (lv.maxGoalPence) list = list.filter(function (goal) { return goal.pence <= lv.maxGoalPence; });
    return list;
  }
  function startSave(level) {
    level = clampLevel(level || (current() && current().levels.save) || 1);
    var goals = goalsFor(level);
    var lv = DATA.games.save.levels[String(level)] || {};
    var opts = lv.weeklyOptions || [100, 200];
    session.save = {
      level: level,
      goalId: goals[0] && goals[0].id,
      goalPence: goals[0] && goals[0].pence,
      weekly: opts[0],
      week: 0,
      saved: 0,
      savedB: 0,
      history: [0],
      historyB: [0],
      event: null,
      eventFeedback: null,
      seenEvents: [],
      reached: false,
      reachedB: false,
      planPick: null
    };
    setLevelTried("save", level);
  }
  function saveGoal() {
    var id = session.save.goalId;
    return (DATA.games.save.goals || []).filter(function (g) { return g.id === id; })[0];
  }
  function pendingEvent() {
    var s = session.save;
    var lv = DATA.games.save.levels[String(s.level)] || {};
    var evs = (lv.events || []).filter(function (e) {
      return e.afterWeek === s.week && (s.seenEvents || []).indexOf(e.id) < 0;
    });
    if (!evs.length) return null;
    return evs[Math.floor(Math.random() * evs.length)];
  }
  function infoOnlyEvent(ev) {
    if (!ev) return false;
    if (ev.kind === "price-rise" || ev.kind === "deadline") return true;
    return ev.feedbackKeep && ev.feedbackKeep === ev.feedbackSpend && !ev.keepLabel && !ev.spendLabel;
  }
  function viewSave() {
    if (!session.save) startSave();
    var g = DATA.games.save;
    var s = session.save;
    var lv = g.levels[String(s.level)] || {};
    var goal = saveGoal();
    var goalPence = s.goalPence || (goal && goal.pence) || 0;
    var opts = lv.weeklyOptions || [100, 200];
    var compare = lv.chart === "compare";
    var goals = goalsFor(s.level).map(function (gl) {
      var on = gl.id === s.goalId ? " pt-btn-teal" : "";
      return '<button type="button" class="pt-btn pt-goal' + on + '" data-act="pick-goal" data-id="' + esc(gl.id) + '"' +
        (s.week > 0 ? " disabled" : "") + ">" + esc(gl.name) + " — " + fmt(gl.pence) + "</button>";
    }).join("");
    var weeks = "";
    if (!compare) {
      weeks = '<p class="pt-sub">How much each week?</p><div class="pt-weeks">' +
        opts.map(function (w) {
          var on = s.weekly === w ? " pt-btn-teal" : "";
          return '<button type="button" class="pt-btn' + on + '" data-act="pick-week" data-p="' + w + '"' +
            (s.week > 0 ? " disabled" : "") + ">" + fmt(w) + " a week</button>";
        }).join("") + "</div>";
    }
    var ev = s.event;
    var evHtml = "";
    if (ev) {
      var keepL = ev.keepLabel || g.keep;
      var spendL = ev.spendLabel || g.spend;
      var actions;
      if (infoOnlyEvent(ev)) {
        actions = '<button type="button" class="pt-btn pt-btn-teal" data-act="event-keep">' + esc(keepL) + "</button>";
      } else {
        actions = '<button type="button" class="pt-btn pt-btn-teal" data-act="event-keep">' + esc(keepL) + "</button>" +
          '<button type="button" class="pt-btn" data-act="event-spend">' + esc(spendL) + "</button>";
      }
      var evPrompt = infoOnlyEvent(ev) ? "" : "<p>" + esc(g.spendOrKeep) + "</p>";
      evHtml = '<div class="pt-fb is-fix" id="pt-feedback"><p><strong>' + esc(ev.title) + "</strong></p><p>" +
        esc(ev.body) + "</p>" + evPrompt + '<div class="pt-bar">' + actions + "</div></div>";
    }
    if (s.eventFeedback) {
      evHtml += '<div class="pt-fb is-ok" id="pt-feedback"><p>' + esc(s.eventFeedback) + "</p></div>";
    }
    var reachedA = goal && s.saved >= goalPence;
    var reachedB = compare && goal && s.savedB >= goalPence;
    var doneHtml = "";
    if ((reachedA || reachedB) && !ev) {
      var who = reachedA && reachedB ? "Plan A and Plan B" : reachedB && !reachedA ? "Plan B" : (compare ? "Plan A" : "");
      doneHtml = '<div class="pt-fb is-ok" id="pt-feedback"><p>' + esc(g.youReached) +
        (goal ? " " + esc(goal.name) : "") + " — " + esc(g.weeksLabel) + " " + s.week +
        (compare && who ? " (" + who + ")" : "") + ".</p>";
      if (compare && !s.planPick) {
        doneHtml += '<div class="pt-bar">' +
          '<button type="button" class="pt-btn" data-act="pick-plan" data-id="A">Plan A</button>' +
          '<button type="button" class="pt-btn" data-act="pick-plan" data-id="B">Plan B</button></div>';
      } else if (s.planPick) {
        doneHtml += "<p>Plan " + esc(s.planPick) + ".</p>";
      }
      doneHtml += "</div>";
    }
    var chart = "";
    if (lv.chart === "counters" && goal) {
      var n = Math.max(1, Math.ceil(goalPence / 100));
      var filled = Math.min(n, Math.floor(s.saved / 100));
      var dots = "";
      for (var i = 0; i < n; i++) dots += '<span class="pt-counter' + (i < filled ? " is-on" : "") + '" aria-hidden="true"></span>';
      chart = '<div class="pt-counters" aria-label="Progress in pounds">' + dots + "</div>";
    } else if (lv.chart === "line" || compare) {
      chart = saveChart(s, lv, goalPence);
    }
    var interest = compare ? "<p>" + esc(g.interestNote) + "</p>" : "";
    var planBoxes = "";
    if (compare) {
      planBoxes = '<div class="pt-plans">' +
        '<div class="pt-plan' + (reachedA ? " is-ahead" : "") + '"><h3>Plan A</h3><p>' + fmt(opts[0]) + " a week. " +
        esc(g.savedLabel) + " " + fmt(s.saved) + ". " + esc(g.leftLabel) + " " + fmt(Math.max(0, goalPence - s.saved)) +
        ".</p></div>" +
        '<div class="pt-plan' + (reachedB ? " is-ahead" : "") + '"><h3>Plan B</h3><p>' + fmt(opts[1] || opts[0]) +
        " a week, plus a made-up bonus. " + esc(g.savedLabel) + " " + fmt(s.savedB) + ". " + esc(g.leftLabel) + " " +
        fmt(Math.max(0, goalPence - s.savedB)) + ".</p></div></div>";
    }
    var sumLine = '<p class="pt-sum">' + esc(g.weeksLabel) + " " + s.week +
      (compare ? "" : " · " + esc(g.savedLabel) + " " + fmt(s.saved) +
        " · " + esc(g.leftLabel) + " " + fmt(Math.max(0, goalPence - s.saved))) + "</p>";
    return '<div class="pt-panel"><h2 class="pt-h">' + esc(g.title) + "</h2>" +
      "<p>" + esc(g.intro) + "</p>" +
      "<p>" + esc(copy("copy.madeUpPrices", "")) + "</p>" +
      levelPicker("save", s.level) +
      "<p>" + esc(lv.blurb || "") + "</p>" +
      interest +
      '<p class="pt-sub">Pick a goal</p><div class="pt-goals">' + goals + "</div>" +
      weeks + planBoxes + sumLine + chart + evHtml + doneHtml +
      '<div class="pt-bar">' +
      '<button type="button" class="pt-btn pt-btn-teal" data-act="play-week"' + (ev || (reachedA && (!compare || reachedB)) ? " disabled" : "") + ">" +
      esc(g.playWeek) + "</button>" +
      '<button type="button" class="pt-btn" data-act="restart-save">' + esc("Start again") + "</button>" +
      "</div></div>";
  }
  function saveChart(s, lv, goalPence) {
    var w = 640, h = 200, pad = 28;
    var maxW = Math.max(8, s.history.length, 12);
    var maxY = Math.max(goalPence || 100, s.saved, s.savedB || 0, 100);
    function x(i) { return pad + (i / (maxW - 1)) * (w - pad * 2); }
    function y(v) { return h - pad - (v / maxY) * (h - pad * 2); }
    function path(hist) {
      return hist.map(function (v, i) { return (i ? "L" : "M") + x(i) + " " + y(v); }).join(" ");
    }
    var goalLine = goalPence ? '<line x1="' + pad + '" y1="' + y(goalPence) + '" x2="' + (w - pad) + '" y2="' + y(goalPence) +
      '" stroke="#d9822b" stroke-dasharray="6 4" stroke-width="2"/>' : "";
    var b = lv.chart === "compare" ? '<path d="' + path(s.historyB) + '" fill="none" stroke="#d9822b" stroke-width="3"/>' : "";
    var labelB = lv.chart === "compare" ? '<text x="' + (w - pad) + '" y="18" text-anchor="end" fill="#d9822b" font-size="14">Plan B ' + fmt(s.savedB) + "</text>" : "";
    return '<svg class="pt-chart" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="A line showing money saved each week">' +
      '<rect width="' + w + '" height="' + h + '" fill="#fff"/>' + goalLine +
      '<path d="' + path(s.history) + '" fill="none" stroke="#0f4c45" stroke-width="3"/>' + b +
      '<text x="' + pad + '" y="18" fill="#0f4c45" font-size="14">' + (lv.chart === "compare" ? "Plan A " : "") + fmt(s.saved) + "</text>" +
      labelB + "</svg>";
  }
  function maybeGoalReached() {
    var s = session.save;
    var goalPence = s.goalPence || 0;
    var lv = DATA.games.save.levels[String(s.level)] || {};
    var hitA = goalPence && s.saved >= goalPence;
    var hitB = lv.chart === "compare" && goalPence && s.savedB >= goalPence;
    if ((hitA || hitB) && !s.reached) {
      s.reached = true;
      bumpCount("goalsReached", 1);
    }
  }
  function playWeek() {
    var s = session.save, lv = DATA.games.save.levels[String(s.level)] || {};
    var opts = lv.weeklyOptions || [100, 200];
    s.eventFeedback = null;
    s.week += 1;
    if (lv.chart === "compare") {
      s.saved += opts[0];
      s.savedB += (opts[1] || opts[0]);
      if (lv.pretendEveryWeeks && lv.pretendRate && s.week % lv.pretendEveryWeeks === 0) {
        s.savedB += Math.floor(s.savedB * lv.pretendRate);
      }
      s.historyB.push(s.savedB);
    } else {
      s.saved += s.weekly;
    }
    s.history.push(s.saved);
    setFlag("playedSave");
    var ev = pendingEvent();
    if (ev) {
      s.event = ev;
      s.seenEvents = (s.seenEvents || []).concat([ev.id]);
    } else {
      maybeGoalReached();
    }
    render();
  }
  function applyEventToPots(keep) {
    var s = session.save, ev = s.event;
    var lv = DATA.games.save.levels[String(s.level)] || {};
    var compare = lv.chart === "compare";
    if (!ev) return;
    var kind = ev.kind || "spend";
    if (kind === "price-rise") {
      s.goalPence = (s.goalPence || 0) + (ev.pence || 0);
    } else if (kind === "deadline") {
      /* Talk-through only; the pot does not change. */
    } else if (keep) {
      if (kind === "gift") {
        s.saved += ev.pence || 0;
        if (compare) s.savedB += ev.pence || 0;
      }
      /* spend/need keep: pot unchanged */
    } else {
      if (kind === "spend" || kind === "need") {
        s.saved = Math.max(0, s.saved - (ev.pence || 0));
        if (compare) s.savedB = Math.max(0, s.savedB - (ev.pence || 0));
      }
      /* gift spend: pot unchanged */
    }
    s.history[s.history.length - 1] = s.saved;
    if (compare) s.historyB[s.historyB.length - 1] = s.savedB;
  }
  function resolveEvent(keep) {
    var s = session.save, ev = s.event;
    if (!ev) return;
    applyEventToPots(keep);
    s.eventFeedback = keep ? ev.feedbackKeep : ev.feedbackSpend;
    if (keep && ev.kind !== "price-rise" && ev.kind !== "deadline") bumpCount("keptSaving", 1);
    s.event = null;
    maybeGoalReached();
    render();
  }

  /* ---------- Need / Want / Wait ---------- */
  function shuffle(arr) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function startNeed(level) {
    level = clampLevel(level || (current() && current().levels.need) || 1);
    var lv = DATA.games.need.levels[String(level)] || {};
    var ids = (lv.cardIds || []).slice();
    var size = lv.sessionSize || ids.length;
    ids = shuffle(ids).slice(0, size);
    session.need = {
      level: level, deck: ids, placed: {}, selected: null,
      surprise: false, done: false, reflect: null, lastMark: null
    };
    setLevelTried("need", level);
  }
  function needCardById(id) {
    return (DATA.games.need.cards || []).filter(function (c) { return c.id === id; })[0];
  }
  function needCards() {
    return (session.need.deck || []).map(needCardById).filter(Boolean);
  }
  function spentNeed() {
    var s = session.need;
    var n = 0;
    needCards().forEach(function (c) {
      var j = s.placed[c.id];
      if (j === "need" || j === "want") n += c.pence || 0;
    });
    if (s.surprise) {
      var lv = DATA.games.need.levels[String(s.level)] || {};
      if (lv.surprise) n += lv.surprise.pence || 0;
    }
    return n;
  }
  function jarOk(card, jar) {
    if (!card || !jar) return false;
    if (card.answer === jar) return "answer";
    if (Array.isArray(card.alsoOk) && card.alsoOk.indexOf(jar) >= 0) return "also";
    return false;
  }
  function viewNeed() {
    if (!session.need) startNeed();
    var g = DATA.games.need;
    var s = session.need;
    var lv = g.levels[String(s.level)] || {};
    var cards = needCards();
    var hand = cards.filter(function (c) { return !s.placed[c.id]; }).map(function (c) {
      var on = s.selected === c.id ? " is-sel" : "";
      var price = c.pence ? " — " + fmt(c.pence) : "";
      return '<button type="button" class="pt-card' + on + '" draggable="true" data-act="sel-card" data-id="' + esc(c.id) + '">' +
        esc(c.name) + price + "</button>";
    }).join("");
    var jars = (g.jars || []).map(function (j) {
      var inJar = cards.filter(function (c) { return s.placed[c.id] === j.id; });
      var lis = inJar.map(function (c) {
        return "<li><button type=\"button\" class=\"pt-btn pt-takeout\" data-act=\"unplace\" data-id=\"" + esc(c.id) + "\" aria-label=\"Take out: " + esc(c.name) + "\">" +
          "<span>" + esc(c.name) + "</span>" + binIcon() + "</button></li>";
      }).join("");
      return '<div class="pt-jar" data-drop="jar" data-id="' + esc(j.id) + '">' +
        '<button type="button" class="pt-btn pt-btn-ghost" data-act="drop-jar" data-id="' + esc(j.id) + '">' +
        esc(j.label) + "</button>" +
        (lis ? "<ul>" + lis + "</ul>" : "") + "</div>";
    }).join("");
    var budget = "";
    if (lv.budgetPence) {
      var spent = spentNeed();
      budget = '<p class="pt-budget">' + fmt(lv.budgetPence) + " · " + fmt(spent) + "</p>";
    }
    var surprise = "";
    if (s.surprise && lv.surprise) {
      surprise = '<div class="pt-fb is-fix"><p><strong>' + esc(lv.surprise.title) + "</strong></p><p>" +
        esc(lv.surprise.body) + "</p></div>";
    }
    var mark = "";
    if (s.lastMark) {
      mark = '<div class="pt-fb ' + (s.lastMark.ok ? "is-ok" : "is-fix") + '" id="pt-feedback"><p>' +
        esc(s.lastMark.msg) + "</p></div>";
    }
    var done = "";
    if (s.done) {
      var reflect = cards.map(function (c) {
        var on = s.reflect === c.id ? " pt-btn-teal" : "";
        return '<button type="button" class="pt-btn' + on + '" data-act="reflect" data-id="' + esc(c.id) + '">' +
          esc(c.name) + "</button>";
      }).join("");
      done = '<div class="pt-fb is-ok" id="pt-feedback"><p>' + esc(copy("copy.askGrownUp", "")) + "</p>" +
        "<p><strong>" + esc(copy("copy.whichChange", "Which choice would you change?")) + "</strong></p>" +
        '<div class="pt-bar">' + reflect + "</div></div>";
    }
    var allPlaced = cards.every(function (c) { return s.placed[c.id]; });
    return '<div class="pt-panel"><h2 class="pt-h">' + esc(g.title) + "</h2>" +
      "<p>" + esc(g.intro) + "</p>" +
      "<p>" + esc(copy("copy.madeUpPrices", "")) + "</p>" +
      levelPicker("need", s.level) +
      "<p>" + esc(lv.blurb || "") + "</p>" +
      budget + surprise + mark +
      '<div class="pt-hand">' + (hand || "") + "</div>" +
      '<div class="pt-jars">' + jars + "</div>" + done +
      '<div class="pt-bar">' +
      '<button type="button" class="pt-btn pt-btn-teal" data-act="finish-need"' +
      (!allPlaced || s.done ? " disabled" : "") + ">" + esc(g.done || "Finish") + "</button>" +
      '<button type="button" class="pt-btn" data-act="restart-need">Start again</button>' +
      "</div></div>";
  }
  function placeNeedCard(id, jar) {
    var s = session.need;
    var card = needCardById(id);
    var lv = DATA.games.need.levels[String(s.level)] || {};
    var g = DATA.games.need;
    s.placed[id] = jar;
    s.selected = null;
    s.done = false;
    var match = jarOk(card, jar);
    if (!lv.markAnswers) {
      s.lastMark = { ok: true, msg: fill(g.feedbackTalk, { reason: card.reason || "", hint: card.hint || "" }) };
    } else if (match === "answer") {
      s.lastMark = { ok: true, msg: fill(g.feedbackRight, { reason: card.reason || "", hint: card.hint || "" }) };
    } else if (match === "also") {
      s.lastMark = { ok: true, msg: fill(g.feedbackFair, { reason: card.reason || "", hint: card.hint || "" }) };
    } else {
      s.lastMark = { ok: false, msg: fill(g.feedbackWrong, { reason: card.reason || "", hint: card.hint || "" }) };
    }
    var allPlaced = needCards().every(function (c) { return s.placed[c.id]; });
    if (allPlaced && lv.surprise && !s.surprise) s.surprise = true;
    render();
  }

  /* ---------- Phase 2 helpers ---------- */
  function pickOne(arr) {
    if (!arr || !arr.length) return "";
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function shuffleCopy(arr) {
    var out = (arr || []).slice(), i, j, tmp;
    for (i = out.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  /* ---------- Coin Maths Rush ---------- */
  var rushTimerId = null;
  function stopRushTimer() {
    if (rushTimerId) {
      clearInterval(rushTimerId);
      rushTimerId = null;
    }
  }
  function formatClock(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ":" + String(s).padStart(2, "0");
  }
  function startRushTimer() {
    stopRushTimer();
    var r = session.rush;
    if (!r || !r.timerSeconds || r.finished || r.timerEnded) return;
    rushTimerId = setInterval(function () {
      if (!session.rush || parseView() !== "rush") { stopRushTimer(); return; }
      session.rush.remaining = Math.max(0, session.rush.remaining - 1);
      var clockEl = document.getElementById("pt-rush-clock");
      if (clockEl) clockEl.textContent = formatClock(session.rush.remaining);
      if (session.rush.remaining <= 0) {
        session.rush.timerEnded = true;
        stopRushTimer();
        render();
      }
    }, 1000);
  }
  function startRush(level, timerId) {
    stopRushTimer();
    var g = DATA.games.rush;
    level = clampLevel(level || (current() && current().levels.rush) || 1);
    var lv = g.levels[String(level)] || {};
    var qs = shuffleCopy(lv.questions || []).slice(0, g.sessionSize || 10);
    var tid = timerId || "off";
    var choice = (g.timerChoices || []).filter(function (c) { return c.id === tid; })[0];
    var secs = choice && choice.seconds ? choice.seconds : null;
    session.rush = {
      level: level,
      questions: qs,
      idx: 0,
      picked: null,
      answered: false,
      hintShown: false,
      feedback: null,
      countedTrick: false,
      countedFinish: false,
      finished: false,
      correctCount: 0,
      timerId: tid,
      timerSeconds: secs,
      remaining: secs || 0,
      timerEnded: false
    };
    setLevelTried("rush", level);
    if (secs) startRushTimer();
  }
  function setRushTimer(tid) {
    var g = DATA.games.rush;
    if (!session.rush) startRush();
    var r = session.rush;
    stopRushTimer();
    var choice = (g.timerChoices || []).filter(function (c) { return c.id === tid; })[0];
    r.timerId = choice ? choice.id : "off";
    r.timerSeconds = choice && choice.seconds ? choice.seconds : null;
    r.remaining = r.timerSeconds || 0;
    r.timerEnded = false;
    if (r.timerSeconds && !r.finished) startRushTimer();
    render();
  }
  function viewRush() {
    if (!session.rush) startRush();
    var g = DATA.games.rush;
    var r = session.rush;
    var lv = g.levels[String(r.level)] || {};
    var timerBtns = (g.timerChoices || []).map(function (c) {
      var on = r.timerId === c.id;
      return '<button type="button" class="pt-btn' + (on ? " pt-btn-teal" : "") +
        '" data-act="rush-timer" data-id="' + esc(c.id) + '" aria-pressed="' + (on ? "true" : "false") + '">' +
        esc(c.label) + "</button>";
    }).join("");
    var clockHtml = r.timerSeconds
      ? '<span class="pt-rush-clock" id="pt-rush-clock" aria-live="off">' + formatClock(r.remaining) + "</span>"
      : "";
    var timerBox = '<div class="pt-rush-timer"><div class="pt-rush-timer-head"><strong>' +
      esc(g.timerLabel || "Timer (optional)") + "</strong>" + clockHtml +
      '</div><div class="pt-bar">' + timerBtns + '</div><p class="pt-rush-note">' +
      esc(g.timerNote || "") + "</p></div>";
    var timeUpHtml = r.timerEnded
      ? '<div class="pt-fb is-fix" role="status"><p>' + esc(g.timerEnded || "Time's up!") + "</p></div>"
      : "";

    if (r.finished) {
      return '<div class="pt-panel"><h2 class="pt-h">' + esc(g.title) + "</h2>" +
        "<p>" + esc(g.intro) + "</p>" +
        levelPicker("rush", r.level) +
        "<p>" + esc(lv.blurb || "") + "</p>" +
        '<div class="pt-fb is-ok" id="pt-feedback"><p><strong>Round complete!</strong> You finished all ' +
        r.questions.length + " questions.</p></div>" +
        '<div class="pt-bar">' +
        '<button type="button" class="pt-btn pt-btn-teal" data-act="rush-restart">Play 10 more</button>' +
        btn("pt-btn-ghost", "number-lab", "Back to Number Lab") +
        "</div></div>";
    }

    var q = r.questions[r.idx] || {};
    var choicesHtml = (q.choices || []).map(function (ch) {
      var cls = "pt-btn pt-rush-choice";
      if (r.answered && ch === q.answer) cls += " is-right";
      else if (r.picked === ch && ch !== q.answer) cls += " is-wrong";
      return '<button type="button" class="' + cls + '" data-act="rush-pick" data-id="' + esc(ch) + '"' +
        (r.answered ? " disabled" : "") + ">" + esc(ch) + "</button>";
    }).join("");

    var hintHtml = r.hintShown && q.hint
      ? '<div class="pt-rush-hint" role="status"><strong>Hint:</strong> ' + esc(q.hint) + "</div>"
      : "";
    var fbHtml = r.feedback
      ? '<div class="pt-fb ' + (r.feedback.ok ? "is-ok" : "is-fix") + '" id="pt-feedback"><p>' + esc(r.feedback.msg) + "</p></div>"
      : "";
    var trickHtml = r.answered
      ? '<div class="pt-rush-trick"><p><strong>' + esc(g.strategyLabel || "Quick trick") + ":</strong> " +
        esc(q.strategy || "") + '</p><p class="pt-rush-reflect">' + esc(g.reflection || "") + "</p></div>"
      : "";
    var nextLabel = (r.idx + 1 >= r.questions.length) ? "Finish round" : (g.next || "Next question");

    return '<div class="pt-panel"><h2 class="pt-h">' + esc(g.title) + "</h2>" +
      "<p>" + esc(g.intro) + "</p>" +
      levelPicker("rush", r.level) +
      "<p>" + esc(lv.blurb || "") + "</p>" +
      timerBox + timeUpHtml +
      '<p class="pt-progress">Question ' + (r.idx + 1) + " of " + r.questions.length + "</p>" +
      '<div class="pt-prompt-box"><p>' + esc(q.prompt || "") + "</p></div>" +
      '<div class="pt-rush-choices" role="group" aria-label="Answer choices">' + choicesHtml + "</div>" +
      hintHtml + fbHtml + trickHtml +
      '<div class="pt-bar">' +
      (!r.answered && !r.hintShown && q.hint ? '<button type="button" class="pt-btn" data-act="rush-hint">' + esc(g.hintButton || "Show me a hint") + "</button>" : "") +
      (r.answered ? '<button type="button" class="pt-btn pt-btn-teal" data-act="rush-next">' + esc(nextLabel) + "</button>" : "") +
      '<button type="button" class="pt-btn pt-btn-ghost" data-act="rush-restart">New 10 questions</button>' +
      "</div></div>";
  }

  /* ---------- Coin Mystery ---------- */
  function coinInfo(p) {
    return COINS.filter(function (c) { return c.p === p; })[0] || { p: p, label: fmt(p), kind: p >= 500 ? "note" : "silver" };
  }
  function mysteryMinPieces(target, tray, rules) {
    rules = rules || {};
    var noSet = {};
    (rules.noCoins || []).forEach(function (x) { noSet[x] = true; });
    var allowed = (tray || []).filter(function (c) {
      if (noSet[c]) return false;
      if (rules.coinsOnly && c >= 500) return false;
      return c > 0 && c <= target;
    });
    var INF = 1e9;
    var dp = new Array(target + 1);
    var i, c;
    for (i = 0; i <= target; i++) dp[i] = INF;
    dp[0] = 0;
    for (i = 1; i <= target; i++) {
      for (c = 0; c < allowed.length; c++) {
        var val = allowed[c];
        if (val <= i && dp[i - val] + 1 < dp[i]) dp[i] = dp[i - val] + 1;
      }
    }
    if (rules.atLeastOneNote) {
      var best = INF;
      allowed.forEach(function (val) {
        if (val >= 500 && val <= target && dp[target - val] + 1 < best) {
          best = dp[target - val] + 1;
        }
      });
      return best < INF ? best : null;
    }
    return dp[target] < INF ? dp[target] : null;
  }
  function startMystery(level) {
    level = clampLevel(level || (current() && current().levels.mystery) || 1);
    session.mystery = {
      level: level,
      idx: 0,
      placed: [],
      feedback: null,
      solvedWays: [],
      solvedTexts: [],
      countedSolve: false,
      countedSecond: false
    };
    setLevelTried("mystery", level);
  }
  function mysteryPuzzle() {
    var g = DATA.games.mystery;
    var m = session.mystery;
    var lv = g.levels[String(m.level)] || {};
    var puzzles = lv.puzzles || [];
    return puzzles[m.idx % puzzles.length];
  }
  function addMysteryCoin(p) {
    if (!session.mystery) return;
    p = parseInt(p, 10);
    if (!isFinite(p) || p <= 0) return;
    if (session.mystery.placed.length >= 20) return;
    session.mystery.placed.push(p);
    session.mystery.feedback = null;
    render();
  }
  function checkMystery() {
    var g = DATA.games.mystery;
    var m = session.mystery;
    var puz = mysteryPuzzle();
    var rules = puz.rules || {};
    var placed = m.placed.slice();
    var total = placed.reduce(function (s, v) { return s + v; }, 0);

    if (rules.coinCount != null && placed.length !== rules.coinCount) {
      m.feedback = { ok: false, msg: fill(g.feedbackWrongCount, { count: placed.length, needed: rules.coinCount }) };
      render(); return;
    }
    if (total !== rules.targetPence) {
      m.feedback = { ok: false, msg: fill(g.feedbackWrongTotal, { total: fmt(total), target: fmt(rules.targetPence) }) };
      render(); return;
    }
    if (rules.noCoins && rules.noCoins.length) {
      var bad = placed.filter(function (v) { return rules.noCoins.indexOf(v) >= 0; });
      if (bad.length) {
        m.feedback = { ok: false, msg: fill(g.feedbackWrongRule, { clue: "no " + rules.noCoins.map(fmt).join(" or ") + " coins." }) };
        render(); return;
      }
    }
    if (rules.mustInclude && rules.mustInclude.length) {
      var counts = {};
      placed.forEach(function (v) { counts[v] = (counts[v] || 0) + 1; });
      var reqCounts = {};
      rules.mustInclude.forEach(function (v) { reqCounts[v] = (reqCounts[v] || 0) + 1; });
      var missing = Object.keys(reqCounts).filter(function (k) { return (counts[k] || 0) < reqCounts[k]; });
      if (missing.length) {
        m.feedback = { ok: false, msg: fill(g.feedbackWrongRule, { clue: "include at least one " + fmt(parseInt(missing[0], 10)) + "." }) };
        render(); return;
      }
    }
    if (rules.allDifferent) {
      var seen = {}, dup = false;
      placed.forEach(function (v) { if (seen[v]) dup = true; seen[v] = true; });
      if (dup) {
        m.feedback = { ok: false, msg: fill(g.feedbackWrongRule, { clue: "all coins and notes must be different." }) };
        render(); return;
      }
    }
    if (rules.atLeastOneNote) {
      if (!placed.some(function (v) { return v >= 500; })) {
        m.feedback = { ok: false, msg: fill(g.feedbackWrongRule, { clue: "use at least one note (£5 or £10)." }) };
        render(); return;
      }
    }
    if (rules.coinsOnly) {
      if (placed.some(function (v) { return v >= 500; })) {
        m.feedback = { ok: false, msg: fill(g.feedbackWrongRule, { clue: "use coins only (no notes)." }) };
        render(); return;
      }
    }
    if (rules.maxPieces != null && placed.length > rules.maxPieces) {
      m.feedback = { ok: false, msg: fill(g.feedbackWrongRule, { clue: "use at most " + rules.maxPieces + " coins or notes." }) };
      render(); return;
    }
    if (rules.fewestPossible) {
      var minP = mysteryMinPieces(rules.targetPence, puz.tray || [], rules);
      if (minP != null && placed.length > minP) {
        m.feedback = { ok: false, msg: fill(g.feedbackWrongRule, { clue: "use as few coins and notes as you can (try fewer than " + placed.length + ")." }) };
        render(); return;
      }
    }

    var sorted = placed.slice().sort(function (a, b) { return b - a; });
    var key = sorted.join(",");
    if (m.solvedWays.indexOf(key) >= 0) {
      m.feedback = { ok: false, msg: g.feedbackSameAgain || "That's the same way as before. Can you find a different way?" };
      render(); return;
    }
    m.solvedWays.push(key);
    m.solvedTexts.push(sorted.map(fmt).join(" + "));
    if (m.solvedWays.length === 1) {
      if (!m.countedSolve) { m.countedSolve = true; bumpCount("mysterySolved", 1); }
      if (puz.minSolutions && puz.minSolutions >= 2) {
        m.placed = [];
        m.feedback = { ok: true, msg: puz.secondWayPrompt || "Well done! Can you find a second way?" };
      } else {
        m.feedback = { ok: true, msg: pickOne(g.feedbackRight) + (puz.uniqueNote ? " " + puz.uniqueNote : "") };
      }
    } else {
      if (!m.countedSecond) { m.countedSecond = true; bumpCount("mysterySecondWay", 1); }
      m.feedback = { ok: true, msg: g.feedbackSecondFound || "Amazing! You found two different ways." };
    }
    render();
  }
  function viewMystery() {
    if (!session.mystery) startMystery();
    var g = DATA.games.mystery;
    var m = session.mystery;
    var lv = g.levels[String(m.level)] || {};
    var puzzles = lv.puzzles || [];
    var puz = mysteryPuzzle();
    var total = m.placed.reduce(function (s, v) { return s + v; }, 0);
    var clues = (puz.clues && puz.clues.length) ? puz.clues : [puz.prompt];
    var trayList = puz.tray || lv.tray || [1, 2, 5, 10, 20, 50];

    var trayBtns = '<div class="pt-coins" role="group" aria-label="Coins and notes to add">' +
      trayList.map(function (val) {
        var ci = coinInfo(val);
        var extra = (val === 20 || val === 50) ? " pt-coin-hep" : (val >= 500 ? " pt-mys-note is-note" : "");
        return '<button type="button" class="pt-coin pt-coin-' + esc(ci.kind) + extra +
          '" draggable="true" data-act="mys-add" data-p="' + val + '" aria-label="Add ' + esc(ci.label) + '">' +
          esc(ci.label) + "</button>";
      }).join("") + "</div>";

    var placedItems = m.placed.map(function (val, idx) {
      var ci = coinInfo(val);
      return '<li><button type="button" class="pt-btn pt-takeout" data-act="mys-remove" data-i="' + idx +
        '" aria-label="Take out ' + esc(ci.label) + '"><span>' + esc(ci.label) + "</span>" + binIcon() + "</button></li>";
    }).join("");

    var placedBox = '<div class="pt-tray" data-drop="mystery-tray" tabindex="0" aria-label="' + esc(g.yourCoins || "Your coins") + '">' +
      (placedItems ? '<ul class="pt-mys-placed">' + placedItems + "</ul>" : "<p>" + esc(g.removeHint || "Tap coins above to add them.") + "</p>") +
      "</div>";

    var waysHtml = m.solvedTexts.length
      ? '<div class="pt-mys-ways">' + m.solvedTexts.map(function (txt, idx) {
          return "<p><strong>Way " + (idx + 1) + " found:</strong> " + esc(txt) + "</p>";
        }).join("") + "</div>"
      : "";

    var fbHtml = m.feedback
      ? '<div class="pt-fb ' + (m.feedback.ok ? "is-ok" : "is-fix") + '" id="pt-feedback"><p>' + esc(m.feedback.msg) + "</p></div>"
      : "";

    return '<div class="pt-panel"><h2 class="pt-h">' + esc(g.title) + "</h2>" +
      "<p>" + esc(g.intro) + "</p>" +
      levelPicker("mystery", m.level) +
      "<p>" + esc(lv.blurb || "") + "</p>" +
      '<p class="pt-progress">Mystery ' + (m.idx + 1) + " of " + puzzles.length + "</p>" +
      '<div class="pt-prompt-box"><ul class="pt-mys-clues">' +
      clues.map(function (cl) { return "<li>" + esc(cl) + "</li>"; }).join("") +
      "</ul></div>" +
      trayBtns +
      '<p class="pt-sum">' + esc(g.yourCoins || "Your coins") + " (" + m.placed.length + ") · " +
      esc(g.totalLabel || "Total") + ": <strong>" + fmt(total) + "</strong></p>" +
      placedBox + waysHtml + fbHtml +
      '<div class="pt-bar">' +
      '<button type="button" class="pt-btn pt-btn-teal" data-act="mys-check">' + esc(g.check || "Check my coins") + "</button>" +
      '<button type="button" class="pt-btn" data-act="mys-clear">' + esc(g.clear || "Clear") + "</button>" +
      '<button type="button" class="pt-btn" data-act="mys-next">' + esc(g.next || "Next mystery") + "</button>" +
      "</div></div>";
  }

  /* ---------- Trick Spotter ---------- */
  function startTrick(level) {
    level = clampLevel(level || (current() && current().levels.trick) || 1);
    session.trick = {
      level: level,
      idx: 0,
      selected: {},
      checked: false,
      allFound: false,
      spotFeedback: null,
      foundHotspots: [],
      wisePick: null,
      wiseDone: false,
      wiseFeedback: null,
      countedSpot: false,
      countedWise: false
    };
    setLevelTried("trick", level);
  }
  function trickScenario() {
    var g = DATA.games.trick;
    var t = session.trick;
    var lv = g.levels[String(t.level)] || {};
    var sc = lv.scenarios || [];
    return sc[t.idx % sc.length];
  }
  function checkTrickHotspots() {
    var g = DATA.games.trick;
    var t = session.trick;
    var sc = trickScenario();
    var hotspots = sc.hotspots || [];
    var hsMap = {};
    hotspots.forEach(function (h) { hsMap[h.element] = h; });
    var selKeys = Object.keys(t.selected).filter(function (k) { return t.selected[k]; });
    var found = hotspots.filter(function (h) { return !!t.selected[h.element]; });
    var extra = selKeys.filter(function (k) { return !hsMap[k]; });
    t.checked = true;
    t.foundHotspots = found;

    if (found.length === hotspots.length && extra.length === 0) {
      t.allFound = true;
      if (!t.countedSpot) { t.countedSpot = true; bumpCount("tricksSpotted", 1); }
      t.spotFeedback = { ok: true, msg: pickOne(g.feedbackRight) };
    } else if (found.length === hotspots.length && extra.length > 0) {
      t.spotFeedback = { ok: false, msg: "You found all the tricky bits, plus " + extra.length + " ordinary bit" + (extra.length > 1 ? "s" : "") + ". Tap again to unpick the ordinary bit" + (extra.length > 1 ? "s" : "") + "!" };
    } else if (found.length > 0) {
      t.spotFeedback = { ok: false, msg: "You spotted " + found.length + " of " + hotspots.length + " tricky bits! Have another look for the rest." };
    } else {
      t.spotFeedback = { ok: false, msg: pickOne(g.feedbackWrong) };
    }
    render();
  }
  function pickTrickWise(choice) {
    var g = DATA.games.trick;
    var t = session.trick;
    var sc = trickScenario();
    t.wisePick = choice;
    if (choice === sc.wiseAnswer) {
      t.wiseDone = true;
      if (!t.countedWise) { t.countedWise = true; bumpCount("wiseChoices", 1); }
      t.wiseFeedback = { ok: true, msg: pickOne(g.feedbackWiseRight) + " " + (sc.wiseWhy || "") };
    } else {
      t.wiseFeedback = { ok: false, msg: pickOne(g.feedbackWiseWrong) };
    }
    render();
  }
  function viewTrick() {
    if (!session.trick) startTrick();
    var g = DATA.games.trick;
    var t = session.trick;
    var lv = g.levels[String(t.level)] || {};
    var scenarios = lv.scenarios || [];
    var sc = trickScenario();
    var formatLabels = { "poster": "Made-up poster", "shop-page": "Made-up shop page", "game-shop": "Made-up game shop", "message": "Made-up message" };
    var foundIds = {};
    (t.foundHotspots || []).forEach(function (h) { foundIds[h.element] = h; });

    var sceneHtml = (sc.scene || []).map(function (el) {
      var isSel = !!t.selected[el.id];
      var isFound = !!foundIds[el.id];
      var cls = "pt-ts-el pt-ts-role-" + esc(el.role || "body") +
        (isFound ? " is-found" : (isSel ? " is-sel" : ""));
      var pill = isFound
        ? '<span class="pt-ts-el-pill">✓ Tricky bit</span>'
        : (isSel ? '<span class="pt-ts-el-pill">Picked</span>' : "");
      return '<button type="button" class="' + cls + '" data-act="ts-toggle" data-id="' + esc(el.id) +
        '" aria-pressed="' + (isSel ? "true" : "false") + '"' + (t.allFound ? " disabled" : "") + ">" +
        esc(el.text) + pill + "</button>";
    }).join("");

    var revealedList = (t.foundHotspots && t.foundHotspots.length)
      ? '<ul class="pt-ts-tricks-list">' + t.foundHotspots.map(function (h) {
          var info = (g.trickTypes && g.trickTypes[h.trick]) || { label: h.trick, meaning: "" };
          return "<li><strong>" + esc(info.label) + ":</strong> " + esc(info.meaning) + "</li>";
        }).join("") + "</ul>"
      : "";

    var spotFb = t.spotFeedback
      ? '<div class="pt-fb ' + (t.spotFeedback.ok ? "is-ok" : "is-fix") + '" id="pt-feedback"><p>' +
        esc(t.spotFeedback.msg) + "</p>" + revealedList + "</div>"
      : "";

    var wiseHtml = "";
    if (t.allFound) {
      var stopBanner = (t.level === 3 || sc.format === "message")
        ? '<p class="pt-ts-stop">' + esc(g.stopCheckAsk || "Stop, check, ask a grown-up.") + "</p>"
        : "";
      var wChoices = (sc.wiseChoices || []).map(function (ch) {
        var cls = "pt-btn";
        if (t.wiseDone && ch === sc.wiseAnswer) cls += " pt-btn-teal";
        else if (t.wisePick === ch && ch !== sc.wiseAnswer) cls += " pt-btn-orange";
        return '<button type="button" class="' + cls + '" data-act="ts-wise" data-id="' + esc(ch) + '"' +
          (t.wiseDone ? " disabled" : "") + ">" + esc(ch) + "</button>";
      }).join("");
      var wFb = t.wiseFeedback
        ? '<div class="pt-fb ' + (t.wiseFeedback.ok ? "is-ok" : "is-fix") + '"><p>' + esc(t.wiseFeedback.msg) + "</p></div>"
        : "";
      wiseHtml = '<div class="pt-ts-wise"><h3>' + esc(sc.wiseQuestion || g.wiseQuestion || "What would a wise shopper do?") + "</h3>" +
        stopBanner + '<div class="pt-ts-wise-choices">' + wChoices + "</div>" + wFb + "</div>";
    }

    return '<div class="pt-panel"><h2 class="pt-h">' + esc(g.title) + "</h2>" +
      "<p>" + esc(g.intro) + "</p>" +
      '<p class="pt-ts-fictional">' + esc(g.fictionalNote || "") + "</p>" +
      levelPicker("trick", t.level) +
      "<p>" + esc(lv.blurb || "") + "</p>" +
      '<p class="pt-progress">Case ' + (t.idx + 1) + " of " + scenarios.length + " · " + esc(g.tapPrompt || "Tap the tricky bits.") + "</p>" +
      '<div class="pt-ts-card pt-ts-' + esc(sc.format || "poster") + '" role="region" aria-label="' + esc(sc.title || "Scenario") + '">' +
      '<p class="pt-ts-tag">' + esc(formatLabels[sc.format] || "Made-up example") + " — " + esc(sc.title || "") + "</p>" +
      sceneHtml + "</div>" +
      spotFb + wiseHtml +
      '<div class="pt-bar">' +
      (!t.allFound ? '<button type="button" class="pt-btn pt-btn-teal" data-act="ts-check">' + esc(g.check || "Check") + "</button>" : "") +
      '<button type="button" class="pt-btn' + (t.wiseDone ? " pt-btn-teal" : "") + '" data-act="ts-next">' + esc(g.next || "Next one") + "</button>" +
      "</div></div>";
  }


  /* ---------- Phase 3: Market Square (Lemonade Stall + Party Budget Puzzle) ----------
     Deterministic: whole pence only, fixed lookup tables, no randomness, no timers.
     Run 1 for the level 3 fair test lives in this JS variable only (never stored). */
  var stallRun1 = null; /* { level, days: [{ pricePence, made, ...result }], totals } */
  var stallSeq = { profit: 0, even: 0, loss: 0, left: 0, soldout: 0, allsold: 0, beRight: 0, beWrong: 0 };
  var partySeq = { estRight: 0, estWrong: 0, planned: 0 };

  function pickSeq(arr, key) {
    if (!arr || !arr.length) return "";
    if (typeof arr === "string") return arr;
    var i = stallSeq[key] || 0;
    stallSeq[key] = i + 1;
    return arr[i % arr.length];
  }
  function zoneOfGame(gid) {
    var g = DATA.games[gid];
    return g && g.zone ? g.zone : "map";
  }
  function backToZoneBar(gid) {
    var zid = zoneOfGame(gid);
    var z = zoneById(zid);
    return '<div class="pt-bar pt-ms-back">' + btn("", zid, "← " + esc(z ? z.name : copy("copy.backToMap", "Back to the map"))) + "</div>";
  }

  /* ===== Lemonade Stall ===== */
  function stallGame() { return DATA.games.stall || {}; }
  function stallLevel(n) { return (stallGame().levels || {})[String(n)] || {}; }
  function stallSim(lv, day, pricePence, made) {
    var demand = parseInt(day.demandByPricePence[String(pricePence)], 10);
    if (!isFinite(demand)) demand = 0;
    pricePence = parseInt(pricePence, 10) || 0;
    made = parseInt(made, 10) || 0;
    var sold = Math.min(made, demand);
    var leftover = made - sold;
    var missed = Math.max(0, demand - made);
    var income = sold * pricePence;
    var cost = made * (parseInt(lv.unitCostPence, 10) || 0) + (parseInt(lv.fixedCostPerDayPence, 10) || 0);
    return { demand: demand, sold: sold, leftover: leftover, missed: missed, income: income, cost: cost, profit: income - cost };
  }
  function stallTotals(days) {
    var t = { made: 0, sold: 0, leftover: 0, income: 0, cost: 0, profit: 0 };
    days.forEach(function (d) {
      t.made += d.made; t.sold += d.sold; t.leftover += d.leftover;
      t.income += d.income; t.cost += d.cost; t.profit += d.profit;
    });
    return t;
  }
  function startStall(level) {
    level = clampLevel(level || (current() && current().levels.stall) || 1);
    var lv = stallLevel(level);
    var d = lv.defaultRun || {};
    session.stall = {
      level: level, day: 0,
      pricePence: d.pricePence || (lv.priceOptionsPence || [100])[0],
      made: d.made || (lv.makeOptions || [1])[0],
      opened: false, days: [], done: false, runNo: 1,
      be: { idx: 0, picked: null, ok: null, hint: false },
      savedRun1: false, comparing: false, fair: null
    };
    setLevelTried("stall", level);
  }
  function stallProfitText(p) {
    return p < 0 ? "−" + fmt(-p) : fmt(p);
  }
  function openStallDay() {
    var s = session.stall;
    if (!s || s.opened || s.done) return;
    var g = stallGame(), lv = stallLevel(s.level);
    var day = lv.days[s.day];
    var r = stallSim(lv, day, s.pricePence, s.made);
    var rec = { day: day.day, label: day.label, weather: day.weatherLabel, pricePence: s.pricePence, made: s.made };
    Object.keys(r).forEach(function (k) { rec[k] = r[k]; });
    s.days.push(rec);
    s.opened = true;
    var fb = [];
    if (r.profit > 0) fb.push(fill(pickSeq(g.feedbackProfit, "profit"), { profit: fmt(r.profit) }));
    else if (r.profit === 0) fb.push(fill(pickSeq(g.feedbackBreakEven, "even"), { zero: fmt(0) }));
    else fb.push(fill(pickSeq(g.feedbackLoss, "loss"), { loss: fmt(-r.profit) }));
    if (r.leftover > 0) fb.push(fill(pickSeq(g.feedbackLeftover, "left"), { leftover: r.leftover }));
    else if (r.missed > 0) fb.push(fill(pickSeq(g.feedbackSoldOut, "soldout"), { missed: r.missed }));
    else fb.push(pickSeq(g.feedbackAllSoldNoMissed, "allsold"));
    s.dayFeedback = fb;
    render();
    focusEl("#pt-stall-result");
  }
  function nextStallDay() {
    var s = session.stall;
    if (!s || !s.opened) return;
    if (s.day + 1 >= 5) {
      s.done = true;
      bumpCount("stallFinished", 1);
      if (stallTotals(s.days).profit > 0) bumpCount("stallProfit", 1);
      render();
      focusEl("#pt-stall-summary");
      return;
    }
    s.day += 1;
    s.opened = false;
    s.dayFeedback = null;
    render();
  }
  function newStallRun() {
    var s = session.stall;
    if (!s) return;
    var lv = stallLevel(s.level), d = lv.defaultRun || {};
    var runNo = s.runNo + 1;
    s.day = 0; s.opened = false; s.days = []; s.done = false; s.dayFeedback = null;
    s.pricePence = d.pricePence || s.pricePence;
    s.made = d.made || s.made;
    s.runNo = runNo; s.comparing = false; s.fair = null; s.savedRun1 = false;
    render();
  }
  function keepStallRun1() {
    var s = session.stall;
    if (!s || !s.done) return;
    stallRun1 = {
      level: s.level,
      days: s.days.map(function (d) { var c = {}; Object.keys(d).forEach(function (k) { c[k] = d[k]; }); return c; }),
      totals: stallTotals(s.days)
    };
    s.savedRun1 = true;
    render();
  }
  function compareStallRuns() {
    var s = session.stall;
    if (!s || !s.done || !stallRun1 || stallRun1.level !== s.level) return;
    var g = stallGame();
    var priceChanged = false, madeChanged = false;
    for (var i = 0; i < 5; i++) {
      if (stallRun1.days[i].pricePence !== s.days[i].pricePence) priceChanged = true;
      if (stallRun1.days[i].made !== s.days[i].made) madeChanged = true;
    }
    var lv = stallLevel(s.level);
    function ft(k) { return lv[k] != null ? lv[k] : g[k]; }
    var labels = ft("fairTestChangedLabels") || {};
    var msg;
    if (priceChanged && madeChanged) msg = fill(ft("fairTestFeedbackMany"), { changed: labels.both || "two things" });
    else if (priceChanged) msg = fill(ft("fairTestFeedbackOne"), { changed: labels.price || "the price" });
    else if (madeChanged) msg = fill(ft("fairTestFeedbackOne"), { changed: labels.made || "how many cups you made" });
    else msg = ft("fairTestFeedbackNone");
    s.fair = msg;
    s.comparing = true;
    bumpCount("stallFairTest", 1);
    render();
    focusEl("#pt-stall-compare");
  }
  function answerBreakEven(choice) {
    var s = session.stall;
    if (!s) return;
    var lv = stallLevel(s.level);
    var prompts = lv.breakEvenPrompts || [];
    var q = prompts[s.be.idx % prompts.length];
    if (!q) return;
    s.be.picked = choice;
    var ok = String(choice) === String(q.answer);
    s.be.ok = ok;
    if (ok) {
      s.be.msg = fill(pickSeq(lv.breakEvenFeedbackRight, "beRight"), { answer: q.answer });
      bumpCount("stallFairTest", 1);
    } else {
      s.be.msg = pickSeq(lv.breakEvenFeedbackWrong, "beWrong");
    }
    render();
    focusEl("#pt-be-fb");
  }

  function stallChoiceButtons(values, current, act, labelFn) {
    return values.map(function (v) {
      var on = v === current;
      return '<button type="button" class="pt-btn pt-ms-choice' + (on ? " pt-btn-teal" : "") + '" data-act="' + act +
        '" data-p="' + v + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(labelFn(v)) + "</button>";
    }).join("");
  }

  /* Inline SVG profit bar chart. series: [{ name, values:[5], colour, isRun2 }] */
  function stallChart(series, lv, grouped) {
    var ch = lv.chart || {};
    var W = 600, H = 320, L = 78, R = 14, T = 34, B = 58;
    var plotW = W - L - R, plotH = H - T - B;
    var all = [];
    series.forEach(function (sr) { sr.values.forEach(function (v) { all.push(v); }); });
    var maxV = Math.max.apply(null, all.concat([0]));
    var minV = Math.min.apply(null, all.concat([0]));
    var step = 500;
    var span = Math.max(maxV - minV, 1);
    if (span > 4000) step = 1000;
    if (span > 9000) step = 2000;
    var top = Math.ceil(maxV / step) * step;
    var bot = Math.floor(minV / step) * step;
    if (top === 0 && bot === 0) top = step;
    if (top === maxV && maxV > 0) top += step; /* room for labels above tallest bar */
    if (bot === minV && minV < 0) bot -= step;
    function y(v) { return T + (top - v) / (top - bot) * plotH; }
    var zeroY = y(0);
    var cats = ch.xCategories || ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    var slot = plotW / 5;
    var out = [];
    out.push('<svg class="pt-stall-chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' +
      esc(grouped ? (ch.ariaLabel || "A bar chart comparing profit each day for Run 1 and Run 2") : (ch.ariaLabel || "A bar chart of profit for each of the five days")) +
      '" focusable="false">');
    out.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#ffffff"/>');
    /* gridlines and axis labels */
    for (var gv = bot; gv <= top; gv += step) {
      if (gv === 0) continue;
      var gy = y(gv);
      out.push('<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + gy.toFixed(1) + '" stroke="#d5e4e0" stroke-width="1"/>');
      out.push('<text x="' + (L - 8) + '" y="' + (gy + 6).toFixed(1) + '" text-anchor="end" font-size="17" fill="#1a1a1a">' + esc(stallProfitText(gv)) + "</text>");
    }
    out.push('<text x="' + (L - 8) + '" y="' + (zeroY + 6).toFixed(1) + '" text-anchor="end" font-size="17" font-weight="700" fill="#1a1a1a">£0</text>');
    for (var d = 0; d < 5; d++) {
      var cx = L + slot * d + slot / 2;
      var n = series.length;
      var bw = grouped ? Math.min(38, slot * 0.36) : Math.min(58, slot * 0.55);
      series.forEach(function (sr, si) {
        var v = sr.values[d];
        var bx = n === 1 ? cx - bw / 2 : cx - bw * n / 2 - 2 + si * (bw + 4);
        var neg = v < 0;
        var colour = grouped ? (sr.isRun2 ? "#d9822b" : "#0f4c45") : (neg ? "#d9822b" : "#0f4c45");
        var vy = y(v);
        var bh = Math.abs(vy - zeroY);
        if (v !== 0) {
          out.push('<rect x="' + bx.toFixed(1) + '" y="' + Math.min(vy, zeroY).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) +
            '" fill="' + colour + '" stroke="#0f4c45" stroke-width="' + (colour === "#d9822b" ? "1.5" : "0") + '"/>');
        }
        var ly = neg ? Math.max(vy, zeroY) + 20 : Math.min(vy, zeroY) - 7;
        out.push('<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle" font-size="' + (grouped ? 15 : 18) +
          '" font-weight="700" fill="#1a1a1a">' + esc(stallProfitText(v)) + "</text>");
      });
      var short = String(cats[d] || "").slice(0, 3);
      out.push('<text x="' + cx.toFixed(1) + '" y="' + (H - B + 26) + '" text-anchor="middle" font-size="18" fill="#1a1a1a">' + esc(short) + "</text>");
    }
    /* zero line on top of bars */
    out.push('<line x1="' + L + '" y1="' + zeroY.toFixed(1) + '" x2="' + (W - R) + '" y2="' + zeroY.toFixed(1) + '" stroke="#1a1a1a" stroke-width="2.5"/>');
    out.push('<line x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + (H - B) + '" stroke="#1a1a1a" stroke-width="1.5"/>');
    if (grouped) {
      out.push('<rect x="' + L + '" y="6" width="18" height="18" fill="#0f4c45"/><text x="' + (L + 24) + '" y="21" font-size="17" fill="#1a1a1a">Run 1</text>');
      out.push('<rect x="' + (L + 90) + '" y="6" width="18" height="18" fill="#d9822b" stroke="#0f4c45" stroke-width="1.5"/><text x="' + (L + 114) + '" y="21" font-size="17" fill="#1a1a1a">Run 2</text>');
    } else if (minV < 0) {
      out.push('<rect x="' + L + '" y="6" width="18" height="18" fill="#0f4c45"/><text x="' + (L + 24) + '" y="21" font-size="17" fill="#1a1a1a">Profit</text>');
      out.push('<rect x="' + (L + 90) + '" y="6" width="18" height="18" fill="#d9822b" stroke="#0f4c45" stroke-width="1.5"/><text x="' + (L + 114) + '" y="21" font-size="17" fill="#1a1a1a">Loss (below £0)</text>');
    }
    out.push("</svg>");
    return '<figure class="pt-stall-fig"><figcaption class="pt-stall-cap">' + esc(ch.title || "Profit each day") + "</figcaption>" + out.join("") +
      '<p class="pt-sub pt-stall-fignote">The table above shows the same numbers.</p></figure>';
  }


  /* Narrow screens: stacked day cards so no table needs sideways scrolling. */
  function stallStack(lv, days, caption) {
    var weather = !!lv.showForecast;
    var t = stallTotals(days);
    function pv(v) { return v < 0 ? fmt(-v) : fmt(v); }
    function card(title, sub, d, isTotal) {
      var rows = [];
      if (!isTotal) rows.push(["Price", fmt(d.pricePence)], ["Made", d.made]);
      rows.push(["Sold", d.sold], ["Left over", d.leftover], ["Money in", fmt(d.income)], ["Costs", fmt(d.cost)]);
      rows.push([d.profit < 0 ? "Loss" : "Profit", pv(d.profit)]);
      return '<div class="pt-stack-card' + (isTotal ? " is-total" : "") + (d.profit < 0 ? " is-loss" : "") + '"><p class="pt-stack-h">' + esc(title) +
        (sub ? ' <span class="pt-stack-sub">' + esc(sub) + "</span>" : "") + "</p><dl>" +
        rows.map(function (r) { return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl></div>";
    }
    return '<div class="pt-stack" role="group" aria-label="' + esc(caption) + '"><p class="pt-stack-cap">' + esc(caption) + "</p>" +
      days.map(function (d) { return card(d.label, weather ? d.weather : "", d, false); }).join("") +
      card("5 days", "", t, true) + "</div>";
  }
  function stallCompareStack(r1, r2, caption) {
    function pv(v) { return v < 0 ? fmt(-v) : fmt(v); }
    function side(name, d, cls) {
      return '<div class="pt-stack-side ' + cls + '"><p class="pt-stack-run">' + name + "</p><dl>" +
        "<div><dt>Price</dt><dd>" + esc(fmt(d.pricePence)) + "</dd></div><div><dt>Made</dt><dd>" + d.made + "</dd></div>" +
        "<div><dt>" + (d.profit < 0 ? "Loss" : "Profit") + "</dt><dd>" + esc(pv(d.profit)) + "</dd></div></dl></div>";
    }
    function tot(name, t, cls) {
      return '<div class="pt-stack-side ' + cls + '"><p class="pt-stack-run">' + name + "</p><dl><div><dt>" + (t.profit < 0 ? "Loss" : "Profit") + "</dt><dd>" +
        esc(pv(t.profit)) + "</dd></div></dl></div>";
    }
    var cards = [];
    for (var i = 0; i < 5; i++) {
      cards.push('<div class="pt-stack-card"><p class="pt-stack-h">' + esc(r1.days[i].label) + ' <span class="pt-stack-sub">' + esc(r1.days[i].weather) + "</span></p>" +
        '<div class="pt-stack-pair">' + side("Run 1", r1.days[i], "is-r1") + side("Run 2", r2.days[i], "is-r2") + "</div></div>");
    }
    cards.push('<div class="pt-stack-card is-total"><p class="pt-stack-h">5 days</p><div class="pt-stack-pair">' + tot("Run 1", r1.totals, "is-r1") + tot("Run 2", r2.totals, "is-r2") + "</div></div>");
    return '<div class="pt-stack pt-stack-cmp" role="group" aria-label="' + esc(caption) + '">' + cards.join("") + "</div>";
  }

  function stallTable(lv, days, caption) {
    var cols = (lv.table && lv.table.columns) || ["Day", "Price", "Made", "Sold", "Left over", "Money in", "Costs", "Profit"];
    var weather = cols.indexOf("Weather") >= 0;
    var t = stallTotals(days);
    var head = cols.map(function (c) { return '<th scope="col">' + esc(c) + "</th>"; }).join("");
    var rows = days.map(function (d) {
      return '<tr><th scope="row">' + esc(d.label) + "</th>" + (weather ? "<td>" + esc(d.weather) + "</td>" : "") +
        "<td>" + esc(fmt(d.pricePence)) + "</td><td>" + d.made + "</td><td>" + d.sold + "</td><td>" + d.leftover + "</td><td>" +
        esc(fmt(d.income)) + "</td><td>" + esc(fmt(d.cost)) + "</td><td>" + esc(stallProfitText(d.profit)) + "</td></tr>";
    }).join("");
    var foot = '<tr><th scope="row">5 days</th>' + (weather ? "<td></td>" : "") + "<td></td><td>" + t.made + "</td><td>" + t.sold + "</td><td>" + t.leftover +
      "</td><td>" + esc(fmt(t.income)) + "</td><td>" + esc(fmt(t.cost)) + "</td><td>" + esc(stallProfitText(t.profit)) + "</td></tr>";
    return '<div class="pt-table-wrap pt-wide-only" tabindex="0" role="region" aria-label="' + esc(caption) + '"><table class="pt-table"><caption>' + esc(caption) +
      "</caption><thead><tr>" + head + "</tr></thead><tbody>" + rows + '</tbody><tfoot>' + foot + "</tfoot></table></div>" + stallStack(lv, days, caption);
  }

  function stallCompareTable(lv, r1, r2) {
    var rows = [];
    for (var i = 0; i < 5; i++) {
      var a = r1.days[i], b = r2.days[i];
      rows.push('<tr><th scope="row">' + esc(a.label) + "</th><td>" + esc(a.weather) + "</td><td>" + esc(fmt(a.pricePence)) + "</td><td>" + a.made +
        "</td><td>" + esc(stallProfitText(a.profit)) + '</td><td class="pt-cmp-r2">' + esc(fmt(b.pricePence)) + "</td><td>" + b.made +
        "</td><td>" + esc(stallProfitText(b.profit)) + "</td></tr>");
    }
    var t1 = r1.totals, t2 = r2.totals;
    var foot = '<tr><th scope="row">5 days</th><td></td><td></td><td></td><td>' + esc(stallProfitText(t1.profit)) + '</td><td class="pt-cmp-r2"></td><td></td><td>' +
      esc(stallProfitText(t2.profit)) + "</td></tr>";
    var cap = lv.compareTitle || stallGame().compareTitle || "Run 1 and Run 2 side by side";
    return '<div class="pt-table-wrap pt-wide-only" tabindex="0" role="region" aria-label="Run 1 and Run 2 side by side"><table class="pt-table pt-cmp-table">' +
      "<thead>" +
      '<tr><th scope="col" rowspan="2">Day</th><th scope="col" rowspan="2">Weather</th><th scope="colgroup" colspan="3" class="pt-cmp-h1">Run 1</th><th scope="colgroup" colspan="3" class="pt-cmp-h2">Run 2</th></tr>' +
      '<tr><th scope="col">Price</th><th scope="col">Made</th><th scope="col">Profit</th><th scope="col" class="pt-cmp-r2">Price</th><th scope="col">Made</th><th scope="col">Profit</th></tr>' +
      "</thead><tbody>" + rows.join("") + "</tbody><tfoot>" + foot + "</tfoot></table></div>" + stallCompareStack(r1, r2, cap);
  }

  function breakEvenBlock(s, lv) {
    var prompts = lv.breakEvenPrompts || [];
    if (!prompts.length) return "";
    var q = prompts[s.be.idx % prompts.length];
    var answered = s.be.picked != null;
    var choices = (q.choices || []).map(function (c) {
      var cls = "pt-btn pt-ms-choice";
      if (answered && s.be.ok && String(c) === String(q.answer)) cls += " pt-btn-teal";
      return '<button type="button" class="' + cls + '" data-act="be-pick" data-id="' + esc(c) + '"' +
        (answered && s.be.ok ? " disabled" : "") + ' aria-pressed="' + (String(s.be.picked) === String(c) ? "true" : "false") + '">' + esc(c) + " cups</button>";
    }).join("");
    var fb = "";
    if (answered) {
      fb = '<div class="pt-fb ' + (s.be.ok ? "is-ok" : "is-fix") + '" id="pt-be-fb" tabindex="-1"><p>' + esc(s.be.msg) + "</p>" +
        (s.be.ok ? '<ul class="pt-be-working">' + (q.working || []).map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
    }
    var hint = s.be.hint ? '<div class="pt-hint"><p>' + esc(q.hint) + "</p></div>" : "";
    var nextBtn = "";
    if (answered && s.be.ok && s.be.idx + 1 < prompts.length) nextBtn = '<button type="button" class="pt-btn pt-btn-teal" data-act="be-next">Next break-even check</button>';
    else if (answered && s.be.ok) nextBtn = '<button type="button" class="pt-btn" data-act="be-next">Try the checks again</button>';
    return '<section class="pt-be" aria-labelledby="pt-be-h"><h3 class="pt-h" id="pt-be-h">Break-even check ' + ((s.be.idx % prompts.length) + 1) + " of " + prompts.length + "</h3>" +
      "<p>" + esc(lv.breakEvenIntro || "") + "</p>" +
      '<div class="pt-prompt-box"><p>' + esc(q.prompt) + "</p></div>" +
      '<div class="pt-ms-choices" role="group" aria-label="Choose how many cups">' + choices + "</div>" + fb + hint +
      '<div class="pt-bar">' + (!s.be.hint && !(answered && s.be.ok) ? '<button type="button" class="pt-btn" data-act="be-hint">Show a hint</button>' : "") + nextBtn + "</div>" +
      (lv.breakEvenNote ? '<p class="pt-sub">' + esc(lv.breakEvenNote) + "</p>" : "") + "</section>";
  }

  function viewStall() {
    if (!session.stall) startStall();
    var g = stallGame();
    var s = session.stall;
    var lv = stallLevel(s.level);
    var L = g.labels || {};
    var days = lv.days || [];
    var day = days[s.day] || {};
    var compare = !!lv.compareRuns;
    var hasRun1 = compare && stallRun1 && stallRun1.level === s.level;
    var html = '<div class="pt-panel pt-stall"><h2 class="pt-h">' + esc(g.title) + "</h2>" +
      "<p>" + esc(g.intro) + "</p>" +
      '<p class="pt-ts-fictional">' + esc(g.fictionalNote || "") + " " + esc(g.deterministicNote || "") + "</p>" +
      levelPicker("stall", s.level) +
      '<h3 class="pt-h pt-ms-lvtitle">' + esc(lv.title || "") + ' <span class="pt-ms-lvl">' + esc(lv.label || "") + "</span></h3>" +
      "<p>" + esc(lv.blurb || "") + "</p>" +
      '<p class="pt-sub">' + esc(lv.unitCostText || "") + " " + esc(lv.fixedCostText || "") + "</p>";

    if (compare && hasRun1) {
      html += '<p class="pt-ms-runpill">Run 1 is kept for this visit. ' + (s.runNo > 1 ? "This is Run 2." : (s.done ? "Press Start Run 2 when you are ready." : "You are on Run 1.")) + "</p>";
    }

    if (!s.done) {
      html += '<p class="pt-progress">Day ' + (s.day + 1) + " of 5 · " + esc(day.label || "") + "</p>";
      if (lv.showForecast) {
        html += '<div class="pt-forecast"><span class="pt-forecast-ic" aria-hidden="true">' + esc(day.icon || "") + "</span><div><strong>Morning forecast: " +
          esc(day.weatherLabel || "") + "</strong><p>" + esc(day.forecastText || "") + "</p>" +
          (lv.forecastNote ? '<p class="pt-sub" style="margin:0">' + esc(lv.forecastNote) + "</p>" : "") + "</div></div>";
      }
      if (!s.opened) {
        html += '<fieldset class="pt-ms-field"><legend>' + esc(g.priceLabel || "Price for each one") + "</legend>" +
          '<div class="pt-ms-choices">' + stallChoiceButtons(lv.priceOptionsPence || [], s.pricePence, "stall-price", function (v) { return fmt(v); }) + "</div></fieldset>" +
          '<fieldset class="pt-ms-field"><legend>' + esc(g.makeLabel || "How many to make") + " (" + esc(lv.itemNamePlural || "") + ")</legend>" +
          '<div class="pt-ms-choices">' + stallChoiceButtons(lv.makeOptions || [], s.made, "stall-made", function (v) { return String(v); }) + "</div></fieldset>" +
          '<p class="pt-ms-plan">Your plan for ' + esc(day.label || "today") + ": " + esc(fmt(s.pricePence)) + " each, " + s.made + " " + esc(s.made === 1 ? lv.itemName : lv.itemNamePlural) + ".</p>" +
          '<div class="pt-bar"><button type="button" class="pt-btn pt-btn-teal" data-act="stall-open">' + esc(g.openDayButton || "Open the stall") + "</button></div>";
      } else {
        var r = s.days[s.days.length - 1];
        var facts = [
          [g.priceLabel || "Price", fmt(r.pricePence)],
          ["Made", r.made + " " + (r.made === 1 ? lv.itemName : lv.itemNamePlural)],
          [L.demand || "Customers who wanted one", r.demand],
          [L.sold || "Sold", r.sold],
          [L.leftover || "Left over", r.leftover],
          ["Customers who missed out", r.missed],
          [L.income || "Money in (income)", fmt(r.income)],
          [L.cost || "Costs", fmt(r.cost)],
          [r.profit < 0 ? (L.loss || "Loss") : (L.profit || "Profit"), r.profit < 0 ? fmt(-r.profit) : fmt(r.profit)]
        ];
        html += '<section class="pt-day-result' + (r.profit < 0 ? " is-loss" : "") + '" id="pt-stall-result" tabindex="-1" aria-labelledby="pt-stall-result-h">' +
          '<h3 class="pt-h" id="pt-stall-result-h">' + esc(g.dayResultTitle || "End of the day") + ": " + esc(r.label) +
          (lv.showForecast ? " (" + esc(r.weather) + ")" : "") + "</h3>" +
          '<dl class="pt-facts">' + facts.map(function (f) { return "<div><dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd></div>"; }).join("") + "</dl>" +
          '<p class="pt-sub" style="margin:.3rem 0">' + esc(g.profitRule || "") + "</p>" +
          '<div class="pt-fb ' + (r.profit < 0 ? "is-fix" : "is-ok") + '">' + (s.dayFeedback || []).map(function (m) { return "<p>" + esc(m) + "</p>"; }).join("") + "</div>" +
          (lv.dailyReflection ? '<p class="pt-reflect">💭 ' + esc(lv.dailyReflection) + "</p>" : "") +
          "</section>" +
          '<div class="pt-bar"><button type="button" class="pt-btn pt-btn-teal" data-act="stall-next">' +
          esc(s.day + 1 >= 5 ? "See my 5 days" : (g.nextDayButton || "Next day")) + "</button></div>";
      }
      if (s.days.length && !s.opened) {
        html += stallTable(lv, s.days, "So far this run");
      } else if (s.days.length > 1 && s.opened) {
        html += stallTable(lv, s.days, "So far this run");
      }
    } else {
      var t = stallTotals(s.days);
      var sum = t.profit > 0 ? fill(g.runSummaryProfit, { profit: fmt(t.profit) }) :
        t.profit === 0 ? fill(g.runSummaryBreakEven, { zero: fmt(0) }) : fill(g.runSummaryLoss, { loss: fmt(-t.profit) });
      html += '<section class="pt-day-result' + (t.profit < 0 ? " is-loss" : "") + '" id="pt-stall-summary" tabindex="-1"><h3 class="pt-h">' +
        esc(g.runResultTitle || "Your 5 days") + (compare ? (hasRun1 && s.runNo > 1 ? " (Run 2)" : " (Run 1)") : "") + "</h3>" +
        '<div class="pt-fb ' + (t.profit < 0 ? "is-fix" : "is-ok") + '"><p>' + esc(sum) + "</p></div></section>";
      if (s.comparing && hasRun1) {
        var r2 = { days: s.days, totals: t };
        html += '<section id="pt-stall-compare" tabindex="-1" class="pt-compare"><h3 class="pt-h">' + esc(lv.compareTitle || g.compareTitle || "Run 1 and Run 2 side by side") + "</h3>" +
          stallCompareTable(lv, stallRun1, r2);
        if ((lv.chart || {}).show) {
          html += stallChart([
            { name: "Run 1", values: stallRun1.days.map(function (d) { return d.profit; }) },
            { name: "Run 2", values: s.days.map(function (d) { return d.profit; }), isRun2: true }
          ], lv, true);
        }
        html += '<div class="pt-fb is-ok"><p><strong>' + esc(lv.fairTestIntro || g.fairTestIntro || "") + "</strong> " + esc(s.fair || "") + "</p></div>" +
          '<ul class="pt-reflect-list">' + (lv.fairTestPrompts || g.fairTestPrompts || []).map(function (q) { return "<li>" + esc(q) + "</li>"; }).join("") + "</ul></section>";
      } else {
        html += stallTable(lv, s.days, g.runResultTitle || "Your 5 days");
        if ((lv.chart || {}).show) {
          html += stallChart([{ name: "Profit", values: s.days.map(function (d) { return d.profit; }) }], lv, false);
        }
      }
      if (lv.showDemandTableAfterRun && lv.demandTable) {
        html += '<div class="pt-table-wrap"><table class="pt-table"><caption>How many customers wanted a ' + esc(lv.itemName || "one") + " at each price</caption>" +
          '<thead><tr><th scope="col">Price</th><th scope="col">Customers who wanted one</th></tr></thead><tbody>' +
          lv.demandTable.map(function (row) { return '<tr><th scope="row">' + esc(row.priceText || fmt(row.pricePence)) + "</th><td>" + esc(row.customersWant) + "</td></tr>"; }).join("") +
          "</tbody></table></div>";
      }
      if (lv.demandRuleText) html += '<p class="pt-sub">' + esc(lv.demandRuleText) + "</p>";
      var refl = lv.endReflection || g.endReflection || [];
      if (refl.length) html += '<h3 class="pt-h pt-ms-lvtitle">Think about it</h3><ul class="pt-reflect-list">' + refl.map(function (q) { return "<li>" + esc(q) + "</li>"; }).join("") + "</ul>";
      var acts = [];
      if (compare) {
        if (!hasRun1) {
          if (s.savedRun1) acts.push('<p class="pt-ms-runpill">Run 1 is kept. Start Run 2 and try changing one thing.</p>');
          else acts.push('<button type="button" class="pt-btn pt-btn-teal" data-act="stall-keep">' + esc(lv.saveRunButton || g.saveRunButton || "Keep this run as Run 1") + "</button>");
        } else if (s.runNo > 1 && !s.comparing) {
          acts.push('<button type="button" class="pt-btn pt-btn-teal" data-act="stall-compare">' + esc(lv.compareButton || g.compareButton || "Compare Run 1 and Run 2") + "</button>");
        }
        }
      acts.push('<button type="button" class="pt-btn' + (acts.length ? "" : " pt-btn-teal") + '" data-act="stall-new">' +
        esc(compare && hasRun1 && s.runNo <= 1 ? "Start Run 2" : (g.newRunButton || "Try another 5 days")) + "</button>");
      html += '<div class="pt-bar">' + acts.join("") + "</div>";
      if (compare && g.compareRunsNote) html += '<p class="pt-sub">' + esc(g.compareRunsNote) + "</p>";
      if (compare) html += breakEvenBlock(s, lv);
    }
    var gloss = g.glossary || {};
    var gk = Object.keys(gloss);
    if (gk.length) {
      html += '<details class="pt-gloss"><summary>Word list</summary><dl>' + gk.map(function (k) { return "<dt>" + esc(k) + "</dt><dd>" + esc(gloss[k]) + "</dd>"; }).join("") + "</dl></details>";
    }
    html += "</div>" + backToZoneBar("stall");
    return html;
  }

  /* ===== Reusable basket-with-budget component =====
     Driven by items, budgetPence, guests and required. The item list/basket (basketItemsHtml)
     is kept separate from the budget maths (basketTotals) and the budget check (basketBudgetCheck),
     so a later game (Best Buy Detective) can reuse the item cards and basket with a different check. */
  function basketUnitPrice(item, effects) {
    var price = parseInt(item.pricePence, 10) || 0;
    (effects || []).forEach(function (ef) {
      if (!ef || ef.type !== "itemPriceDelta") return;
      var match = (ef.itemId && ef.itemId === item.id) || (ef.tag && (item.tags || []).indexOf(ef.tag) >= 0);
      if (match) price += parseInt(ef.deltaPence, 10) || 0;
    });
    return price;
  }
  function basketItemCost(item, guests, effects) {
    var unit = basketUnitPrice(item, effects);
    return item.pricingType === "perPerson" ? unit * guests : unit;
  }
  function basketTotals(cfg) {
    /* cfg: { items, basket:[ids], guests, budgetPence, effects } */
    var lines = [];
    var total = 0;
    (cfg.items || []).forEach(function (it) {
      if (cfg.basket.indexOf(it.id) < 0) return;
      var cost = basketItemCost(it, cfg.guests, cfg.effects);
      total += cost;
      lines.push({ item: it, cost: cost, unit: basketUnitPrice(it, cfg.effects) });
    });
    return { lines: lines, total: total, left: cfg.budgetPence - total, over: Math.max(0, total - cfg.budgetPence) };
  }
  function basketChecklist(cfg) {
    /* returns [{ label, category, min, count, ok }] */
    return (cfg.required || []).map(function (rq) {
      var count = 0;
      (cfg.items || []).forEach(function (it) { if (cfg.basket.indexOf(it.id) >= 0 && it.category === rq.category) count += 1; });
      return { label: rq.label, category: rq.category, min: rq.min || 1, count: count, ok: count >= (rq.min || 1) };
    });
  }
  function basketBudgetCheck(totals, checklist, budgetPence) {
    var missing = checklist.filter(function (c) { return !c.ok; }).map(function (c) { return c.label; });
    var status = totals.total > budgetPence ? "over" : (totals.total === budgetPence ? "on" : "under");
    return { status: status, missing: missing, valid: status !== "over" && missing.length === 0, empty: totals.lines.length === 0 };
  }
  function basketItemsHtml(cfg, categories, labels, actPrefix) {
    return (categories || []).map(function (cat) {
      var its = (cfg.items || []).filter(function (it) { return it.category === cat.id; });
      if (!its.length) return "";
      return '<section class="pt-bk-cat" aria-labelledby="pt-bk-cat-' + esc(cat.id) + '"><h4 class="pt-bk-cat-h" id="pt-bk-cat-' + esc(cat.id) + '"><span aria-hidden="true">' +
        esc(cat.icon || "") + "</span> " + esc(cat.label) + "</h4>" +
        '<div class="pt-bk-grid">' + its.map(function (it) {
          var on = cfg.basket.indexOf(it.id) >= 0;
          var unit = basketUnitPrice(it, cfg.effects);
          var per = it.pricingType === "perPerson";
          var cost = basketItemCost(it, cfg.guests, cfg.effects);
          var priceTxt = per ? fmt(unit) + " " + (labels.perPersonLabel || "per person") + " · " + fmt(cost) + " for " + cfg.guests : fmt(unit) + " " + (labels.flatLabel || "for the party");
          return '<button type="button" class="pt-bk-item' + (on ? " is-in" : "") + '" data-act="' + actPrefix + '-toggle" data-id="' + esc(it.id) +
            '" aria-pressed="' + (on ? "true" : "false") + '">' +
            '<span class="pt-bk-ic" aria-hidden="true">' + esc(it.icon || "") + "</span>" +
            '<span class="pt-bk-name">' + esc(it.name) + "</span>" +
            '<span class="pt-bk-price">' + esc(priceTxt) + "</span>" +
            (it.note ? '<span class="pt-bk-note">' + esc(it.note) + "</span>" : "") +
            '<span class="pt-bk-state">' + (on ? "✓ In your basket" : "+ Tap to add") + "</span></button>";
        }).join("") + "</div></section>";
    }).join("");
  }
  function basketSummaryHtml(cfg, totals, checklist, labels, checklistTitle) {
    var over = totals.left < 0;
    var list = totals.lines.length
      ? '<ul class="pt-bk-list">' + totals.lines.map(function (ln) {
          return '<li><span>' + esc(ln.item.icon || "") + " " + esc(ln.item.name) +
            (ln.item.pricingType === "perPerson" ? ' <span class="pt-bk-calc">(' + cfg.guests + " × " + esc(fmt(ln.unit)) + ")</span>" : "") +
            '</span><span class="pt-bk-amt">' + esc(fmt(ln.cost)) + "</span>" +
            '<button type="button" class="pt-btn pt-takeout pt-bk-remove" data-act="party-toggle" data-id="' + esc(ln.item.id) + '" aria-label="Remove ' + esc(ln.item.name) + ' from basket">' + binIcon() + "</button></li>";
        }).join("") + "</ul>"
      : '<p class="pt-sub">' + esc(labels.emptyText || "Your basket is empty. Tap items to add them.") + "</p>";
    return '<div class="pt-bk-summary' + (over ? " is-over" : "") + '">' +
      '<h3 class="pt-h pt-ms-lvtitle">' + esc(labels.basketLabel || "Your basket") + "</h3>" + list +
      '<dl class="pt-bk-totals">' +
      "<div><dt>" + esc(labels.budgetLabel || "Budget") + "</dt><dd>" + esc(fmt(cfg.budgetPence)) + "</dd></div>" +
      "<div><dt>" + esc(labels.guestsLabel || "Guests") + "</dt><dd>" + cfg.guests + "</dd></div>" +
      '<div class="pt-bk-total"><dt>' + esc(labels.totalLabel || "Total") + '</dt><dd id="pt-bk-total">' + esc(fmt(totals.total)) + "</dd></div>" +
      '<div class="pt-bk-left' + (over ? " is-over" : "") + '"><dt>' + esc(over ? (labels.overLabel || "Over by") : (labels.leftLabel || "Left to spend")) + '</dt><dd id="pt-bk-left">' +
      esc(fmt(Math.abs(totals.left))) + "</dd></div></dl>" +
      '<h4 class="pt-bk-cat-h">' + esc(checklistTitle || "Checklist") + '</h4><ul class="pt-bk-check">' +
      checklist.map(function (c) {
        return '<li class="' + (c.ok ? "is-ok" : "") + '"><span aria-hidden="true">' + (c.ok ? "✓" : "○") + "</span> " + esc(c.label) +
          '<span class="pt-sr">' + (c.ok ? " (done)" : " (not yet)") + "</span></li>";
      }).join("") + "</ul></div>";
  }

  /* ===== Party Budget Puzzle ===== */
  function partyGame() { return DATA.games.party || {}; }
  function partyLevel(n) { return (partyGame().levels || {})[String(n)] || {}; }
  function startParty(level) {
    level = clampLevel(level || (current() && current().levels.party) || 1);
    var lv = partyLevel(level);
    session.party = {
      level: level, basket: [], guests: lv.guests, effects: [],
      estimate: null, estimateMsg: null, checked: false, result: null,
      planOk: false, finished: false, twistOffered: false, twist: null, twistMsg: null, twistSolved: false
    };
    setLevelTried("party", level);
  }
  function partyCfg() {
    var p = session.party, lv = partyLevel(p.level);
    return { items: lv.items || [], basket: p.basket, guests: p.guests, budgetPence: lv.budgetPence, effects: p.effects, required: lv.required || [] };
  }
  function checkParty() {
    var p = session.party, g = partyGame(), lv = partyLevel(p.level);
    var cfg = partyCfg();
    var totals = basketTotals(cfg);
    var checklist = basketChecklist(cfg);
    var chk = basketBudgetCheck(totals, checklist, cfg.budgetPence);
    var msgs = [];
    p.checked = true;
    if (chk.empty) {
      msgs.push((g.feedback && g.feedback.empty) || "Tap some items to start your party.");
      p.result = { ok: false, msgs: msgs, status: "empty" };
      render(); focusEl("#pt-party-fb");
      return;
    }
    if (p.estimate && !p.twist) {
      var right = p.estimate === chk.status;
      msgs.push(right ? pickSeq(g.estimateFeedbackRight, "estRight") : pickSeq(g.estimateFeedbackWrong, "estWrong"));
    }
    if (p.twist) {
      if (chk.valid) {
        msgs.push(lv.twistSolvedTemplate || "You changed your plan and stayed within budget.");
        if (!p.twistSolved) { p.twistSolved = true; bumpCount("partyTwistSolved", 1); }
      } else {
        if (chk.status === "over") msgs.push(fill(lv.twistStillOverTemplate || g.overBudgetTemplate, { over: fmt(totals.over) }));
        if (chk.missing.length) msgs.push(fill(g.missingRequiredTemplate, { missing: chk.missing.join(", ") }));
      }
    } else {
      if (chk.status === "over") msgs.push(fill(g.overBudgetTemplate, { over: fmt(totals.over) }));
      if (chk.missing.length) msgs.push(fill(g.missingRequiredTemplate, { missing: chk.missing.join(", ") }));
      if (chk.valid) {
        msgs.push(chk.status === "on" ? g.exactBudgetTemplate : fill(g.underBudgetTemplate, { left: fmt(totals.left) }));
        msgs.push(pickSeq(g.feedback && g.feedback.planned, "planned"));
        if (!p.planOk) bumpCount("partyPlanned", 1);
      } else if (chk.status === "over") {
        var om = g.feedback && g.feedback.over;
        if (om) msgs.push(pickSeq(om, "planned"));
      }
    }
    if (chk.valid && !p.twist) p.planOk = true;
    p.result = { ok: chk.valid, msgs: msgs, status: chk.status, over: chk.status === "over" };
    render();
    focusEl("#pt-party-fb");
  }
  function applyTwist(id) {
    var p = session.party, lv = partyLevel(p.level);
    var tw = (lv.twists || []).filter(function (t) { return t.id === id; })[0];
    if (!tw || !p.planOk) return;
    var ef = tw.effect || {};
    p.twist = tw;
    p.effects = [ef];
    p.guests = ef.type === "guests" ? (parseInt(ef.guests, 10) || lv.guests) : lv.guests;
    p.checked = false; p.result = null; p.estimate = null; p.estimateMsg = null;
    render();
    focusEl("#pt-twist-box");
  }

  function viewParty() {
    if (!session.party) startParty();
    var g = partyGame(), p = session.party, lv = partyLevel(p.level);
    var cfg = partyCfg();
    var totals = basketTotals(cfg);
    var checklist = basketChecklist(cfg);
    var labels = {
      basketLabel: g.basketLabel, budgetLabel: g.budgetLabel, guestsLabel: g.guestsLabel, totalLabel: g.totalLabel,
      leftLabel: g.leftLabel, overLabel: g.overLabel, perPersonLabel: g.perPersonLabel, flatLabel: g.flatLabel,
      emptyText: g.feedback && g.feedback.empty
    };
    var html = '<div class="pt-panel pt-party"><h2 class="pt-h">' + esc(g.title) + "</h2>" +
      "<p>" + esc(g.intro) + "</p>" +
      '<p class="pt-ts-fictional">' + esc(g.fictionalNote || "") + "</p>" +
      levelPicker("party", p.level) +
      '<h3 class="pt-h pt-ms-lvtitle">' + esc(lv.title || "") + ' <span class="pt-ms-lvl">' + esc(lv.label || "") + "</span></h3>" +
      "<p>" + esc(lv.blurb || "") + "</p>" +
      '<p class="pt-sub">' + esc(lv.guestsNote || "") + (lv.perPersonExplain ? " " + esc(lv.perPersonExplain) : "") + "</p>" +
      '<p class="pt-hint">' + esc(g.tapHint || "Tap an item to add it. Tap it again to take it out.") + "</p>";
    if (p.twist) {
      html += '<section class="pt-twist" id="pt-twist-box" tabindex="-1"><h3 class="pt-h pt-ms-lvtitle">Twist: ' + esc(p.twist.title) + "</h3><p>" + esc(p.twist.text) + "</p>" +
        '<p class="pt-sub" style="margin:0">' + esc(lv.twistKeepPlanNote || "") + (p.twist.hint ? " Hint: " + esc(p.twist.hint) : "") + "</p></section>";
    }
    html += '<div class="pt-bk">' +
      '<div class="pt-bk-items">' + basketItemsHtml(cfg, g.categories, labels, "party") + "</div>" +
      '<div class="pt-bk-side">' + basketSummaryHtml(cfg, totals, checklist, labels, g.checklistTitle) + "</div></div>";

    if (!p.twist) {
      html += '<section class="pt-estimate"><p>' + esc(g.estimatePrompt || "") + '</p><div class="pt-ms-choices" role="group" aria-label="Your guess">' +
        (g.estimateChoices || []).map(function (c) {
          var on = p.estimate === c.id;
          return '<button type="button" class="pt-btn pt-ms-choice' + (on ? " pt-btn-teal" : "") + '" data-act="party-estimate" data-id="' + esc(c.id) +
            '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(c.label) + "</button>";
        }).join("") + "</div></section>";
    }
    if (p.result) {
      html += '<div class="pt-fb ' + (p.result.ok ? "is-ok" : "is-fix") + '" id="pt-party-fb" tabindex="-1">' +
        p.result.msgs.map(function (m) { return "<p>" + esc(m) + "</p>"; }).join("") + "</div>";
    }
    var acts = [];
    if (!p.finished) {
      acts.push('<button type="button" class="pt-btn pt-btn-teal" data-act="party-check">' + esc(g.checkButton || "Check my party") + "</button>");
      if (p.result && !p.result.ok) acts.push('<button type="button" class="pt-btn" data-act="party-keep">' + esc(g.keepPlanningButton || "Keep planning") + "</button>");
      if (p.planOk && !p.twist && (lv.twists || []).length && lv.twistTrigger === "button") {
        acts.push('<button type="button" class="pt-btn pt-btn-orange" data-act="party-twist-open">' + esc(lv.twistButton || "Ready for a twist?") + "</button>");
      }
      if (p.planOk || p.twistSolved) acts.push('<button type="button" class="pt-btn" data-act="party-finish">' + esc(g.finishButton || "Finish my party") + "</button>");
    } else {
      acts.push('<button type="button" class="pt-btn pt-btn-teal" data-act="party-restart">Plan another party</button>');
    }
    html += '<div class="pt-bar">' + acts.join("") + "</div>";
    if (p.twistOffered && !p.twist && !p.finished) {
      html += '<section class="pt-twist" id="pt-twist-pick" tabindex="-1"><p>' + esc(lv.twistIntro || "") + '</p><div class="pt-ms-choices">' +
        (lv.twists || []).map(function (t) { return '<button type="button" class="pt-btn" data-act="party-twist" data-id="' + esc(t.id) + '">' + esc(t.title) + "</button>"; }).join("") +
        "</div></section>";
    }
    if (p.finished) {
      html += '<div class="pt-fb is-ok"><p>' + esc(pickFixed(g.feedback && g.feedback.planned)) + "</p><p>" + esc(g.comparePrompt || "") + "</p></div>";
    }
    html += "</div>" + backToZoneBar("party");
    return html;
  }
  function pickFixed(a) { return Array.isArray(a) ? (a[0] || "") : (a || ""); }

  function focusEl(sel) {
    var el = document.querySelector(sel);
    if (el) { el.setAttribute("tabindex", "-1"); try { el.focus({ preventScroll: false }); } catch (e) { el.focus(); } }
  }
  function ptFocusKey() {
    var el = document.activeElement;
    if (!el || !root.contains(el) || !el.getAttribute) return null;
    var act = el.getAttribute("data-act");
    if (!act) return null;
    var k = '[data-act="' + act + '"]';
    ["data-id", "data-p", "data-n"].forEach(function (a) { if (el.hasAttribute(a)) k += "[" + a + '="' + el.getAttribute(a) + '"]'; });
    return k;
  }

  /* ---------- bind + drag ---------- */
  function addCoin(p) {
    var t = session.till;
    if (!t) return;
    p = parseInt(p, 10);
    var c = COINS.filter(function (x) { return x.p === p; })[0];
    if (!c) return;
    var found = t.tray.filter(function (x) { return x.p === p; })[0];
    if (found) found.n += 1;
    else t.tray.push({ p: c.p, label: c.label, n: 1 });
    t.feedback = null;
    render();
  }
  function bind(box) {
    box.addEventListener("click", function (e) {
      var goEl = e.target.closest("[data-go]");
      var act = e.target.closest("[data-act]");
      if (act && act.getAttribute("data-act") === "unplace") {
        e.preventDefault();
        e.stopPropagation();
        delete session.need.placed[act.getAttribute("data-id")];
        session.need.done = false;
        session.need.lastMark = null;
        render();
        return;
      }
      if (act && act.getAttribute("data-act") === "reset") {
        e.preventDefault();
        doReset();
        return;
      }
      if (act) {
        e.preventDefault();
        handleAct(act);
        return;
      }
      if (goEl) {
        e.preventDefault();
        session.focusHeading = true;
        go(goEl.getAttribute("data-go"));
      }
    });
    bindDrag(box);
  }
  function handleAct(el) {
    var act = el.getAttribute("data-act");
    var id = el.getAttribute("data-id");
    var n = el.getAttribute("data-n");
    var p = el.getAttribute("data-p");
    var i = el.getAttribute("data-i");
    if (act === "dismiss-break") { session.breakDismissed = true; render(); return; }
    if (act === "pick-avatar") {
      if (session.adding || !state.profiles.length) {
        if (state.profiles.length >= 4) return;
        state.profiles.push(emptyProfile(id));
        state.active = state.profiles.length - 1;
        session.adding = false;
      } else {
        ensureProfile().avatar = AVATAR_IDS.indexOf(id) >= 0 ? id : DEFAULT_AVATAR;
      }
      writeState();
      markVisit();
      render();
      return;
    }
    if (act === "add-profile") {
      session.adding = true;
      var liveEl = document.getElementById("pt-live");
      if (liveEl) liveEl.textContent = copy("copy.addProfile", "Add a character") + ".";
      return;
    }
    if (act === "switch") {
      state.active = parseInt(i, 10) || 0;
      writeState();
      session = { startedAt: Date.now() };
      render();
      return;
    }
    if (act === "level") {
      n = clampLevel(n);
      var curV = parseView();
      if (curV === "till") startTill(n);
      else if (curV === "save") startSave(n);
      else if (curV === "need") startNeed(n);
      else if (curV === "rush") startRush(n);
      else if (curV === "mystery") startMystery(n);
      else if (curV === "trick") startTrick(n);
      else if (curV === "stall") { startStall(n); if (n !== 3) stallRun1 = null; }
      else if (curV === "party") startParty(n);
      render();
      return;
    }
    if (act === "rush-timer") { setRushTimer(id); return; }
    if (act === "rush-hint") {
      if (session.rush) { session.rush.hintShown = true; render(); }
      return;
    }
    if (act === "rush-pick") {
      if (!session.rush || session.rush.answered) return;
      var rq = session.rush.questions[session.rush.idx];
      var rg = DATA.games.rush;
      session.rush.picked = id;
      if (id === rq.answer) {
        session.rush.answered = true;
        session.rush.correctCount += 1;
        session.rush.feedback = { ok: true, msg: pickOne(rg.feedbackRight) };
        if (!session.rush.countedTrick) { session.rush.countedTrick = true; bumpCount("rushQuickTrick", 1); }
      } else {
        session.rush.feedback = { ok: false, msg: pickOne(rg.feedbackWrong) };
      }
      render();
      return;
    }
    if (act === "rush-next") {
      if (!session.rush) return;
      if (session.rush.idx + 1 >= session.rush.questions.length) {
        session.rush.finished = true;
        stopRushTimer();
        if (!session.rush.countedFinish) { session.rush.countedFinish = true; bumpCount("rushFinished", 1); }
      } else {
        session.rush.idx += 1;
        session.rush.picked = null;
        session.rush.answered = false;
        session.rush.hintShown = false;
        session.rush.feedback = null;
        session.rush.countedTrick = false;
      }
      render();
      return;
    }
    if (act === "rush-restart") {
      startRush(session.rush ? session.rush.level : 1, session.rush ? session.rush.timerId : "off");
      render();
      return;
    }
    if (act === "mys-add") { addMysteryCoin(p); return; }
    if (act === "mys-remove") {
      if (session.mystery) {
        session.mystery.placed.splice(parseInt(i, 10), 1);
        session.mystery.feedback = null;
        render();
      }
      return;
    }
    if (act === "mys-clear") {
      if (session.mystery) { session.mystery.placed = []; session.mystery.feedback = null; render(); }
      return;
    }
    if (act === "mys-check") { checkMystery(); return; }
    if (act === "mys-next") {
      if (session.mystery) {
        var mLen = (DATA.games.mystery.levels[String(session.mystery.level)].puzzles || []).length;
        session.mystery.idx = (session.mystery.idx + 1) % mLen;
        session.mystery.placed = [];
        session.mystery.feedback = null;
        session.mystery.solvedWays = [];
        session.mystery.solvedTexts = [];
        session.mystery.countedSolve = false;
        session.mystery.countedSecond = false;
        render();
      }
      return;
    }
    if (act === "ts-toggle") {
      if (session.trick && !session.trick.allFound) {
        session.trick.selected[id] = !session.trick.selected[id];
        session.trick.spotFeedback = null;
        render();
      }
      return;
    }
    if (act === "ts-check") { checkTrickHotspots(); return; }
    if (act === "ts-wise") { pickTrickWise(id); return; }
    if (act === "ts-next") {
      if (session.trick) {
        var tLen = (DATA.games.trick.levels[String(session.trick.level)].scenarios || []).length;
        session.trick.idx = (session.trick.idx + 1) % tLen;
        session.trick.selected = {};
        session.trick.checked = false;
        session.trick.allFound = false;
        session.trick.spotFeedback = null;
        session.trick.foundHotspots = [];
        session.trick.wisePick = null;
        session.trick.wiseDone = false;
        session.trick.wiseFeedback = null;
        session.trick.countedSpot = false;
        session.trick.countedWise = false;
        render();
      }
      return;
    }
    if (act === "add-coin") { addCoin(p); return; }
    if (act === "remove-coin") {
      session.till.tray.splice(parseInt(i, 10), 1);
      session.till.feedback = null;
      render();
      return;
    }
    if (act === "clear-till") { session.till.tray = []; session.till.feedback = null; render(); return; }
    if (act === "check-till") { checkTill(); return; }
    if (act === "next-till") {
      var rounds = (DATA.games.till.levels[String(session.till.level)].rounds || []).length;
      session.till.round = (session.till.round + 1) % rounds;
      session.till.tray = [];
      session.till.feedback = null;
      render();
      return;
    }
    if (act === "pick-goal") {
      if (session.save.week > 0) return;
      session.save.goalId = id;
      var gl = saveGoal();
      session.save.goalPence = gl && gl.pence;
      render();
      return;
    }
    if (act === "pick-week") {
      session.save.weekly = parseInt(p, 10);
      render();
      return;
    }
    if (act === "play-week") { playWeek(); return; }
    if (act === "restart-save") { startSave(session.save.level); render(); return; }
    if (act === "event-keep") { resolveEvent(true); return; }
    if (act === "event-spend") { resolveEvent(false); return; }
    if (act === "pick-plan") {
      session.save.planPick = id;
      if (!(current() && current().counts.plansCompared)) bumpCount("plansCompared", 1);
      render();
      return;
    }
    if (act === "sel-card") {
      session.need.selected = id;
      render();
      var liveEl2 = document.getElementById("pt-live");
      if (liveEl2) liveEl2.textContent = (needCardById(id) && needCardById(id).hint) || "";
      return;
    }
    if (act === "drop-jar") {
      if (session.need.selected) placeNeedCard(session.need.selected, id);
      return;
    }
    if (act === "finish-need") {
      var lv = DATA.games.need.levels[String(session.need.level)] || {};
      if (lv.surprise && !session.need.surprise) {
        session.need.surprise = true;
        render();
        return;
      }
      session.need.done = true;
      bumpCount("needFinished", 1);
      setFlag("playedNeed");
      if (lv.budgetPence && spentNeed() <= lv.budgetPence) bumpCount("needUnderBudget", 1);
      var covered = needCards().some(function (c) { return c.othersNeed && session.need.placed[c.id] === "need"; });
      if (covered) bumpCount("coveredOthersNeed", 1);
      render();
      return;
    }
    if (act === "restart-need") { startNeed(session.need.level); render(); return; }
    if (act === "reflect") { session.need.reflect = id; render(); return; }
    /* Phase 3: Market Square */
    if (act === "stall-price") { if (session.stall && !session.stall.opened) { session.stall.pricePence = parseInt(p, 10); render(); } return; }
    if (act === "stall-made") { if (session.stall && !session.stall.opened) { session.stall.made = parseInt(p, 10); render(); } return; }
    if (act === "stall-open") { openStallDay(); return; }
    if (act === "stall-next") { nextStallDay(); return; }
    if (act === "stall-new") { newStallRun(); return; }
    if (act === "stall-keep") { keepStallRun1(); return; }
    if (act === "stall-compare") { compareStallRuns(); return; }
    if (act === "be-pick") { answerBreakEven(id); return; }
    if (act === "be-hint") { if (session.stall) { session.stall.be.hint = true; render(); } return; }
    if (act === "be-next") {
      if (session.stall) {
        var beLen = (stallLevel(session.stall.level).breakEvenPrompts || []).length || 1;
        session.stall.be = { idx: (session.stall.be.idx + 1) % beLen, picked: null, ok: null, hint: false };
        render();
      }
      return;
    }
    if (act === "party-toggle") {
      if (session.party) {
        var bi = session.party.basket.indexOf(id);
        if (bi >= 0) session.party.basket.splice(bi, 1); else session.party.basket.push(id);
        session.party.checked = false;
        session.party.result = null;
        render();
        var lvEl = document.getElementById("pt-live");
        if (lvEl) {
          var tt = basketTotals(partyCfg());
          lvEl.textContent = (bi >= 0 ? "Taken out. " : "Added. ") + "Total " + fmt(tt.total) + ". " +
            (tt.left < 0 ? "Over by " + fmt(-tt.left) : "Left to spend " + fmt(tt.left)) + ".";
        }
      }
      return;
    }
    if (act === "party-estimate") { if (session.party) { session.party.estimate = id; render(); } return; }
    if (act === "party-check") { if (session.party) checkParty(); return; }
    if (act === "party-keep") {
      if (session.party) { session.party.result = null; render(); var first = root.querySelector(".pt-bk-item"); if (first) first.focus(); }
      return;
    }
    if (act === "party-twist-open") { if (session.party && session.party.planOk) { session.party.twistOffered = true; render(); focusEl("#pt-twist-pick"); } return; }
    if (act === "party-twist") { applyTwist(id); return; }
    if (act === "party-finish") { if (session.party) { session.party.finished = true; session.party.twistOffered = false; render(); } return; }
    if (act === "party-restart") { if (session.party) { startParty(session.party.level); render(); } return; }
  }
  function doReset() {
    if (!window.confirm(copy("copy.resetConfirm", "Clear the progress saved on this device?"))) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    state = { v: 1, active: 0, profiles: [] };
    session = { startedAt: Date.now() };
    stallRun1 = null;
    go("map");
    render();
    var liveEl = document.getElementById("pt-live");
    if (liveEl) liveEl.textContent = copy("copy.resetDone", "Cleared.");
  }

  function bindDrag(box) {
    var drag = null;
    box.addEventListener("dragstart", function (e) {
      var coin = e.target.closest("[data-act='add-coin']");
      var mcoin = e.target.closest("[data-act='mys-add']");
      var card = e.target.closest("[data-act='sel-card']");
      if (coin) {
        e.dataTransfer.setData("text/plain", "coin:" + coin.getAttribute("data-p"));
        e.dataTransfer.effectAllowed = "copy";
        drag = { kind: "coin", p: coin.getAttribute("data-p") };
      } else if (mcoin) {
        e.dataTransfer.setData("text/plain", "mys:" + mcoin.getAttribute("data-p"));
        e.dataTransfer.effectAllowed = "copy";
        drag = { kind: "mys", p: mcoin.getAttribute("data-p") };
      } else if (card) {
        e.dataTransfer.setData("text/plain", "card:" + card.getAttribute("data-id"));
        e.dataTransfer.effectAllowed = "move";
        drag = { kind: "card", id: card.getAttribute("data-id") };
      } else {
        e.preventDefault();
      }
    });
    box.addEventListener("dragend", function () { drag = null; clearHot(); });
    box.addEventListener("dragover", function (e) {
      var drop = e.target.closest("[data-drop]");
      if (!drop) return;
      e.preventDefault();
      drop.classList.add("is-hot");
    });
    box.addEventListener("dragleave", function (e) {
      var drop = e.target.closest("[data-drop]");
      if (drop) drop.classList.remove("is-hot");
    });
    box.addEventListener("drop", function (e) {
      var drop = e.target.closest("[data-drop]");
      if (!drop) return;
      e.preventDefault();
      clearHot();
      var raw = "";
      try { raw = e.dataTransfer.getData("text/plain") || ""; } catch (err) {}
      if (raw.indexOf("coin:") === 0) addCoin(raw.slice(5));
      else if (raw.indexOf("mys:") === 0 && drop.getAttribute("data-drop") === "mystery-tray") addMysteryCoin(raw.slice(4));
      else if (raw.indexOf("card:") === 0 && drop.getAttribute("data-drop") === "jar" && session.need) {
        placeNeedCard(raw.slice(5), drop.getAttribute("data-id"));
      } else if (drag && drag.kind === "coin") addCoin(drag.p);
      else if (drag && drag.kind === "card" && drop.getAttribute("data-drop") === "jar") {
        placeNeedCard(drag.id, drop.getAttribute("data-id"));
      }
      drag = null;
    });
    var ptr = null;
    box.addEventListener("pointerdown", function (e) {
      var coin = e.target.closest("[data-act='add-coin']");
      var card = e.target.closest("[data-act='sel-card']");
      if (!coin && !card) return;
      if (e.pointerType === "mouse") return;
      ptr = {
        kind: coin ? "coin" : "card",
        p: coin && coin.getAttribute("data-p"),
        id: card && card.getAttribute("data-id"),
        x: e.clientX, y: e.clientY, moved: false, ghost: null
      };
    });
    box.addEventListener("pointermove", function (e) {
      if (!ptr) return;
      var dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
      if (!ptr.moved && (dx * dx + dy * dy) > 64) {
        ptr.moved = true;
        ptr.ghost = document.createElement("div");
        ptr.ghost.textContent = ptr.kind === "coin" ? "coin" : "card";
        ptr.ghost.style.cssText = "position:fixed;z-index:9;pointer-events:none;padding:.4rem .7rem;background:#d9822b;color:#1e1206;font-weight:700;border-radius:8px;";
        document.body.appendChild(ptr.ghost);
      }
      if (ptr.ghost) {
        ptr.ghost.style.left = (e.clientX + 8) + "px";
        ptr.ghost.style.top = (e.clientY + 8) + "px";
      }
    });
    function endPtr(e) {
      if (!ptr) return;
      if (ptr.ghost && ptr.ghost.parentNode) ptr.ghost.parentNode.removeChild(ptr.ghost);
      if (ptr.moved) {
        e.preventDefault();
        var drop = document.elementFromPoint(e.clientX, e.clientY);
        drop = drop && drop.closest("[data-drop]");
        if (drop && ptr.kind === "coin" && drop.getAttribute("data-drop") === "tray") addCoin(ptr.p);
        else if (drop && ptr.kind === "card" && drop.getAttribute("data-drop") === "jar") {
          placeNeedCard(ptr.id, drop.getAttribute("data-id"));
        }
      }
      ptr = null;
    }
    box.addEventListener("pointerup", endPtr);
    box.addEventListener("pointercancel", endPtr);
    function clearHot() {
      box.querySelectorAll(".is-hot").forEach(function (n) { n.classList.remove("is-hot"); });
    }
  }

  window.addEventListener("hashchange", function () { render(); });
  bind(root);
  if (!parseView() || parseView() === "map") {
    if (!location.hash) history.replaceState(null, "", "#map");
  }
  render();
})();
