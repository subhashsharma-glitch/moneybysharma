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
  var FEWEST = [2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
  var AVATAR_IDS = (DATA.avatars || []).map(function (a) { return a.id; });
  var BADGE_IDS = (DATA.badges || []).map(function (b) { return b.id; });

  var state = loadState();
  var session = {};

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
  function clampLevel(n) {
    n = parseInt(n, 10);
    if (n === 2 || n === 3) return n;
    return 1;
  }
  function num(n) {
    n = parseInt(n, 10);
    return isFinite(n) && n > 0 ? Math.min(n, 9999) : 0;
  }
  function sanitizeProfile(p) {
    p = p || {};
    var levels = p.levels || {};
    var counts = p.counts || {};
    return {
      avatar: AVATAR_IDS.indexOf(p.avatar) >= 0 ? p.avatar : "piggy",
      levels: { till: clampLevel(levels.till), save: clampLevel(levels.save), need: clampLevel(levels.need) },
      badges: Array.isArray(p.badges) ? p.badges.filter(function (id) { return BADGE_IDS.indexOf(id) >= 0; }).slice(0, 20) : [],
      counts: {
        changeCorrect: num(counts.changeCorrect),
        goalsReached: num(counts.goalsReached),
        needFinished: num(counts.needFinished)
      }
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
    return sanitizeProfile({ avatar: avatar || "piggy" });
  }
  function current() {
    if (!state.profiles.length) return null;
    return state.profiles[state.active] || state.profiles[0];
  }
  function ensureProfile() {
    if (!state.profiles.length) {
      state.profiles.push(emptyProfile("piggy"));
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
    awardBadges(p);
    writeState();
  }
  function setLevelTried(game, level) {
    var p = ensureProfile();
    p.levels[game] = Math.max(p.levels[game] || 1, clampLevel(level));
    writeState();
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
      piggy: '<ellipse cx="48" cy="62" rx="28" ry="20" fill="#f4c6b5" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="48" cy="42" r="22" fill="#f4c6b5" stroke="#0f4c45" stroke-width="3"/>' +
        '<ellipse cx="26" cy="28" rx="9" ry="11" fill="#f4c6b5" stroke="#0f4c45" stroke-width="3"/>' +
        '<ellipse cx="70" cy="28" rx="9" ry="11" fill="#f4c6b5" stroke="#0f4c45" stroke-width="3"/>' +
        '<ellipse cx="48" cy="50" rx="10" ry="7" fill="#d9822b"/>' +
        '<circle cx="40" cy="38" r="2.4" fill="#0f4c45"/><circle cx="56" cy="38" r="2.4" fill="#0f4c45"/>',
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
      rabbit: '<ellipse cx="48" cy="66" rx="24" ry="18" fill="#f4c6b5" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="48" cy="50" r="18" fill="#f4c6b5" stroke="#0f4c45" stroke-width="3"/>' +
        '<ellipse cx="36" cy="22" rx="6" ry="18" fill="#f4c6b5" stroke="#0f4c45" stroke-width="3"/>' +
        '<ellipse cx="60" cy="22" rx="6" ry="18" fill="#f4c6b5" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="42" cy="48" r="2.2" fill="#0f4c45"/><circle cx="54" cy="48" r="2.2" fill="#0f4c45"/>',
      hedgehog: '<ellipse cx="48" cy="58" rx="30" ry="22" fill="#d9822b" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M22 50l8-22 10 16 10-20 10 20 10-16 8 22" fill="none" stroke="#0f4c45" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="36" cy="62" r="2.2" fill="#0f4c45"/><ellipse cx="28" cy="66" rx="6" ry="4" fill="#f4c6b5"/>',
      cat: '<ellipse cx="48" cy="62" rx="26" ry="20" fill="#e7f2ef" stroke="#0f4c45" stroke-width="3"/>' +
        '<circle cx="48" cy="46" r="20" fill="#e7f2ef" stroke="#0f4c45" stroke-width="3"/>' +
        '<path d="M30 40V22l16 14M66 40V22L50 36" fill="#e7f2ef" stroke="#0f4c45" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="40" cy="46" r="2.2" fill="#0f4c45"/><circle cx="56" cy="46" r="2.2" fill="#0f4c45"/>' +
        '<path d="M48 52v6M28 54h12M56 54h12" stroke="#0f4c45" stroke-width="2" stroke-linecap="round"/>'
    };
    return '<svg class="pt-av-svg" width="' + size + '" height="' + size + '" viewBox="0 0 96 96" aria-hidden="true" focusable="false">' +
      (body[id] || body.piggy) + "</svg>";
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
      /* Corner Shop */
      '<g transform="translate(40,250)">' +
      '<rect x="8" y="40" width="150" height="100" rx="4" fill="#fff" stroke="#0f4c45" stroke-width="3"/>' +
      '<path d="M0 48h166l-12-36H12z" fill="#d9822b" stroke="#0f4c45" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="28" y="70" width="44" height="36" fill="#e7f2ef" stroke="#0f4c45" stroke-width="2"/>' +
      '<rect x="88" y="70" width="44" height="70" fill="#0f4c45"/>' +
      '<circle cx="124" cy="108" r="4" fill="#d9822b"/>' +
      '</g>' +
      /* Market fountain */
      '<g transform="translate(330,250)">' +
      '<circle cx="70" cy="70" r="48" fill="#b8d4cf" stroke="#0f4c45" stroke-width="3"/>' +
      '<circle cx="70" cy="70" r="22" fill="#e7f2ef" stroke="#0f4c45" stroke-width="2"/>' +
      '<rect x="64" y="30" width="12" height="40" fill="#0f4c45"/>' +
      '<ellipse cx="70" cy="28" rx="14" ry="8" fill="#7eb6ad"/>' +
      '</g>' +
      /* Number Lab */
      '<g transform="translate(590,300)">' +
      '<rect x="0" y="20" width="140" height="90" rx="6" fill="#e7f2ef" stroke="#0f4c45" stroke-width="3"/>' +
      '<rect x="20" y="0" width="24" height="30" fill="#0f4c45"/>' +
      '<rect x="18" y="40" width="44" height="28" fill="#fff" stroke="#0f4c45" stroke-width="2"/>' +
      '<circle cx="100" cy="56" r="16" fill="#fff" stroke="#0f4c45" stroke-width="2"/>' +
      '<path d="M92 56h16M100 48v16" stroke="#0f4c45" stroke-width="2"/>' +
      '</g>' +
      /* Detective lamp */
      '<g transform="translate(150,360)">' +
      '<rect x="70" y="20" width="10" height="70" fill="#0f4c45"/>' +
      '<circle cx="75" cy="16" r="14" fill="#f7e27a" stroke="#0f4c45" stroke-width="2"/>' +
      '<path d="M20 90h80" stroke="#0f4c45" stroke-width="4" stroke-linecap="round"/>' +
      '</g>' +
      /* piggy on the hill */
      '<g transform="translate(600,70) scale(0.7)">' +
      '<ellipse cx="48" cy="62" rx="30" ry="22" fill="#f4c6b5" stroke="#0f4c45" stroke-width="3"/>' +
      '<circle cx="48" cy="42" r="24" fill="#f4c6b5" stroke="#0f4c45" stroke-width="3"/>' +
      '<ellipse cx="48" cy="50" rx="11" ry="8" fill="#d9822b"/>' +
      '<circle cx="39" cy="38" r="2.5" fill="#0f4c45"/><circle cx="57" cy="38" r="2.5" fill="#0f4c45"/>' +
      '</g>' +
      '</svg>';
  }

  function hintFor(view) {
    if (view === "map") return copy("hints.map", copy("copy.welcome", ""));
    if (view === "avatar") return copy("hints.avatar", "");
    if (view === "badges") return copy("hints.badges", "");
    if (DATA.hints && DATA.hints[view]) return DATA.hints[view];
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
      btn("", "avatar", av + (p ? " " + esc(avatarLabel(p.avatar)) : esc(copy("copy.avatarTitle", "Pick an animal")))),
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
  function phNote() {
    if (!DATA.placeholder) return "";
    return '<p class="pt-ph">Some wording on this preview is still marked PLACEHOLDER, ready for Pocket’s finished copy.</p>';
  }
  function live(msg) {
    return '<div class="pt-live" id="pt-live" aria-live="polite">' + esc(msg || "") + "</div>";
  }

  function render() {
    var view = parseView();
    var inner = "";
    if (view === "avatar") inner = viewAvatar();
    else if (view === "badges") inner = viewBadges();
    else if (view === "till") inner = viewTill();
    else if (view === "save") inner = viewSave();
    else if (view === "need") inner = viewNeed();
    else if (view === "shop") inner = viewZone("corner-shop");
    else if (view === "hill") inner = viewZone("piggy-hill");
    else if (view === "soon-market" || view === "market-square") inner = viewSoon("market-square");
    else if (view === "soon-detective" || view === "detective-lane") inner = viewSoon("detective-lane");
    else if (view === "soon-lab" || view === "number-lab") inner = viewSoon("number-lab");
    else inner = viewMap();
    root.innerHTML = guide(view) + toolbar(view) + live() + inner + phNote();
    var heading = root.querySelector("h2, h1");
    if (heading) heading.setAttribute("tabindex", "-1");
    if (heading && session.focusHeading) {
      heading.focus();
      session.focusHeading = false;
    }
  }

  function zoneById(id) {
    return (DATA.zones || []).filter(function (z) { return z.id === id; })[0];
  }
  function viewMap() {
    var zones = DATA.zones || [];
    var items = zones.map(function (z) {
      var soon = !z.games || !z.games.length;
      var target = z.id === "corner-shop" ? "shop" : z.id === "piggy-hill" ? "hill" :
        z.id === "market-square" ? "soon-market" : z.id === "detective-lane" ? "soon-detective" :
        z.id === "number-lab" ? "soon-lab" : "map";
      return '<li><button type="button" class="pt-zone pt-z-' + esc(z.id) + (soon ? " is-soon" : "") +
        '" data-go="' + target + '">' + esc(z.name) +
        (soon ? "<span>Coming soon</span>" : "<span>" + esc(z.blurb) + "</span>") +
        "</button></li>";
    }).join("");
    var g = DATA.galleryLink || {};
    var off = '<p class="pt-offmap"><a href="' + esc(g.href || "../#meet-the-kids") + '">' +
      esc(g.label || copy("copy.galleryLink", "Kids' Gallery")) + "</a>" +
      (g.blurb ? " — " + esc(g.blurb) : "") + "</p>";
    return '<h2 class="pt-h">' + esc(copy("copy.townName", "Pocket Town")) + "</h2>" +
      '<p class="pt-sub">' + esc(copy("copy.welcome", "")) + "</p>" +
      '<p class="pt-sub">' + esc(copy("copy.practiceNote", "")) + "</p>" +
      '<div class="pt-map-wrap">' + mapArt() +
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
      "<p>" + esc(copy("copy.comingSoon", "This part of town is coming soon.")) + "</p>" +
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
      switches = '<p class="pt-sub">' + esc(copy("copy.switchProfile", "Switch animal")) + "</p>" +
        '<div class="pt-profiles">' + state.profiles.map(function (pr, i) {
          var on = i === state.active ? " pt-btn-teal" : "";
          return '<button type="button" class="pt-btn' + on + '" data-act="switch" data-i="' + i + '">' +
            avatarSvg(pr.avatar, 28) + " " + esc(avatarLabel(pr.avatar)) + "</button>";
        }).join("") + "</div>";
    }
    var add = state.profiles.length < 4
      ? btn("", "avatar", esc(copy("copy.addProfile", "Add another animal")), ' data-act="add-profile"')
      : "";
    return '<div class="pt-panel"><h2 class="pt-h">' + esc(copy("copy.avatarTitle", "Pick an animal")) + "</h2>" +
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
        '<p class="pt-sub">' + (got ? "Earned on this device." : "Progress on this device: " + count + " / " + b.need + ".") +
        "</p></div></div>";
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
    session.till = { level: level, round: 0, tray: [], feedback: null };
    setLevelTried("till", level);
  }
  function tillRound() {
    var g = DATA.games.till;
    var lv = g.levels[String(session.till.level)];
    var rounds = lv.rounds || [];
    return rounds[session.till.round % rounds.length];
  }
  function traySum(tray) {
    return tray.reduce(function (s, c) { return s + c.p * c.n; }, 0);
  }
  function fewestCount(pence) {
    var n = 0, i, p = pence;
    for (i = 0; i < FEWEST.length; i++) {
      n += Math.floor(p / FEWEST[i]);
      p = p % FEWEST[i];
    }
    return n;
  }
  function trayCount(tray) {
    return tray.reduce(function (s, c) { return s + c.n; }, 0);
  }
  function coinButtons(level) {
    var max = level >= 2 ? 2000 : 200;
    return '<div class="pt-coins" role="group" aria-label="Coins and notes">' +
      COINS.filter(function (c) { return c.p <= max; }).map(function (c) {
        var kind = c.kind === "note" ? "note pt-coin-note is-note" : c.kind;
        return '<button type="button" class="pt-coin pt-coin-' + kind + '" draggable="true" data-act="add-coin" data-p="' + c.p + '">' +
          esc(c.label) + "</button>";
      }).join("") + "</div>";
  }
  function trayHtml(tray) {
    var items = tray.map(function (c, i) {
      return "<li><button type=\"button\" class=\"pt-btn\" data-act=\"remove-coin\" data-i=\"" + i + "\" aria-label=\"Remove " + esc(c.label) + "\">" +
        esc(c.label) + (c.n > 1 ? " × " + c.n : "") + " ×</button></li>";
    }).join("");
    return '<div class="pt-tray" data-drop="tray" tabindex="0" aria-label="Your till tray. Drop coins here, or use the coin buttons.">' +
      (items ? "<ul>" + items + "</ul>" : "<p>Tap a coin to add it here. You can also drag it.</p>") +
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
    var target, prompt;
    if (r.mode === "change") {
      target = r.tendered - total;
      prompt = "The customer is buying " + items.map(function (it) { return it.name + " (" + fmt(it.pence) + ")"; }).join(", ") +
        ". That comes to " + fmt(total) + ". They paid " + fmt(r.tendered) + ". Give the change.";
    } else {
      target = total;
      prompt = "Make up " + fmt(total) + " to pay for " + items.map(function (it) { return it.name + " (" + fmt(it.pence) + ")"; }).join(", ") + ".";
      if (r.fewest) prompt += " Try to use the fewest coins you can.";
    }
    var paid = traySum(t.tray);
    var fb = "";
    if (t.feedback) {
      fb = '<div class="pt-fb ' + (t.feedback.ok ? "is-ok" : "is-fix") + '" id="pt-feedback"><p>' +
        esc(t.feedback.msg) + "</p><p class=\"pt-sum\">" + esc(copy("games.till.youPaid", "You counted")) + " " +
        fmt(paid) + ". The till needed " + fmt(target) + ".</p></div>";
    }
    return '<div class="pt-panel"><h2 class="pt-h">' + esc(g.title) + "</h2>" +
      "<p>" + esc(g.intro) + "</p>" +
      "<p>" + esc(copy("copy.madeUpPrices", "")) + "</p>" +
      levelPicker("till", t.level) +
      "<p>" + esc(lv.blurb || "") + "</p>" +
      '<div class="pt-basket"><p><strong>' + esc(prompt) + "</strong></p></div>" +
      coinButtons(t.level) + trayHtml(t.tray) +
      '<p class="pt-sum">In the tray: ' + fmt(paid) + "</p>" + fb +
      '<div class="pt-bar">' +
      '<button type="button" class="pt-btn pt-btn-teal" data-act="check-till">' + esc(g.check || "Check") + "</button>" +
      '<button type="button" class="pt-btn" data-act="clear-till">' + esc(g.clear || "Clear") + "</button>" +
      (t.feedback && t.feedback.ok ? '<button type="button" class="pt-btn pt-btn-orange" data-act="next-till">' + esc(g.next || "Next customer") + "</button>" : "") +
      "</div></div>";
  }
  function checkTill() {
    var t = session.till, r = tillRound(), g = DATA.games.till;
    var items = r.items || [];
    var total = items.reduce(function (s, it) { return s + it.pence; }, 0);
    var target = r.mode === "change" ? r.tendered - total : total;
    var paid = traySum(t.tray);
    var ok = paid === target;
    var msg, fewestOk = true;
    if (!ok) {
      var diff = paid - target;
      msg = g.feedbackWrong + " " + (diff > 0 ? "That is " + fmt(diff) + " too much." : "That is " + fmt(-diff) + " too little.");
    } else if (r.fewest) {
      fewestOk = trayCount(t.tray) <= fewestCount(target);
      msg = fewestOk ? g.feedbackFewestYes : g.feedbackFewestNo;
    } else {
      msg = g.feedbackRight;
    }
    t.feedback = { ok: ok, msg: msg };
    if (ok) bumpCount("changeCorrect", 1);
    render();
    var liveEl = document.getElementById("pt-live");
    if (liveEl) liveEl.textContent = msg;
    var fb = document.getElementById("pt-feedback");
    if (fb) fb.focus ? (fb.setAttribute("tabindex", "-1"), fb.focus()) : null;
  }

  /* ---------- Save-Up ---------- */
  function goalsFor(level) {
    var g = DATA.games.save;
    var lv = g.levels[String(level)] || {};
    var max = lv.maxGoalPence || 99999;
    return (g.goals || []).filter(function (goal) { return goal.pence <= max; });
  }
  function startSave(level) {
    level = clampLevel(level || (current() && current().levels.save) || 1);
    var goals = goalsFor(level);
    var lv = DATA.games.save.levels[String(level)] || {};
    var opts = lv.weeklyOptions || [100, 200];
    session.save = {
      level: level,
      goalId: goals[0] && goals[0].id,
      weekly: opts[0],
      week: 0,
      saved: 0,
      savedB: 0,
      history: [0],
      historyB: [0],
      event: null,
      done: false,
      reached: false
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
    var evs = lv.events || [];
    for (var i = 0; i < evs.length; i++) {
      if (evs[i].afterWeek === s.week && (!s.seenEvents || s.seenEvents.indexOf(evs[i].id) < 0)) return evs[i];
    }
    return null;
  }
  function viewSave() {
    if (!session.save) startSave();
    var g = DATA.games.save;
    var s = session.save;
    var lv = g.levels[String(s.level)] || {};
    var goal = saveGoal();
    var opts = lv.weeklyOptions || [100, 200];
    var goals = goalsFor(s.level).map(function (gl) {
      var on = gl.id === s.goalId ? " pt-btn-teal" : "";
      return '<button type="button" class="pt-btn pt-goal' + on + '" data-act="pick-goal" data-id="' + esc(gl.id) + '"' +
        (s.week > 0 ? " disabled" : "") + ">" + esc(gl.name) + " — " + fmt(gl.pence) + "</button>";
    }).join("");
    var weeks = opts.map(function (w) {
      var on = s.weekly === w ? " pt-btn-teal" : "";
      return '<button type="button" class="pt-btn' + on + '" data-act="pick-week" data-p="' + w + '"' +
        (s.week > 0 && lv.chart !== "compare" ? " disabled" : "") + ">" + fmt(w) + " a week</button>";
    }).join("");
    var ev = s.event;
    var evHtml = "";
    if (ev) {
      evHtml = '<div class="pt-fb is-fix" id="pt-feedback"><p><strong>' + esc(ev.title) + "</strong></p><p>" + esc(ev.body) + "</p>" +
        '<div class="pt-bar"><button type="button" class="pt-btn pt-btn-teal" data-act="event-keep">' + esc(g.keep) + "</button>" +
        '<button type="button" class="pt-btn" data-act="event-spend">' + esc(g.spend) + "</button></div></div>";
    }
    var reached = goal && s.saved >= goal.pence;
    var doneHtml = "";
    if (reached && !ev) {
      doneHtml = '<div class="pt-fb is-ok" id="pt-feedback"><p>' + esc(g.youReached) + " " + esc(goal.name) +
        " in " + s.week + " weeks. You saved " + fmt(s.saved) + ".</p></div>";
    }
    var chart = "";
    if (lv.chart === "counters" && goal) {
      var n = Math.max(1, Math.ceil(goal.pence / 100));
      var filled = Math.min(n, Math.floor(s.saved / 100));
      var dots = "";
      for (var i = 0; i < n; i++) dots += '<span class="pt-counter' + (i < filled ? " is-on" : "") + '" aria-hidden="true"></span>';
      chart = '<div class="pt-counters" aria-label="Progress in pounds">' + dots + "</div>";
    } else if (lv.chart === "line" || lv.chart === "compare") {
      chart = saveChart(s, lv, goal);
    }
    var compareNote = lv.chart === "compare" ? "<p>" + esc(g.interestNote) + " The pretend rate in this game is " +
      Math.round((lv.pretendRate || 0) * 100) + "% of one plan each week.</p>" : "";
    return '<div class="pt-panel"><h2 class="pt-h">' + esc(g.title) + "</h2>" +
      "<p>" + esc(g.intro) + "</p>" +
      "<p>" + esc(copy("copy.madeUpPrices", "")) + "</p>" +
      levelPicker("save", s.level) +
      "<p>" + esc(lv.blurb || "") + "</p>" +
      '<p class="pt-sub">Pick a goal</p><div class="pt-goals">' + goals + "</div>" +
      '<p class="pt-sub">How much each week?</p><div class="pt-weeks">' + weeks + "</div>" +
      compareNote +
      '<p class="pt-sum">' + esc(g.weeksLabel) + " " + s.week + " · " + esc(g.savedLabel) + " " + fmt(s.saved) +
      (goal ? " · " + esc(g.leftLabel) + " " + fmt(Math.max(0, goal.pence - s.saved)) : "") + "</p>" +
      chart + evHtml + doneHtml +
      '<div class="pt-bar">' +
      '<button type="button" class="pt-btn pt-btn-teal" data-act="play-week"' + (ev || reached ? " disabled" : "") + ">" +
      esc(g.playWeek) + "</button>" +
      '<button type="button" class="pt-btn" data-act="restart-save">Start again</button>' +
      "</div></div>";
  }
  function saveChart(s, lv, goal) {
    var w = 640, h = 200, pad = 28;
    var maxW = Math.max(8, s.history.length, 12);
    var maxY = Math.max(goal ? goal.pence : 100, s.saved, s.savedB || 0, 100);
    function x(i) { return pad + (i / (maxW - 1)) * (w - pad * 2); }
    function y(v) { return h - pad - (v / maxY) * (h - pad * 2); }
    function path(hist) {
      return hist.map(function (v, i) { return (i ? "L" : "M") + x(i) + " " + y(v); }).join(" ");
    }
    var goalLine = goal ? '<line x1="' + pad + '" y1="' + y(goal.pence) + '" x2="' + (w - pad) + '" y2="' + y(goal.pence) +
      '" stroke="#d9822b" stroke-dasharray="6 4" stroke-width="2"/>' : "";
    var b = lv.chart === "compare" ? '<path d="' + path(s.historyB) + '" fill="none" stroke="#d9822b" stroke-width="3"/>' : "";
    var labelB = lv.chart === "compare" ? '<text x="' + pad + '" y="16" fill="#d9822b" font-size="14">Plan B (with pretend interest) ' + fmt(s.savedB) + "</text>" : "";
    return '<svg class="pt-chart" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="A line showing money saved each week">' +
      '<rect width="' + w + '" height="' + h + '" fill="#fff"/>' + goalLine +
      '<path d="' + path(s.history) + '" fill="none" stroke="#0f4c45" stroke-width="3"/>' + b +
      '<text x="' + pad + '" y="' + (lv.chart === "compare" ? 32 : 16) + '" fill="#0f4c45" font-size="14">Plan A ' + fmt(s.saved) + "</text>" +
      labelB + "</svg>";
  }
  function playWeek() {
    var s = session.save, lv = DATA.games.save.levels[String(s.level)] || {};
    var goal = saveGoal();
    var opts = lv.weeklyOptions || [100, 200];
    var bWeekly = opts[1] || opts[0];
    s.week += 1;
    s.saved += s.weekly;
    if (lv.chart === "compare") {
      var rate = lv.pretendRate || 0;
      s.savedB = Math.round((s.savedB + bWeekly) * (1 + rate));
      s.historyB.push(s.savedB);
    }
    s.history.push(s.saved);
    var ev = pendingEvent();
    if (ev) {
      s.event = ev;
      s.seenEvents = (s.seenEvents || []).concat([ev.id]);
    } else if (goal && s.saved >= goal.pence && !s.reached) {
      s.reached = true;
      bumpCount("goalsReached", 1);
    }
    render();
  }
  function resolveEvent(keep) {
    var s = session.save, ev = s.event, goal = saveGoal();
    if (!ev) return;
    if (keep && ev.pence) {
      if (ev.pence > 0) s.saved += ev.pence;
      /* sale (negative) only if they spend */
    }
    if (!keep && ev.pence && ev.pence < 0) s.saved = Math.max(0, s.saved + ev.pence);
    s.history[s.history.length - 1] = s.saved;
    s.event = null;
    if (goal && s.saved >= goal.pence && !s.reached) {
      s.reached = true;
      bumpCount("goalsReached", 1);
    }
    render();
  }

  /* ---------- Need / Want / Wait ---------- */
  function startNeed(level) {
    level = clampLevel(level || (current() && current().levels.need) || 1);
    session.need = { level: level, placed: {}, selected: null, surprise: false, done: false, reflect: null };
    setLevelTried("need", level);
  }
  function needCards() {
    var lv = DATA.games.need.levels[String(session.need.level)] || {};
    var ids = lv.cardIds || [];
    var all = DATA.games.need.cards || [];
    return ids.map(function (id) {
      return all.filter(function (c) { return c.id === id; })[0];
    }).filter(Boolean);
  }
  function spentNeed() {
    var s = session.need;
    var cards = needCards();
    var n = 0;
    cards.forEach(function (c) {
      var j = s.placed[c.id];
      if (j === "need" || j === "want") n += c.pence || 0;
    });
    if (s.surprise) {
      var lv = DATA.games.need.levels[String(s.level)] || {};
      if (lv.surprise) n += lv.surprise.pence || 0;
    }
    return n;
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
        return "<li><button type=\"button\" class=\"pt-btn\" data-act=\"unplace\" data-id=\"" + esc(c.id) + "\">" +
          esc(c.name) + " ×</button></li>";
      }).join("");
      return '<div class="pt-jar" data-drop="jar" data-id="' + esc(j.id) + '">' +
        '<button type="button" class="pt-btn pt-btn-ghost" data-act="drop-jar" data-id="' + esc(j.id) + '">' +
        esc(j.label) + "</button>" +
        (lis ? "<ul>" + lis + "</ul>" : "") + "</div>";
    }).join("");
    /* The jar itself is a button; inner remove buttons will stopPropagation in bind */
    var budget = "";
    if (lv.budgetPence) {
      var spent = spentNeed();
      var over = spent > lv.budgetPence;
      budget = '<p class="pt-budget">Budget: ' + fmt(lv.budgetPence) + " · Chosen so far: " + fmt(spent) +
        (over ? " — that is over the budget." : "") + "</p>";
    }
    var surprise = "";
    if (s.surprise && lv.surprise) {
      surprise = '<div class="pt-fb is-fix" id="pt-feedback"><p><strong>' + esc(lv.surprise.title) + "</strong></p><p>" +
        esc(lv.surprise.body) + "</p></div>";
    }
    var done = "";
    if (s.done) {
      var talks = cards.filter(function (c) { return s.placed[c.id]; }).map(function (c) {
        return "<li>" + esc(c.name) + " — " + esc(c.talk) + "</li>";
      }).join("");
      var reflect = cards.map(function (c) {
        var on = s.reflect === c.id ? " pt-btn-teal" : "";
        return '<button type="button" class="pt-btn' + on + '" data-act="reflect" data-id="' + esc(c.id) + '">' +
          esc(c.name) + "</button>";
      }).join("");
      done = '<div class="pt-fb is-ok" id="pt-feedback"><p>' + esc(copy("copy.askGrownUp", "")) + "</p>" +
        (talks ? "<ul>" + talks + "</ul>" : "") +
        "<p><strong>" + esc(copy("copy.whichChange", "Which choice would you change?")) + "</strong></p>" +
        '<div class="pt-bar">' + reflect + "</div></div>";
    }
    return '<div class="pt-panel"><h2 class="pt-h">' + esc(g.title) + "</h2>" +
      "<p>" + esc(g.intro) + "</p>" +
      "<p>" + esc(copy("copy.madeUpPrices", "")) + "</p>" +
      levelPicker("need", s.level) +
      "<p>" + esc(lv.blurb || "") + "</p>" +
      budget + surprise +
      '<p class="pt-sub">Tap a card, then tap Need, Want or Wait. You can also drag the card.</p>' +
      '<div class="pt-hand">' + (hand || "<p>Every card is in a jar.</p>") + "</div>" +
      '<div class="pt-jars">' + jars + "</div>" + done +
      '<div class="pt-bar">' +
      '<button type="button" class="pt-btn pt-btn-teal" data-act="finish-need"' +
      (cards.some(function (c) { return !s.placed[c.id]; }) || s.done ? " disabled" : "") + ">" + esc(g.done || "Finish") + "</button>" +
      '<button type="button" class="pt-btn" data-act="restart-need">Start again</button>' +
      "</div></div>";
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
    if (act === "pick-avatar") {
      if (session.adding || !state.profiles.length) {
        if (state.profiles.length >= 4) return;
        state.profiles.push(emptyProfile(id));
        state.active = state.profiles.length - 1;
        session.adding = false;
      } else {
        ensureProfile().avatar = AVATAR_IDS.indexOf(id) >= 0 ? id : "piggy";
      }
      writeState();
      render();
      return;
    }
    if (act === "add-profile") {
      session.adding = true;
      /* stay on avatar; next pick adds */
      var liveEl = document.getElementById("pt-live");
      if (liveEl) liveEl.textContent = copy("copy.addProfile", "Add another animal") + ". Pick one.";
      return;
    }
    if (act === "switch") {
      state.active = parseInt(i, 10) || 0;
      writeState();
      session = {};
      render();
      return;
    }
    if (act === "level") {
      n = clampLevel(n);
      if (parseView() === "till") startTill(n);
      else if (parseView() === "save") startSave(n);
      else if (parseView() === "need") startNeed(n);
      render();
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
      session.till.round += 1;
      session.till.tray = [];
      session.till.feedback = null;
      render();
      return;
    }
    if (act === "pick-goal") {
      if (session.save.week > 0) return;
      session.save.goalId = id;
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
    if (act === "sel-card") {
      session.need.selected = id;
      render();
      var liveEl2 = document.getElementById("pt-live");
      if (liveEl2) liveEl2.textContent = "Card selected. Now choose Need, Want or Wait a day.";
      return;
    }
    if (act === "drop-jar") {
      if (session.need.selected) {
        session.need.placed[session.need.selected] = id;
        session.need.selected = null;
        session.need.done = false;
        render();
      }
      return;
    }
    if (act === "finish-need") {
      session.need.done = true;
      var lv = DATA.games.need.levels[String(session.need.level)] || {};
      if (lv.surprise && !session.need.surprise) session.need.surprise = true;
      bumpCount("needFinished", 1);
      render();
      return;
    }
    if (act === "restart-need") { startNeed(session.need.level); render(); return; }
    if (act === "reflect") { session.need.reflect = id; render(); return; }
  }
  function doReset() {
    if (!window.confirm(copy("copy.resetConfirm", "Clear the animal and badges saved on this device?"))) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    state = { v: 1, active: 0, profiles: [] };
    session = {};
    go("map");
    render();
    var liveEl = document.getElementById("pt-live");
    if (liveEl) liveEl.textContent = copy("copy.resetDone", "Cleared.");
  }

  function bindDrag(box) {
    var drag = null;
    box.addEventListener("dragstart", function (e) {
      var coin = e.target.closest("[data-act='add-coin']");
      var card = e.target.closest("[data-act='sel-card']");
      if (coin) {
        e.dataTransfer.setData("text/plain", "coin:" + coin.getAttribute("data-p"));
        e.dataTransfer.effectAllowed = "copy";
        drag = { kind: "coin", p: coin.getAttribute("data-p") };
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
      else if (raw.indexOf("card:") === 0 && drop.getAttribute("data-drop") === "jar" && session.need) {
        session.need.placed[raw.slice(5)] = drop.getAttribute("data-id");
        session.need.selected = null;
        session.need.done = false;
        render();
      } else if (drag && drag.kind === "coin") addCoin(drag.p);
      else if (drag && drag.kind === "card" && drop.getAttribute("data-drop") === "jar") {
        session.need.placed[drag.id] = drop.getAttribute("data-id");
        session.need.selected = null;
        session.need.done = false;
        render();
      }
      drag = null;
    });
    /* Pointer-drag for touch: move more than 8px, then drop on a target. A plain tap still uses click. */
    var ptr = null;
    box.addEventListener("pointerdown", function (e) {
      var coin = e.target.closest("[data-act='add-coin']");
      var card = e.target.closest("[data-act='sel-card']");
      if (!coin && !card) return;
      if (e.pointerType === "mouse") return; /* mouse uses HTML drag or click */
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
          session.need.placed[ptr.id] = drop.getAttribute("data-id");
          session.need.selected = null;
          session.need.done = false;
          render();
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
