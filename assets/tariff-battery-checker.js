/* UK Tariff & Battery Checker – 100% client-side, no third-party libraries */
(function () {
  "use strict";

  var PW3_PER_KWH = 5975 / 13.5; // ~442.5926 £/kWh (Tesla UK Powerwall 3 with Gateway, checked 30 Dec 2026)
  var INSTALL_ALLOWANCE = 2000;  // Example installation allowance (EnergyPlus midpoint, checked 30 Dec 2026)
  var DEFAULT_BATTERY_SIZES = [5, 10, 13.5, 20];

  var REGION_NAMES = {
    A: "Eastern England", B: "East Midlands", C: "London", D: "Merseyside & Northern Wales",
    E: "West Midlands", F: "North Eastern England", G: "North Western England", H: "Southern England",
    J: "South Eastern England", K: "South Wales", L: "South Western England", M: "Yorkshire",
    N: "Southern Scotland", P: "Northern Scotland"
  };

  var DEFAULT_RATES = {
    svtQ2U: 24.67, svtQ2S: 57.21,
    svtQ3U: 26.11, svtQ3S: 57.19,
    svtQ4U: 26.32, svtQ4S: 54.83,
    svtQ1U: 32.69, svtQ1S: 54.77,
    eco7Night: 14.00, eco7Day: 32.00, eco7Sc: 55.00, eco7Win: "0030-0730",
    iogCheap: 9.90, iogDay: 32.88, iogSc: 60.97,
    cosyCheap: 13.52, cosyStd: 27.56, cosyPeak: 41.34, cosySc: 60.70,
    agileSc: 63.11, agileFb: 24.00
  };

  var state = {
    rows: [],
    stats: null,
    isSample: false,
    agile: {
      loaded: false,
      loading: false,
      region: "M",
      ratesMap: Object.create(null), // startUtcMs -> p/kWh inc VAT
      productsUsed: [],
      matchedCount: 0,
      error: null,
      standingP: null
    }
  };

  // --- UK BST/GMT timezone helpers (exact UK DST rule since 1996: last Sunday Mar 01:00 UTC to last Sunday Oct 01:00 UTC) ---
  function lastSundayUtcMs(year, monthIndex0) {
    var d = new Date(Date.UTC(year, monthIndex0 + 1, 0, 1, 0, 0));
    var dow = d.getUTCDay();
    d.setUTCDate(d.getUTCDate() - dow);
    return d.getTime();
  }

  function getUkOffsetMinutes(utcMs) {
    var year = new Date(utcMs).getUTCFullYear();
    var startBst = lastSundayUtcMs(year, 2); // Mar last Sun 01:00 UTC
    var endBst = lastSundayUtcMs(year, 9);   // Oct last Sun 01:00 UTC
    return (utcMs >= startBst && utcMs < endBst) ? 60 : 0;
  }

  function pad2(n) { return n < 10 ? "0" + n : String(n); }

  function utcMsToUkLocal(utcMs) {
    var off = getUkOffsetMinutes(utcMs);
    var d = new Date(utcMs + off * 60000);
    var y = d.getUTCFullYear();
    var m = d.getUTCMonth() + 1;
    var day = d.getUTCDate();
    var hh = d.getUTCHours();
    var mm = d.getUTCMinutes();
    return {
      year: y, month: m, day: day, hour: hh, minute: mm,
      offsetMin: off,
      dateKey: y + "-" + pad2(m) + "-" + pad2(day),
      slot48: hh * 2 + (mm >= 30 ? 1 : 0)
    };
  }

  function ukLocalToUtcMs(y, m, d, hh, mm, ss, preferGmtOnAmbiguous) {
    var asBst = Date.UTC(y, m - 1, d, hh, mm, ss || 0) - 60 * 60000;
    var asGmt = Date.UTC(y, m - 1, d, hh, mm, ss || 0);
    var bstValid = getUkOffsetMinutes(asBst) === 60;
    var gmtValid = getUkOffsetMinutes(asGmt) === 0;
    if (bstValid && gmtValid) return preferGmtOnAmbiguous ? asGmt : asBst;
    if (bstValid) return asBst;
    return asGmt;
  }

  function formatIsoUk(utcMs) {
    var loc = utcMsToUkLocal(utcMs);
    var sign = loc.offsetMin === 60 ? "+01:00" : "+00:00";
    return loc.dateKey + "T" + pad2(loc.hour) + ":" + pad2(loc.minute) + ":00" + sign;
  }

  // --- CSV line parser (handles quotes & commas) ---
  function splitCsvLine(line) {
    var out = [];
    var cur = "";
    var inQ = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (inQ) {
        if (ch === '"') {
          if (i + 1 < line.length && line[i + 1] === '"') { cur += '"'; i++; }
          else inQ = false;
        } else cur += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ",") { out.push(cur.trim()); cur = ""; }
        else cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  // Parse timestamp string -> UTC ms (or NaN)
  function parseTimestamp(str, seenNaiveMap) {
    if (!str) return NaN;
    var s = str.trim();
    // 1. ISO with explicit timezone (Z or +/-HH:MM or +/-HHMM)
    if (/(Z|[+-]\d{2}:?\d{2})$/i.test(s)) {
      var iso = s.replace(" ", "T");
      var t = Date.parse(iso);
      return isNaN(t) ? NaN : t;
    }
    // 2. Naive ISO YYYY-MM-DD[T ]HH:MM(:SS)?
    var m1 = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[T ](\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (m1) {
      var y = +m1[1], mo = +m1[2], da = +m1[3], hh = +m1[4], mi = +m1[5], se = +(m1[6] || 0);
      var key = y + "-" + mo + "-" + da + " " + hh + ":" + mi;
      var count = (seenNaiveMap[key] || 0);
      seenNaiveMap[key] = count + 1;
      return ukLocalToUtcMs(y, mo, da, hh, mi, se, count >= 1);
    }
    // 3. UK DD/MM/YYYY HH:MM(:SS)?
    var m2 = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[T ](\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (m2) {
      var da2 = +m2[1], mo2 = +m2[2], y2 = +m2[3], hh2 = +m2[4], mi2 = +m2[5], se2 = +(m2[6] || 0);
      var key2 = y2 + "-" + mo2 + "-" + da2 + " " + hh2 + ":" + mi2;
      var count2 = (seenNaiveMap[key2] || 0);
      seenNaiveMap[key2] = count2 + 1;
      return ukLocalToUtcMs(y2, mo2, da2, hh2, mi2, se2, count2 >= 1);
    }
    return NaN;
  }

  // --- Tesla app "Download My Data" and other power-reading exports ---
  // Tesla app day exports list average power in watts every 5 minutes, with columns such as
  // "Home - Used", "Home - Total", "Solar - Generated", "Grid - Imported" and "Grid - Exported".
  // Other tools export "Home (kW)", "Grid (kW)" and similar. These are turned into kWh and
  // grouped into half hours (UK local time) before the tariff comparison runs.
  function normHeader(h) {
    return String(h || "").toLowerCase().replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function unitFromHeader(h) {
    var s = " " + normHeader(h).replace(/[()\[\]]/g, " ") + " ";
    if (/\s(kwh|kilowatt hours?)\s/.test(s)) return { kind: "energy", unit: "kWh" };
    if (/\s(wh|watt hours?)\s/.test(s)) return { kind: "energy", unit: "Wh" };
    if (/\s(kw|kilowatts?)\s/.test(s)) return { kind: "power", unit: "kW" };
    if (/\s(w|watts?)\s/.test(s)) return { kind: "power", unit: "W" };
    return null;
  }

  function classifyPowerHeader(fileTexts) {
    for (var f = 0; f < fileTexts.length; f++) {
      var lines = String(fileTexts[f] || "").replace(/^\uFEFF/, "").split(/\r?\n/);
      for (var i = 0; i < lines.length && i < 10; i++) {
        if (!lines[i].trim()) continue;
        var cols = splitCsvLine(lines[i]);
        var norm = cols.map(normHeader);
        var tesla = norm.some(function (h) { return /^(home - |grid - imported|grid - exported|solar - generated|powerwall - )/.test(h); });
        var named = norm.some(function (h) { return /^(home|solar|grid|powerwall|battery|load|site)( |$)/.test(h) && !/kwh/.test(h); }) &&
          norm.filter(function (h) { return /^(home|solar|grid|powerwall|battery|load)\b/.test(h); }).length >= 2;
        var api = norm.some(function (h) { return /^(solar|grid|battery|load) power$/.test(h); });
        if (!(tesla || named || api)) break; // first non-empty line is the header or not
        var tsIdx = -1;
        for (var c = 0; c < norm.length; c++) {
          if (/^(timestamp|date time|datetime|date\/time|time|start|start time)$/.test(norm[c])) { tsIdx = c; break; }
        }
        if (tsIdx < 0) {
          for (var c2 = 0; c2 < norm.length; c2++) {
            if (/(timestamp|date|time)/.test(norm[c2]) && !/display/.test(norm[c2])) { tsIdx = c2; break; }
          }
        }
        if (tsIdx < 0) break;
        return { tesla: tesla, tsIdx: tsIdx, headers: cols, norm: norm };
      }
    }
    return null;
  }

  function pickColumn(norm, tests) {
    for (var t = 0; t < tests.length; t++) {
      for (var c = 0; c < norm.length; c++) {
        if (tests[t].test(norm[c])) return c;
      }
    }
    return -1;
  }

  function median(arr) {
    if (!arr.length) return NaN;
    var a = arr.slice().sort(function (x, y) { return x - y; });
    var m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }

  function parseNumber(s) {
    if (s === undefined || s === null) return NaN;
    var t = String(s).replace(/,/g, "").trim();
    if (!t) return NaN;
    var v = Number(t);
    return isFinite(v) ? v : NaN;
  }

  function parsePowerCsvs(fileTexts, info) {
    var seenNaive = Object.create(null);
    var byTs = Object.create(null);
    var rawRows = 0, skippedRows = 0, duplicatesRemoved = 0;
    var headers = info.headers, norm = info.norm;

    // Column roles
    var gridImpIdx = pickColumn(norm, [/^grid - imported$/, /^from grid\b/, /^grid import/]);
    var gridExpIdx = pickColumn(norm, [/^grid - exported$/, /^to grid\b/, /^grid export/]);
    var gridSignedIdx = -1;
    if (gridImpIdx < 0) {
      gridSignedIdx = pickColumn(norm, [/^grid( \(|$| power)/, /^grid power$/]);
      if (gridSignedIdx === info.tsIdx) gridSignedIdx = -1;
    }
    var homeTotalIdx = pickColumn(norm, [/^home - total$/, /^home( \(|$)/, /^home load$/, /^load power$/, /^load( \(|$)/]);
    var homeUsedIdx = pickColumn(norm, [/^home - used$/]);
    var homeChargedIdx = pickColumn(norm, [/^home - charged$/]);
    var solarIdx = pickColumn(norm, [/^solar - generated$/, /^solar( \(|$)/, /^solar generation$/, /^solar gen$/, /^solar power$/]);
    var battIdx = pickColumn(norm, [/^powerwall( \(|$)/, /^battery( \(|$)/, /^battery power$/]);

    for (var f = 0; f < fileTexts.length; f++) {
      var lines = String(fileTexts[f] || "").replace(/^\uFEFF/, "").split(/\r?\n/);
      var headerLine = -1, localTs = info.tsIdx, map = null;
      for (var i = 0; i < lines.length && i < 10; i++) {
        if (!lines[i].trim()) continue;
        var hc = splitCsvLine(lines[i]).map(normHeader);
        if (hc.some(function (h) { return /(timestamp|date|time)/.test(h); })) {
          headerLine = i;
          // Map this file's columns by header name, in case files differ in column order.
          map = hc;
          break;
        }
      }
      var colFor = function (idx) {
        if (idx < 0) return -1;
        if (!map) return idx;
        var j = map.indexOf(norm[idx]);
        return j;
      };
      var cTs = colFor(info.tsIdx);
      if (cTs < 0) cTs = info.tsIdx;
      var idx = {
        gi: colFor(gridImpIdx), ge: colFor(gridExpIdx), gs: colFor(gridSignedIdx),
        ht: colFor(homeTotalIdx), hu: colFor(homeUsedIdx), hc: colFor(homeChargedIdx),
        so: colFor(solarIdx), ba: colFor(battIdx)
      };
      for (var r = headerLine + 1; r < lines.length; r++) {
        var rowStr = lines[r].trim();
        if (!rowStr) continue;
        rawRows++;
        var parts = splitCsvLine(rowStr);
        var t = parseTimestamp(parts[cTs], seenNaive);
        if (isNaN(t)) { skippedRows++; continue; }
        var rec = { t: t };
        var any = false;
        Object.keys(idx).forEach(function (k) {
          var ci = idx[k];
          var v = ci >= 0 ? parseNumber(parts[ci]) : NaN;
          rec[k] = v;
          if (!isNaN(v)) any = true;
        });
        if (!any) { skippedRows++; continue; }
        if (byTs[t]) duplicatesRemoved++;
        byTs[t] = rec;
      }
    }

    var keys = Object.keys(byTs).map(Number).sort(function (a, b) { return a - b; });
    var empty = { rows: [], stats: { fileCount: fileTexts.length, rawRows: rawRows, validRows: 0, duplicatesRemoved: duplicatesRemoved, skippedRows: skippedRows } };
    if (!keys.length) return empty;

    // Interval: median of positive differences between consecutive timestamps.
    var diffs = [];
    for (var j = 1; j < keys.length; j++) {
      var dm = (keys[j] - keys[j - 1]) / 60000;
      if (dm > 0) diffs.push(dm);
    }
    var intervalMin = diffs.length ? median(diffs) : 30;
    if (!(intervalMin > 0) || intervalMin > 24 * 60) intervalMin = 30;
    var intervalH = intervalMin / 60;

    // Decide which column is used for tariff costs.
    var useGrid = gridImpIdx >= 0 || gridSignedIdx >= 0;
    var homeIdx = homeTotalIdx >= 0 ? homeTotalIdx : homeUsedIdx;
    if (!useGrid && homeIdx < 0) return empty;

    // Units: from headers first, otherwise from the typical size of the readings.
    var unitCols = [gridImpIdx, gridSignedIdx, homeTotalIdx, homeUsedIdx, solarIdx].filter(function (x) { return x >= 0; });
    var headerUnit = null;
    for (var u = 0; u < unitCols.length && !headerUnit; u++) headerUnit = unitFromHeader(headers[unitCols[u]]);
    var kind, unit, unitSource;
    var mainKey = useGrid ? (gridImpIdx >= 0 ? "gi" : "gs") : (homeTotalIdx >= 0 ? "ht" : "hu");
    if (headerUnit) {
      kind = headerUnit.kind; unit = headerUnit.unit; unitSource = "header";
    } else if (intervalMin >= 12 * 60) {
      kind = "energy"; unit = "kWh"; unitSource = "daily rows";
    } else {
      var abs = [];
      keys.forEach(function (k) { var v = byTs[k][mainKey]; if (!isNaN(v) && v !== 0) abs.push(Math.abs(v)); });
      var med = abs.length ? median(abs) : 0;
      kind = "power";
      if (info.tesla) { unit = med >= 50 ? "W" : "kW"; }
      else { unit = med >= 50 ? "W" : "kW"; }
      unitSource = "magnitude";
      // Very large readings are watts; small ones (typical household kW) are kilowatts.
    }

    function toKwh(v) {
      if (isNaN(v)) return 0;
      if (kind === "energy") return unit === "Wh" ? v / 1000 : v;
      var kw = unit === "W" ? v / 1000 : v;
      return kw * intervalH;
    }

    var HALF = 1800000;
    var buckets = Object.create(null);
    var totals = { gridImport: 0, gridExport: 0, home: 0, homeUsed: 0, homeCharged: 0, solar: 0 };
    var warnings = [];
    var negCount = 0, hugeCount = 0;
    var coverage = Object.create(null); // bucket -> ms covered

    function addBucket(startMs, endMs, kwh) {
      var b = Math.floor(startMs / HALF) * HALF;
      while (b < endMs) {
        var bEnd = b + HALF;
        var ov = Math.min(endMs, bEnd) - Math.max(startMs, b);
        if (ov > 0) {
          if (!buckets[b]) buckets[b] = 0;
          buckets[b] += kwh * (ov / (endMs - startMs));
          coverage[b] = (coverage[b] || 0) + ov;
        }
        b = bEnd;
      }
    }

    var gapMs = 0;
    for (var k = 0; k < keys.length; k++) {
      var rec = byTs[keys[k]];
      var start = rec.t;
      // A reading covers one interval, but never runs past the next reading.
      var durMs = intervalMin * 60000;
      if (k + 1 < keys.length) {
        var nextGap = keys[k + 1] - start;
        if (nextGap < durMs) durMs = nextGap;
        else if (nextGap > durMs * 1.5) gapMs += nextGap - durMs;
      }
      var end = start + durMs;

      var imp = 0, exp = 0;
      if (gridImpIdx >= 0) {
        if (rec.gi < 0) negCount++;
        imp = Math.max(0, toKwh(rec.gi));
        if (gridExpIdx >= 0) exp = Math.max(0, toKwh(rec.ge));
      } else if (gridSignedIdx >= 0) {
        var g = toKwh(rec.gs);
        imp = Math.max(0, g);
        exp = Math.max(0, -g);
        if (gridExpIdx >= 0) exp = Math.max(0, toKwh(rec.ge));
      }
      var home = homeTotalIdx >= 0 ? toKwh(rec.ht) : (homeUsedIdx >= 0 ? toKwh(rec.hu) : NaN);
      var costKwh = useGrid ? imp : Math.max(0, isNaN(home) ? 0 : home);
      if (!useGrid && home < 0) negCount++;
      // Implausibly large: more than 100 kW average over the interval.
      if (costKwh > 100 * (durMs / 3600000)) hugeCount++;

      totals.gridImport += imp;
      totals.gridExport += exp;
      if (!isNaN(home)) totals.home += home;
      if (homeUsedIdx >= 0 && !isNaN(rec.hu)) totals.homeUsed += toKwh(rec.hu);
      if (homeChargedIdx >= 0 && !isNaN(rec.hc)) totals.homeCharged += toKwh(rec.hc);
      if (solarIdx >= 0 && !isNaN(rec.so)) totals.solar += Math.max(0, toKwh(rec.so));

      addBucket(start, end, costKwh);
      // Mark coverage even when the bucket gets zero energy.
      var bb = Math.floor(start / HALF) * HALF;
      while (bb < end) { if (!buckets[bb]) buckets[bb] = 0; bb += HALF; }
    }

    var bKeys = Object.keys(buckets).map(Number).sort(function (a, b) { return a - b; });
    var rows = [];
    var totalKwh = 0;
    var dayCounts = Object.create(null);
    for (var q = 0; q < bKeys.length; q++) {
      var bs = bKeys[q];
      var uk = utcMsToUkLocal(bs);
      var covH = Math.min(HALF, coverage[bs] || 0) / 3600000;
      totalKwh += buckets[bs];
      dayCounts[uk.dateKey] = (dayCounts[uk.dateKey] || 0) + covH;
      rows.push({
        startMs: bs, dtHours: covH, kwh: buckets[bs],
        dateKey: uk.dateKey, hour: uk.hour, minute: uk.minute, slot48: uk.slot48, offsetMin: uk.offsetMin
      });
    }

    var spanMs = (keys[keys.length - 1] + intervalMin * 60000) - keys[0];
    var daysCovered = spanMs / 86400000;
    var firstUk = utcMsToUkLocal(keys[0]);
    var lastUk = utcMsToUkLocal(keys[keys.length - 1] + intervalMin * 60000 - 60000);
    var dstDays = [];
    Object.keys(dayCounts).forEach(function (dk) {
      if (Math.abs(dayCounts[dk] - 25) < 0.1 || Math.abs(dayCounts[dk] - 23) < 0.1) dstDays.push(dk + " (" + dayCounts[dk] + "h)");
    });

    var perDay = daysCovered > 0 ? totalKwh / daysCovered : 0;
    if (perDay > 100) warnings.push("The average is " + perDay.toFixed(1) + " kWh/day, which is far above a typical UK home (about 8–10 kWh/day). Check that the right column and units were read.");
    if (hugeCount > 0) warnings.push(hugeCount + " reading(s) imply more than 100 kW, which is implausible for a home.");
    if (negCount > 0) warnings.push(negCount + " negative reading(s) in the column used for costs were treated as zero.");
    if (totalKwh < 0) warnings.push("The total is negative, which is not plausible.");

    var usedLabel;
    if (gridImpIdx >= 0) usedLabel = "\"" + headers[gridImpIdx] + "\" (grid import)";
    else if (gridSignedIdx >= 0) usedLabel = "\"" + headers[gridSignedIdx] + "\" (grid flow; positive values counted as import)";
    else usedLabel = "\"" + headers[homeIdx] + "\" (home usage, because there is no grid column)";

    var unitText = kind === "power"
      ? "average power in " + unit
      : "energy in " + unit;
    if (unitSource === "magnitude") unitText += ", guessed from the size of the readings because the headers give no units";
    else if (unitSource === "daily rows") unitText += ", assumed because each row is a daily total";
    else unitText += ", from the column headers";

    return {
      rows: rows,
      stats: {
        fileCount: fileTexts.length,
        rawRows: rawRows,
        validRows: keys.length + duplicatesRemoved,
        uniqueRows: rows.length,
        sourceReadings: keys.length,
        duplicatesRemoved: duplicatesRemoved,
        skippedRows: skippedRows,
        intervalMinutes: Math.round(intervalMin * 100) / 100,
        outputIntervalMinutes: 30,
        startDate: firstUk.dateKey,
        endDate: lastUk.dateKey,
        startUtcIso: new Date(keys[0]).toISOString(),
        endUtcIso: new Date(keys[0] + spanMs).toISOString(),
        totalHours: spanMs / 3600000,
        daysCovered: daysCovered,
        uniqueDays: Object.keys(dayCounts).length,
        totalKwh: totalKwh,
        dstDays: dstDays,
        power: {
          format: info.tesla ? "Tesla app export" : "Power readings export",
          usedColumn: usedLabel,
          usedGrid: useGrid,
          unitText: unitText,
          unitSource: unitSource,
          kind: kind,
          unit: unit,
          intervalMinutes: intervalMin,
          gapHours: gapMs / 3600000,
          totals: totals,
          hasGridImport: gridImpIdx >= 0 || gridSignedIdx >= 0,
          hasGridExport: gridExpIdx >= 0 || gridSignedIdx >= 0,
          hasHome: homeTotalIdx >= 0 || homeUsedIdx >= 0,
          hasHomeUsed: homeUsedIdx >= 0,
          hasHomeCharged: homeChargedIdx >= 0,
          homeIsTotal: homeTotalIdx >= 0 && info.tesla,
          hasSolar: solarIdx >= 0,
          warnings: warnings,
          kwhPerDay: perDay
        }
      }
    };
  }

  function parseUsageCsvs(fileTexts) {
    var powerInfo = classifyPowerHeader(fileTexts);
    if (powerInfo) return parsePowerCsvs(fileTexts, powerInfo);
    var byStart = Object.create(null);
    var rawRows = 0;
    var validRows = 0;
    var duplicatesRemoved = 0;
    var skippedRows = 0;
    var explicitDurations = [];

    for (var f = 0; f < fileTexts.length; f++) {
      var text = String(fileTexts[f] || "").replace(/^\uFEFF/, "");
      var lines = text.split(/\r?\n/);
      var startIdx = -1, endIdx = -1, kwhIdx = -1;
      var headerLine = -1;
      var seenNaive = Object.create(null);

      for (var i = 0; i < lines.length && i < 10; i++) {
        var ln = lines[i].trim();
        if (!ln) continue;
        var cols = splitCsvLine(ln).map(function (c) { return c.toLowerCase(); });
        var sI = -1, eI = -1, kI = -1;
        for (var c = 0; c < cols.length; c++) {
          var h = cols[c];
          if (kI < 0 && /(kwh|consumption|usage|import|energy|value)/.test(h)) kI = c;
          else if (sI < 0 && /(start|timestamp|datetime|date|time|from)/.test(h) && !/end/.test(h)) sI = c;
          else if (eI < 0 && /(^end|interval_end|to$|\bend\b)/.test(h)) eI = c;
        }
        if (sI >= 0 && kI >= 0) {
          startIdx = sI; endIdx = eI; kwhIdx = kI; headerLine = i;
          break;
        }
      }

      var dataStart = headerLine >= 0 ? headerLine + 1 : 0;
      if (headerLine < 0) {
        startIdx = 0; kwhIdx = 1; endIdx = -1;
      }

      for (var r = dataStart; r < lines.length; r++) {
        var rowStr = lines[r].trim();
        if (!rowStr) continue;
        rawRows++;
        var parts = splitCsvLine(rowStr);
        if (parts.length <= Math.max(startIdx, kwhIdx)) { skippedRows++; continue; }
        var startMs = parseTimestamp(parts[startIdx], seenNaive);
        var kwh = parseFloat(parts[kwhIdx]);
        if (isNaN(startMs) || isNaN(kwh) || !isFinite(kwh) || kwh < 0) {
          skippedRows++;
          continue;
        }
        var dtHours = NaN;
        if (endIdx >= 0 && parts[endIdx]) {
          var endMs = parseTimestamp(parts[endIdx], Object.create(null));
          if (!isNaN(endMs) && endMs > startMs) {
            var diffH = (endMs - startMs) / 3600000;
            if (diffH >= 0.25 && diffH <= 2) {
              dtHours = Math.round(diffH * 2) / 2;
              explicitDurations.push(dtHours);
            }
          }
        }
        validRows++;
        if (byStart[startMs]) duplicatesRemoved++;
        byStart[startMs] = { startMs: startMs, kwh: kwh, dtHours: dtHours };
      }
    }

    var keys = Object.keys(byStart).map(Number).sort(function (a, b) { return a - b; });
    if (!keys.length) {
      return { rows: [], stats: { fileCount: fileTexts.length, rawRows: rawRows, validRows: 0, duplicatesRemoved: 0, skippedRows: skippedRows } };
    }

    var defaultDt = 0.5;
    if (explicitDurations.length) {
      explicitDurations.sort(function (a, b) { return a - b; });
      defaultDt = explicitDurations[Math.floor(explicitDurations.length / 2)];
    } else if (keys.length >= 2) {
      var diffs = [];
      for (var j = 1; j < Math.min(keys.length, 200); j++) {
        var dh = (keys[j] - keys[j - 1]) / 3600000;
        if (dh >= 0.4 && dh <= 1.1) diffs.push(dh);
      }
      if (diffs.length) {
        diffs.sort(function (a, b) { return a - b; });
        defaultDt = diffs[Math.floor(diffs.length / 2)] >= 0.75 ? 1.0 : 0.5;
      }
    }

    var rows = [];
    var totalKwh = 0;
    var totalHours = 0;
    var dayCounts = Object.create(null);

    for (var k = 0; k < keys.length; k++) {
      var item = byStart[keys[k]];
      var dt = isNaN(item.dtHours) ? defaultDt : item.dtHours;
      var uk = utcMsToUkLocal(item.startMs);
      totalKwh += item.kwh;
      totalHours += dt;
      dayCounts[uk.dateKey] = (dayCounts[uk.dateKey] || 0) + dt;
      rows.push({
        startMs: item.startMs,
        dtHours: dt,
        kwh: item.kwh,
        dateKey: uk.dateKey,
        hour: uk.hour,
        minute: uk.minute,
        slot48: uk.slot48,
        offsetMin: uk.offsetMin
      });
    }

    var uniqueDays = Object.keys(dayCounts).length;
    var dstDays = [];
    Object.keys(dayCounts).forEach(function (dk) {
      if (Math.abs(dayCounts[dk] - 25) < 0.1 || Math.abs(dayCounts[dk] - 23) < 0.1) {
        dstDays.push(dk + " (" + dayCounts[dk] + "h)");
      }
    });

    return {
      rows: rows,
      stats: {
        fileCount: fileTexts.length,
        rawRows: rawRows,
        validRows: validRows,
        uniqueRows: rows.length,
        duplicatesRemoved: duplicatesRemoved,
        skippedRows: skippedRows,
        intervalMinutes: Math.round(defaultDt * 60),
        startDate: rows[0].dateKey,
        endDate: rows[rows.length - 1].dateKey,
        startUtcIso: new Date(rows[0].startMs).toISOString(),
        endUtcIso: new Date(rows[rows.length - 1].startMs + rows[rows.length - 1].dtHours * 3600000).toISOString(),
        totalHours: totalHours,
        daysCovered: totalHours / 24,
        uniqueDays: uniqueDays,
        totalKwh: totalKwh,
        dstDays: dstDays
      }
    };
  }

  // Made-up sample: typical UK household pattern, 1 Sep to 31 Dec 2026. Not based on anyone's real usage.
  function generateSampleCsv() {
    var lines = ["Consumption (kWh), Start, End"];
    var startUtc = Date.UTC(2026, 7, 31, 23, 0, 0); // 2026-09-01 00:00+01:00 (BST)
    var endUtc = Date.UTC(2027, 0, 1, 0, 0, 0);    // 2027-01-01 00:00+00:00 (GMT)
    // kWh per half hour. Fridges, freezers and standby devices run throughout the day and night.
    var profile = [
      0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, // 00:00–03:30
      0.09, 0.09, 0.09, 0.10, 0.11, 0.13, 0.17, 0.22, // 04:00–07:30
      0.23, 0.19, 0.15, 0.14, 0.13, 0.13, 0.13, 0.14, // 08:00–11:30
      0.15, 0.16, 0.14, 0.13, 0.13, 0.14, 0.15, 0.18, // 12:00–15:30
      0.30, 0.36, 0.42, 0.43, 0.39, 0.34, 0.34, 0.30, // 16:00–19:30 (16:00–19:00 peak)
      0.28, 0.26, 0.23, 0.20, 0.17, 0.14, 0.12, 0.10  // 20:00–23:30
    ];
    for (var t = startUtc; t < endUtc; t += 1800000) {
      var uk = utcMsToUkLocal(t);
      var dayNum = Math.round((Date.UTC(uk.year, uk.month - 1, uk.day) - Date.UTC(2026, 8, 1)) / 86400000);
      var dow = new Date(Date.UTC(uk.year, uk.month - 1, uk.day)).getUTCDay();
      var isWeekend = (dow === 0 || dow === 6);
      var season = 0.85 + 0.35 * dayNum / 121; // gradual rise from September into winter
      var dayVar = 1 + 0.06 * Math.sin(dayNum * 1.7) + 0.04 * Math.cos(dayNum * 0.73);
      var slot = uk.slot48;
      var base = profile[slot];
      if (isWeekend) {
        if (uk.hour >= 6 && uk.hour < 9) base *= 0.75;
        if (uk.hour >= 9 && uk.hour < 12) base += 0.09;
        if (uk.hour >= 12 && uk.hour < 16) base *= 1.30;
        if (uk.hour >= 19 && uk.hour < 23) base += 0.03;
      }
      var extra = 0;
      // Timed immersion or storage-style heating overnight.
      if (slot >= 1 && slot <= 3) extra += [0, 0.26, 0.26, 0.18][slot] * season;
      // Delayed-start dishwasher on most nights.
      if (dayNum % 4 !== 3 || isWeekend) {
        if (slot === 5) extra += 0.34;
        if (slot === 6) extra += 0.24;
        if (slot === 7) extra += 0.10;
      }
      // Washing machine: early morning on some weekdays, late morning at weekends.
      if (!isWeekend && (dayNum % 3 === 0)) {
        if (slot === 10) extra += 0.30;
        if (slot === 11) extra += 0.22;
        if (slot === 12) extra += 0.10;
      }
      if (isWeekend) {
        if (slot >= 20 && slot <= 22) extra += 0.22;
      }
      var wave = 1 + 0.08 * Math.sin(slot * 1.37 + dayNum * 0.91);
      var kwh = Math.max(0.04, 0.88 * (base * season * wave + extra) * dayVar);
      lines.push(kwh.toFixed(3) + ", " + formatIsoUk(t) + ", " + formatIsoUk(t + 1800000));
    }
    return lines.join("\n") + "\n";
  }

  // --- Tariff rate helpers ---
  function readSettings() {
    function num(id, fb) {
      var el = document.getElementById(id);
      if (!el) return fb;
      var v = parseFloat(el.value);
      return isNaN(v) || v < 0 ? fb : v;
    }
    var winEl = document.getElementById("tbc-eco7-win");
    var batTariffEl = document.getElementById("tbc-bat-tariff");
    var customCostEl = document.getElementById("tbc-bat-custom-cost");
    var customCostVal = customCostEl && customCostEl.value.trim() !== "" ? parseFloat(customCostEl.value) : NaN;
    return {
      svt: {
        q2: { unit: num("tbc-svt-q2-u", DEFAULT_RATES.svtQ2U), sc: num("tbc-svt-q2-s", DEFAULT_RATES.svtQ2S), label: "Apr–Jun 2026" },
        q3: { unit: num("tbc-svt-q3-u", DEFAULT_RATES.svtQ3U), sc: num("tbc-svt-q3-s", DEFAULT_RATES.svtQ3S), label: "Jul–Sep 2026" },
        q4: { unit: num("tbc-svt-q4-u", DEFAULT_RATES.svtQ4U), sc: num("tbc-svt-q4-s", DEFAULT_RATES.svtQ4S), label: "Oct–Dec 2026" },
        q1: { unit: num("tbc-svt-q1-u", DEFAULT_RATES.svtQ1U), sc: num("tbc-svt-q1-s", DEFAULT_RATES.svtQ1S), label: "Jan–Mar 2027" }
      },
      eco7: {
        night: num("tbc-eco7-night", DEFAULT_RATES.eco7Night),
        day: num("tbc-eco7-day", DEFAULT_RATES.eco7Day),
        sc: num("tbc-eco7-sc", DEFAULT_RATES.eco7Sc),
        win: winEl ? winEl.value : "0030-0730"
      },
      iog: {
        cheap: num("tbc-iog-cheap", DEFAULT_RATES.iogCheap),
        day: num("tbc-iog-day", DEFAULT_RATES.iogDay),
        sc: num("tbc-iog-sc", DEFAULT_RATES.iogSc)
      },
      cosy: {
        cheap: num("tbc-cosy-cheap", DEFAULT_RATES.cosyCheap),
        std: num("tbc-cosy-std", DEFAULT_RATES.cosyStd),
        peak: num("tbc-cosy-peak", DEFAULT_RATES.cosyPeak),
        sc: num("tbc-cosy-sc", DEFAULT_RATES.cosySc)
      },
      agile: {
        sc: num("tbc-agile-sc", DEFAULT_RATES.agileSc),
        fallback: num("tbc-agile-fb", DEFAULT_RATES.agileFb)
      },
      battery: {
        tariff: batTariffEl ? batTariffEl.value : "iog",
        eff: Math.min(1, Math.max(0.5, num("tbc-bat-eff", 90) / 100)),
        maxKw: Math.max(0.5, num("tbc-bat-kw", 5.0)),
        customKwh: Math.max(0, num("tbc-bat-custom", 15)),
        customCostOverride: isNaN(customCostVal) ? null : customCostVal
      }
    };
  }

  function getSvtPeriod(dateKey, svt) {
    if (dateKey < "2026-07-01") return { key: "q2", data: svt.q2, outside: dateKey < "2026-04-01" };
    if (dateKey < "2026-10-01") return { key: "q3", data: svt.q3, outside: false };
    if (dateKey < "2027-01-01") return { key: "q4", data: svt.q4, outside: false };
    return { key: "q1", data: svt.q1, outside: dateKey > "2027-03-31" };
  }

  function isEco7Night(slot48, win) {
    if (win === "0000-0700") return slot48 >= 0 && slot48 < 14;
    return slot48 >= 1 && slot48 < 15;
  }

  function isIogCheap(slot48) {
    return slot48 === 47 || slot48 < 11;
  }

  function cosyBand(slot48) {
    if ((slot48 >= 8 && slot48 < 14) || (slot48 >= 26 && slot48 < 32) || slot48 >= 44) return "cheap";
    if (slot48 >= 32 && slot48 < 38) return "peak";
    return "std";
  }

  function getAgileSlotRate(row, agileState, fallbackP) {
    if (!agileState || !agileState.loaded) return { rate: fallbackP, matched: false };
    var map = agileState.ratesMap;
    if (row.dtHours <= 0.51) {
      if (typeof map[row.startMs] === "number") return { rate: map[row.startMs], matched: true };
      return { rate: fallbackP, matched: false };
    }
    var r1 = map[row.startMs];
    var r2 = map[row.startMs + 1800000];
    if (typeof r1 === "number" && typeof r2 === "number") return { rate: (r1 + r2) / 2, matched: true };
    if (typeof r1 === "number") return { rate: r1, matched: true };
    if (typeof r2 === "number") return { rate: r2, matched: true };
    return { rate: fallbackP, matched: false };
  }

  function getSlotRate(row, tariffKey, settings, agileState) {
    if (tariffKey === "svt") return getSvtPeriod(row.dateKey, settings.svt).data.unit;
    if (tariffKey === "eco7") return isEco7Night(row.slot48, settings.eco7.win) ? settings.eco7.night : settings.eco7.day;
    if (tariffKey === "iog") return isIogCheap(row.slot48) ? settings.iog.cheap : settings.iog.day;
    if (tariffKey === "cosy") {
      var b = cosyBand(row.slot48);
      return b === "cheap" ? settings.cosy.cheap : (b === "peak" ? settings.cosy.peak : settings.cosy.std);
    }
    if (tariffKey === "agile") return getAgileSlotRate(row, agileState, settings.agile.fallback).rate;
    return settings.svt.q4.unit;
  }

  function isCheapSlot(row, tariffKey, settings) {
    if (tariffKey === "eco7") return isEco7Night(row.slot48, settings.eco7.win);
    if (tariffKey === "iog") return isIogCheap(row.slot48);
    if (tariffKey === "cosy") return cosyBand(row.slot48) === "cheap";
    return false;
  }

  function compareTariffs(rows, stats, settings, agileState) {
    var days = stats.daysCovered;
    var annualFactor = days > 0 ? 365 / days : 1;
    var svtUnitP = 0, svtScP = 0, capDays = Object.create(null), capOutside = false;
    var eco7UnitP = 0, iogUnitP = 0, cosyUnitP = 0, agileUnitP = 0, agileMatched = 0;

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var svtP = getSvtPeriod(r.dateKey, settings.svt);
      svtUnitP += r.kwh * svtP.data.unit;
      svtScP += (r.dtHours / 24) * svtP.data.sc;
      capDays[svtP.data.label] = (capDays[svtP.data.label] || 0) + (r.dtHours / 24);
      if (svtP.outside) capOutside = true;

      eco7UnitP += r.kwh * getSlotRate(r, "eco7", settings, agileState);
      iogUnitP += r.kwh * getSlotRate(r, "iog", settings, agileState);
      cosyUnitP += r.kwh * getSlotRate(r, "cosy", settings, agileState);
      var ag = getAgileSlotRate(r, agileState, settings.agile.fallback);
      agileUnitP += r.kwh * ag.rate;
      if (ag.matched) agileMatched++;
    }

    function mk(key, name, badge, unitP, scP) {
      var periodGbp = (unitP + scP) / 100;
      var annualGbp = periodGbp * annualFactor;
      var allInP = stats.totalKwh > 0 ? (unitP + scP) / stats.totalKwh : 0;
      return { key: key, name: name, badge: badge, unitGbp: unitP / 100, scGbp: scP / 100, periodGbp: periodGbp, annualGbp: annualGbp, allInP: allInP };
    }

    var svtRes = mk("svt", "Standard variable (Ofgem price cap)", "Verified", svtUnitP, svtScP);
    var eco7Res = mk("eco7", "Economy 7", "Example", eco7UnitP, days * settings.eco7.sc);
    var iogRes = mk("iog", "Intelligent Go-style overnight", "Published example", iogUnitP, days * settings.iog.sc);
    var cosyRes = mk("cosy", "Cosy Octopus", "Published example", cosyUnitP, days * settings.cosy.sc);
    var agileBadge = (agileState && agileState.loaded && agileMatched > 0)
      ? ("API " + REGION_NAMES[agileState.region])
      : "Fallback example";
    var agileRes = mk("agile", "Agile Octopus", agileBadge, agileUnitP, days * settings.agile.sc);

    var list = [svtRes, eco7Res, iogRes, cosyRes, agileRes];
    list.forEach(function (t) {
      t.diffVsSvtAnnual = t.annualGbp - svtRes.annualGbp;
    });

    return { tariffs: list, capDays: capDays, capOutside: capOutside, agileMatched: agileMatched };
  }

  function defaultBatteryCost(kwh) {
    if (kwh <= 0) return 0;
    return Math.round(kwh * PW3_PER_KWH) + INSTALL_ALLOWANCE;
  }

  function simulateOneBattery(rows, stats, tariffKey, settings, agileState, capacityKwh, costGbp) {
    var eff = settings.battery.eff;
    var maxKw = settings.battery.maxKw;
    var soc = 0;
    var lastCheapRate = 0;
    var baseUnitP = 0;
    var batUnitP = 0;
    var nonCheapLoadKwh = 0;
    var shiftedKwh = 0;

    var agileDayChargeSet = null;
    var agileDayMinDischarge = null;
    if (tariffKey === "agile") {
      agileDayChargeSet = Object.create(null);
      agileDayMinDischarge = Object.create(null);
      var byDay = Object.create(null);
      for (var d = 0; d < rows.length; d++) {
        var dk = rows[d].dateKey;
        if (!byDay[dk]) byDay[dk] = [];
        byDay[dk].push({ idx: d, dt: rows[d].dtHours, rate: getSlotRate(rows[d], "agile", settings, agileState) });
      }
      Object.keys(byDay).forEach(function (dk) {
        var slots = byDay[dk].slice().sort(function (a, b) { return a.rate - b.rate; });
        var neededSlots = Math.ceil(capacityKwh / Math.max(0.1, maxKw * 0.5)) + 1;
        var sumR = 0, cnt = 0;
        for (var s = 0; s < Math.min(slots.length, neededSlots); s++) {
          agileDayChargeSet[slots[s].idx] = true;
          sumR += slots[s].rate;
          cnt++;
        }
        var avgCheap = cnt > 0 ? sumR / cnt : 0;
        agileDayMinDischarge[dk] = avgCheap / eff;
      });
    }

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var rate = getSlotRate(r, tariffKey, settings, agileState);
      var maxStep = maxKw * r.dtHours;
      baseUnitP += r.kwh * rate;

      var chargeNow = tariffKey === "agile" ? !!agileDayChargeSet[i] : isCheapSlot(r, tariffKey, settings);
      var dischargeNow = tariffKey === "agile"
        ? (!chargeNow && rate > (agileDayMinDischarge[r.dateKey] || 0))
        : !chargeNow;

      if (chargeNow) {
        lastCheapRate = rate;
        var headroom = Math.max(0, capacityKwh - soc);
        var addStored = Math.min(headroom, maxStep);
        var gridImportForBat = addStored / eff;
        soc += addStored;
        batUnitP += (r.kwh + gridImportForBat) * rate;
      } else if (dischargeNow) {
        nonCheapLoadKwh += r.kwh;
        var fromBat = Math.min(r.kwh, soc, maxStep);
        soc -= fromBat;
        shiftedKwh += fromBat;
        batUnitP += (r.kwh - fromBat) * rate;
      } else {
        batUnitP += r.kwh * rate;
      }
    }

    if (soc > 0 && lastCheapRate > 0) {
      batUnitP -= (soc / eff) * lastCheapRate;
    }
    var periodSavingGbp = (baseUnitP - batUnitP) / 100;
    var annualFactor = stats.daysCovered > 0 ? 365 / stats.daysCovered : 1;
    var annualSavingGbp = periodSavingGbp * annualFactor;
    var paybackYears = annualSavingGbp > 0 ? (costGbp / annualSavingGbp) : Infinity;
    var shiftPct = nonCheapLoadKwh > 0 ? (shiftedKwh / nonCheapLoadKwh) * 100 : 0;

    return {
      sizeKwh: capacityKwh,
      costGbp: costGbp,
      periodSavingGbp: periodSavingGbp,
      annualSavingGbp: annualSavingGbp,
      paybackYears: paybackYears,
      shiftedKwh: shiftedKwh,
      shiftPct: shiftPct
    };
  }

  var cachedAgileProducts = null;

  async function resolveAgileProducts(startIso, endIso) {
    if (!cachedAgileProducts) {
      var res = await fetch("https://api.octopus.energy/v1/products/?brand=OCTOPUS_ENERGY&is_variable=true&is_business=false&page_size=200");
      if (!res.ok) throw new Error("Octopus products API returned HTTP " + res.status);
      var data = await res.json();
      cachedAgileProducts = (data.results || [])
        .filter(function (p) { return /^AGILE-/i.test(p.code) && p.direction === "IMPORT"; })
        .map(function (p) {
          return {
            code: p.code,
            fromMs: p.available_from ? Date.parse(p.available_from) : 0,
            toMs: p.available_to ? Date.parse(p.available_to) : Infinity
          };
        })
        .sort(function (a, b) { return b.fromMs - a.fromMs; });
    }
    var sMs = Date.parse(startIso);
    var eMs = Date.parse(endIso);
    var matching = cachedAgileProducts.filter(function (p) {
      return p.fromMs <= eMs && p.toMs >= sMs;
    });
    if (!matching.length) {
      matching = [
        { code: "AGILE-24-10-01", fromMs: Date.parse("2024-10-01T00:00:00Z"), toMs: Infinity },
        { code: "AGILE-24-04-03", fromMs: Date.parse("2024-04-03T00:00:00Z"), toMs: Date.parse("2024-10-01T00:00:00Z") }
      ].filter(function (p) { return p.fromMs <= eMs && p.toMs >= sMs; });
      if (!matching.length) matching = [{ code: "AGILE-24-10-01", fromMs: 0, toMs: Infinity }];
    }
    return matching;
  }

  async function fetchAgileForLoadedData() {
    if (!state.rows.length || !state.stats) return;
    var regionEl = document.getElementById("tbc-region");
    var region = regionEl ? regionEl.value : "M";
    var statusEl = document.getElementById("tbc-agile-status");

    state.agile.loading = true;
    state.agile.region = region;
    state.agile.error = null;
    if (statusEl) {
      statusEl.className = "tbc-status";
      statusEl.textContent = "Fetching historical Agile Octopus prices for region " + region + " (" + REGION_NAMES[region] + ") from api.octopus.energy…";
    }

    try {
      var products = await resolveAgileProducts(state.stats.startUtcIso, state.stats.endUtcIso);
      var ratesMap = Object.create(null);
      var productsUsed = [];
      var standingP = null;

      for (var p = 0; p < products.length; p++) {
        var prod = products[p];
        var tariffCode = "E-1R-" + prod.code + "-" + region;
        var baseUrl = "https://api.octopus.energy/v1/products/" + encodeURIComponent(prod.code) + "/electricity-tariffs/" + encodeURIComponent(tariffCode);

        if (standingP === null) {
          try {
            var scRes = await fetch(baseUrl + "/standing-charges/?page_size=5");
            if (scRes.ok) {
              var scJson = await scRes.json();
              if (scJson.results && scJson.results.length && typeof scJson.results[0].value_inc_vat === "number") {
                standingP = scJson.results[0].value_inc_vat;
              }
            }
          } catch (_e) { /* keep editable standing charge */ }
        }

        var pFrom = new Date(Math.max(Date.parse(state.stats.startUtcIso) - 3600000, prod.fromMs || 0)).toISOString();
        var pTo = new Date(Math.min(Date.parse(state.stats.endUtcIso) + 3600000, prod.toMs === Infinity ? Date.parse(state.stats.endUtcIso) + 3600000 : prod.toMs)).toISOString();
        var nextUrl = baseUrl + "/standard-unit-rates/?period_from=" + encodeURIComponent(pFrom) + "&period_to=" + encodeURIComponent(pTo) + "&page_size=1500";
        var pages = 0;
        var added = 0;
        while (nextUrl && pages < 20) {
          var rRes = await fetch(nextUrl);
          if (!rRes.ok) throw new Error("Octopus Agile rates API returned HTTP " + rRes.status + " for " + prod.code);
          var rJson = await rRes.json();
          var arr = rJson.results || [];
          for (var i = 0; i < arr.length; i++) {
            var vf = Date.parse(arr[i].valid_from);
            if (!isNaN(vf) && typeof arr[i].value_inc_vat === "number") {
              if (typeof ratesMap[vf] !== "number") added++;
              ratesMap[vf] = arr[i].value_inc_vat;
            }
          }
          nextUrl = rJson.next || null;
          pages++;
        }
        if (added > 0) productsUsed.push(prod.code);
      }

      state.agile.ratesMap = ratesMap;
      state.agile.productsUsed = productsUsed;
      state.agile.loaded = productsUsed.length > 0;
      state.agile.loading = false;
      state.agile.standingP = standingP;

      if (standingP !== null) {
        var scInput = document.getElementById("tbc-agile-sc");
        if (scInput) scInput.value = standingP.toFixed(2);
      }

      renderAll();

      if (statusEl) {
        if (state.agile.loaded) {
          statusEl.className = "tbc-status";
          statusEl.textContent = "Loaded historical Agile prices for region " + region + " (" + REGION_NAMES[region] + ") from " + productsUsed.join(", ") + " (" + state.agile.matchedCount.toLocaleString("en-GB") + " of " + state.rows.length.toLocaleString("en-GB") + " intervals matched" + (standingP !== null ? ", standing charge " + standingP.toFixed(2) + "p/day" : "") + ").";
        } else {
          statusEl.className = "tbc-status is-warn";
          statusEl.textContent = "Octopus's API returned no Agile rates for this date range. Showing the editable fallback Agile rate (" + document.getElementById("tbc-agile-fb").value + "p/kWh) instead.";
        }
      }
    } catch (err) {
      state.agile.loading = false;
      state.agile.loaded = false;
      state.agile.error = String(err && err.message ? err.message : err);
      if (statusEl) {
        statusEl.className = "tbc-status is-warn";
        statusEl.textContent = "Could not load live Agile prices from api.octopus.energy (" + state.agile.error + "). Using the editable fallback Agile rate instead — you can edit it under Tariff rates below.";
      }
      renderAll();
    }
  }

  function computeUsagePattern(rows) {
    var slotSum = new Array(48).fill(0);
    var slotCnt = new Array(48).fill(0);
    var peakKwh = 0;
    var totalKwh = 0;

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      totalKwh += r.kwh;
      if (r.dtHours <= 0.51) {
        slotSum[r.slot48] += r.kwh;
        slotCnt[r.slot48] += 1;
        if (r.hour >= 16 && r.hour < 19) peakKwh += r.kwh;
      } else {
        var s0 = (r.hour * 2) % 48;
        var s1 = (s0 + 1) % 48;
        slotSum[s0] += r.kwh / 2; slotCnt[s0] += 1;
        slotSum[s1] += r.kwh / 2; slotCnt[s1] += 1;
        if (r.hour >= 16 && r.hour < 19) peakKwh += r.kwh;
      }
    }

    var avg48 = slotSum.map(function (sum, idx) { return slotCnt[idx] > 0 ? sum / slotCnt[idx] : 0; });
    var peakSharePct = totalKwh > 0 ? (peakKwh / totalKwh) * 100 : 0;
    return { avg48: avg48, peakKwh: peakKwh, totalKwh: totalKwh, peakSharePct: peakSharePct };
  }

  function renderUsageChart(pattern) {
    var wrap = document.getElementById("tbc-chart");
    if (!wrap) return;
    var avg = pattern.avg48;
    var maxVal = Math.max.apply(null, avg);
    if (maxVal <= 0) maxVal = 0.5;
    var ceil = Math.ceil(maxVal * 5) / 5;
    if (ceil < maxVal) ceil = maxVal * 1.1;

    var W = 720, H = 250;
    var padL = 46, padR = 14, padT = 16, padB = 34;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var barStep = plotW / 48;
    var barW = Math.max(4, barStep - 2.4);

    var svg = [];
    svg.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Average electricity usage by half hour across the day, highlighting 16:00 to 19:00 peak hours">');
    var peakX = padL + 32 * barStep;
    var peakW = 6 * barStep;
    svg.push('<rect x="' + peakX.toFixed(1) + '" y="' + padT + '" width="' + peakW.toFixed(1) + '" height="' + plotH + '" fill="#fdf3e7"/>');

    for (var g = 0; g <= 4; g++) {
      var val = (ceil * g) / 4;
      var y = padT + plotH - (plotH * g) / 4;
      svg.push('<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#dce6e4" stroke-width="1"/>');
      svg.push('<text x="' + (padL - 6) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#4f5f5c">' + val.toFixed(2) + '</text>');
    }
    svg.push('<text x="12" y="' + (padT + plotH / 2) + '" text-anchor="middle" font-size="11" fill="#4f5f5c" transform="rotate(-90 12 ' + (padT + plotH / 2) + ')">kWh / 30 min</text>');

    for (var i = 0; i < 48; i++) {
      var v = avg[i];
      var bh = (v / ceil) * plotH;
      var x = padL + i * barStep + (barStep - barW) / 2;
      var yBar = padT + plotH - bh;
      var isPeak = (i >= 32 && i < 38);
      var fill = isPeak ? "#d9822b" : "#0f4c45";
      var hh = Math.floor(i / 2);
      var mm = (i % 2) * 30;
      var label = pad2(hh) + ":" + pad2(mm);
      svg.push('<rect x="' + x.toFixed(1) + '" y="' + yBar.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0.5, bh).toFixed(1) + '" rx="1.5" fill="' + fill + '"><title>' + label + " UK local: " + v.toFixed(3) + " kWh avg</title></rect>");
    }

    for (var h = 0; h <= 24; h += 4) {
      var xTick = padL + (h * 2) * barStep;
      svg.push('<text x="' + xTick.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="11" fill="#4f5f5c">' + pad2(h) + ':00</text>');
    }
    svg.push('</svg>');
    wrap.innerHTML = svg.join("");
  }

  function fmtGbp(v) {
    var sign = v < 0 ? "−" : "";
    return sign + "£" + Math.abs(v).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtGbp0(v) {
    var sign = v < 0 ? "−" : "";
    return sign + "£" + Math.round(Math.abs(v)).toLocaleString("en-GB");
  }
  function fmtSignedGbp(v) {
    if (Math.abs(v) < 0.005) return "£0";
    return (v < 0 ? "−£" : "+£") + Math.abs(v).toLocaleString("en-GB", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }


  function fmtKwh(v) {
    return v.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " kWh";
  }

  // Explains how a Tesla app (or other power) export was read: column used, units, interval and totals.
  function renderPowerNote(stats) {
    var el = document.getElementById("tbc-power-note");
    if (!el) return;
    var p = stats && stats.power;
    if (!p) { el.hidden = true; el.innerHTML = ""; return; }
    var t = p.totals;
    var lines = [];
    lines.push("<strong>" + esc(p.format) + " detected.</strong> Tariff costs use " + esc(p.usedColumn) + ". Readings are " + esc(p.unitText) + "; each reading is converted to kWh" + (p.kind === "power" ? " (power × " + p.intervalMinutes + " minutes)" : "") + " and grouped into half hours in UK time.");
    var info = [];
    if (p.hasGridImport) info.push("Grid imported " + fmtKwh(t.gridImport));
    if (p.hasGridExport) info.push("Grid exported " + fmtKwh(t.gridExport));
    if (p.hasHome) info.push((p.homeIsTotal ? "Home total " : "Home ") + fmtKwh(t.home));
    if (p.hasHomeUsed && p.homeIsTotal) info.push("Home used (excluding charging) " + fmtKwh(t.homeUsed));
    if (p.hasHomeCharged) info.push("Home charged " + fmtKwh(t.homeCharged));
    if (p.hasSolar) info.push("Solar generated " + fmtKwh(t.solar));
    if (info.length) lines.push("Totals for information: " + info.join(" · ") + ".");
    if (p.hasHomeCharged && t.homeCharged > 0.05) {
      lines.push("“Home - Total” includes “Home - Charged” (" + fmtKwh(t.homeCharged) + "), which is EV or battery charging at home. Grid charging overnight is normal on an off-peak tariff, so a high night-time grid import is not an error.");
    }
    if (p.gapHours > 0.01) lines.push("There are gaps of about " + p.gapHours.toFixed(1) + " hours between readings. The period is measured from the first to the last reading, so gaps count towards the days covered.");
    var html = lines.map(function (l) { return '<p style="margin:.2rem 0">' + l + "</p>"; }).join("");
    if (p.warnings.length) {
      html += '<p style="margin:.35rem 0 0"><strong>Check this data:</strong> ' + p.warnings.map(esc).join(" ") + "</p>";
      el.className = "tbc-status is-warn";
    } else {
      el.className = "tbc-status";
    }
    el.innerHTML = html;
    el.hidden = false;
  }

  function renderAll() {
    var emptyEl = document.getElementById("tbc-empty");
    var popEl = document.getElementById("tbc-populated");
    if (!state.rows.length || !state.stats) {
      renderPowerNote(null);
      if (emptyEl) emptyEl.hidden = false;
      if (popEl) popEl.hidden = true;
      return;
    }
    if (emptyEl) emptyEl.hidden = true;
    if (popEl) popEl.hidden = false;

    var settings = readSettings();
    var stats = state.stats;
    var pattern = computeUsagePattern(state.rows);
    var comp = compareTariffs(state.rows, stats, settings, state.agile);
    state.agile.matchedCount = comp.agileMatched;

    var annualKwh = stats.daysCovered > 0 ? stats.totalKwh * (365 / stats.daysCovered) : 0;
    var dailyKwh = stats.daysCovered > 0 ? stats.totalKwh / stats.daysCovered : 0;

    var cardsEl = document.getElementById("tbc-summary-cards");
    if (cardsEl) {
      cardsEl.innerHTML = [
        '<div class="cp-card"><span>Period covered</span><b>' + stats.daysCovered.toFixed(1) + ' days</b><small>' + esc(stats.startDate) + ' to ' + esc(stats.endDate) + '</small></div>',
        '<div class="cp-card"><span>' + (stats.power ? (stats.power.usedGrid ? "Grid import" : "Home usage") : "Total usage") + '</span><b>' + stats.totalKwh.toLocaleString("en-GB", { maximumFractionDigits: 1 }) + ' kWh</b><small>' + dailyKwh.toFixed(1) + ' kWh/day (' + Math.round(annualKwh).toLocaleString("en-GB") + ' kWh/yr est.)</small></div>',
        '<div class="cp-card"><span>Peak share (16:00–19:00)</span><b>' + pattern.peakSharePct.toFixed(1) + '%</b><small>' + pattern.peakKwh.toLocaleString("en-GB", { maximumFractionDigits: 1 }) + ' kWh in evening peak</small></div>'
      ].join("");
    }

    var periodNote = document.getElementById("tbc-period-note");
    if (periodNote) {
      var notes = [];
      if (state.isSample) notes.push("Made-up sample data, not anyone's real usage.");
      if (stats.power) {
        notes.push(stats.sourceReadings.toLocaleString("en-GB") + " readings at " + stats.power.intervalMinutes + "-minute intervals, grouped into " + stats.uniqueRows.toLocaleString("en-GB") + " half-hour slots (UK time)");
      } else {
        notes.push(stats.uniqueRows.toLocaleString("en-GB") + " " + stats.intervalMinutes + "-minute intervals loaded");
      }
      if (stats.duplicatesRemoved > 0) notes.push(stats.duplicatesRemoved + " duplicate(s) removed");
      if (stats.dstDays.length) notes.push("UK clock-change day handled: " + stats.dstDays.join(", "));
      if (stats.daysCovered < 360) notes.push("Annualised figures scale linearly from " + stats.daysCovered.toFixed(1) + " days — seasonal patterns can skew a part-year estimate.");
      periodNote.textContent = notes.join(" · ");
    }

    renderPowerNote(stats);

    var capBreak = document.getElementById("tbc-cap-breakdown");
    if (capBreak) {
      var parts = Object.keys(comp.capDays).map(function (lbl) {
        return lbl + " (" + comp.capDays[lbl].toFixed(1) + " days)";
      });
      capBreak.textContent = "Ofgem price-cap periods applied by date: " + parts.join(", ") + "." + (comp.capOutside ? " Dates outside Apr 2026–Mar 2027 used the nearest verified cap period." : "");
    }

    var minAnnual = Math.min.apply(null, comp.tariffs.map(function (t) { return t.annualGbp; }));
    var tBody = document.getElementById("tbc-tariff-tbody");
    if (tBody) {
      tBody.innerHTML = comp.tariffs.map(function (t) {
        var isLowest = Math.abs(t.annualGbp - minAnnual) < 0.01;
        var badgeCls = /Example|Fallback/i.test(t.badge) ? "tbc-badge tbc-badge-ex" : "tbc-badge";
        return '<tr' + (isLowest ? ' class="tbc-highlight-row"' : '') + '>' +
          '<td class="tbc-wrap">' + esc(t.name) + '<br><span class="' + badgeCls + '">' + esc(t.badge) + '</span></td>' +
          '<td class="num">' + fmtGbp(t.periodGbp) + '</td>' +
          '<td class="num">' + fmtGbp0(t.annualGbp) + '/yr</td>' +
          '<td class="num">' + t.allInP.toFixed(2) + 'p</td>' +
          '<td class="num">' + (t.key === "svt" ? "Baseline" : fmtSignedGbp(t.diffVsSvtAnnual) + "/yr") + '</td>' +
          '</tr>';
      }).join("");
    }

    var tCaveat = document.getElementById("tbc-tariff-caveat");
    if (tCaveat) {
      tCaveat.textContent = "The shaded row shows the lowest estimated cost on these inputs. Tariff eligibility varies (for example, Intelligent Octopus Go requires a compatible EV or charger, and Cosy Octopus requires a heat pump).";
    }

    var batTariffLabels = {
      iog: "Intelligent Go-style overnight (23:30–05:30)",
      eco7: "Economy 7 (" + (settings.eco7.win === "0000-0700" ? "00:00–07:00" : "00:30–07:30") + ")",
      cosy: "Cosy Octopus (3 cheap windows)",
      agile: "Agile Octopus (cheapest daily slots)"
    };
    var batIntro = document.getElementById("tbc-battery-intro");
    if (batIntro) {
      batIntro.textContent = "Simulated on " + (batTariffLabels[settings.battery.tariff] || settings.battery.tariff) + " with " + Math.round(settings.battery.eff * 100) + "% round-trip efficiency and a " + settings.battery.maxKw.toFixed(1) + " kW power limit. Saving shown is the extra saving a battery adds on top of that tariff.";
    }

    var sizesToRun = DEFAULT_BATTERY_SIZES.map(function (sz) {
      return { size: sz, label: sz + " kWh", cost: defaultBatteryCost(sz) };
    });
    if (settings.battery.customKwh > 0) {
      var cCost = settings.battery.customCostOverride !== null ? settings.battery.customCostOverride : defaultBatteryCost(settings.battery.customKwh);
      sizesToRun.push({ size: settings.battery.customKwh, label: settings.battery.customKwh + " kWh (custom)", cost: cCost });
    }

    var batBody = document.getElementById("tbc-battery-tbody");
    if (batBody) {
      batBody.innerHTML = sizesToRun.map(function (item) {
        var res = simulateOneBattery(state.rows, stats, settings.battery.tariff, settings, state.agile, item.size, item.cost);
        var pb = isFinite(res.paybackYears) ? (res.paybackYears.toFixed(1) + " yrs") : "No payback";
        return '<tr>' +
          '<td><strong>' + esc(item.label) + '</strong></td>' +
          '<td class="num">' + fmtGbp0(res.costGbp) + '</td>' +
          '<td class="num">' + fmtGbp(res.periodSavingGbp) + '</td>' +
          '<td class="num">' + fmtGbp0(res.annualSavingGbp) + '/yr</td>' +
          '<td class="num">' + esc(pb) + '</td>' +
          '<td class="num">' + res.shiftPct.toFixed(0) + '%</td>' +
          '</tr>';
      }).join("");
    }

    var peakSum = document.getElementById("tbc-peak-summary");
    if (peakSum) {
      peakSum.textContent = "Peak hours are defined as 16:00–19:00 UK local time (3 hours, 12.5% of the day). Your loaded data puts " + pattern.peakSharePct.toFixed(1) + "% of total electricity (" + pattern.peakKwh.toFixed(1) + " of " + pattern.totalKwh.toFixed(1) + " kWh) into that window.";
    }
    renderUsageChart(pattern);
  }

  async function handleFiles(fileList) {
    if (!fileList || !fileList.length) return;
    var texts = [];
    var names = [];
    for (var i = 0; i < fileList.length; i++) {
      names.push(fileList[i].name);
      texts.push(await fileList[i].text());
    }
    loadCsvTexts(texts, false, names.join(", "));
  }

  function loadCsvTexts(texts, isSample, label) {
    var statusEl = document.getElementById("tbc-file-status");
    var parsed = parseUsageCsvs(texts);
    if (!parsed.rows.length) {
      renderPowerNote(null);
      if (statusEl) {
        statusEl.className = "tbc-status is-err";
        statusEl.textContent = "No valid usage rows found in " + label + ". Check that the file has a timestamp/Start column and a numeric kWh/Consumption column.";
      }
      return;
    }
    state.rows = parsed.rows;
    state.stats = parsed.stats;
    state.isSample = !!isSample;
    state.agile.loaded = false;
    state.agile.ratesMap = Object.create(null);

    if (statusEl) {
      statusEl.className = "tbc-status";
      statusEl.textContent = (isSample ? "Loaded made-up sample CSV, not anyone's real usage" : "Loaded " + parsed.stats.fileCount + " file(s): " + label) +
        " — " + (parsed.stats.power
          ? parsed.stats.sourceReadings.toLocaleString("en-GB") + " readings grouped into " + parsed.stats.uniqueRows.toLocaleString("en-GB") + " half-hour slots"
          : parsed.stats.uniqueRows.toLocaleString("en-GB") + " rows") + " (" + parsed.stats.startDate + " to " + parsed.stats.endDate + ")" +
        (parsed.stats.duplicatesRemoved ? ", " + parsed.stats.duplicatesRemoved + " duplicate(s) removed" : "") +
        (parsed.stats.skippedRows ? ", " + parsed.stats.skippedRows + " invalid row(s) skipped" : "") + ".";
    }
    renderAll();
    fetchAgileForLoadedData();
  }

  function downloadSampleCsv() {
    var csv = generateSampleCsv();
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "moneybysharma-sample-usage-sep-dec-2026.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function resetRates() {
    var map = {
      "tbc-svt-q2-u": DEFAULT_RATES.svtQ2U, "tbc-svt-q2-s": DEFAULT_RATES.svtQ2S,
      "tbc-svt-q3-u": DEFAULT_RATES.svtQ3U, "tbc-svt-q3-s": DEFAULT_RATES.svtQ3S,
      "tbc-svt-q4-u": DEFAULT_RATES.svtQ4U, "tbc-svt-q4-s": DEFAULT_RATES.svtQ4S,
      "tbc-svt-q1-u": DEFAULT_RATES.svtQ1U, "tbc-svt-q1-s": DEFAULT_RATES.svtQ1S,
      "tbc-eco7-night": DEFAULT_RATES.eco7Night, "tbc-eco7-day": DEFAULT_RATES.eco7Day,
      "tbc-eco7-sc": DEFAULT_RATES.eco7Sc, "tbc-eco7-win": DEFAULT_RATES.eco7Win,
      "tbc-iog-cheap": DEFAULT_RATES.iogCheap, "tbc-iog-day": DEFAULT_RATES.iogDay, "tbc-iog-sc": DEFAULT_RATES.iogSc,
      "tbc-cosy-cheap": DEFAULT_RATES.cosyCheap, "tbc-cosy-std": DEFAULT_RATES.cosyStd,
      "tbc-cosy-peak": DEFAULT_RATES.cosyPeak, "tbc-cosy-sc": DEFAULT_RATES.cosySc,
      "tbc-agile-sc": state.agile.standingP !== null ? state.agile.standingP.toFixed(2) : DEFAULT_RATES.agileSc,
      "tbc-agile-fb": DEFAULT_RATES.agileFb
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = String(map[id]);
    });
    renderAll();
  }

  function init() {
    var drop = document.getElementById("tbc-drop");
    var fileInput = document.getElementById("tbc-files");
    var loadSampleBtn = document.getElementById("tbc-load-sample");
    var dlSampleBtn = document.getElementById("tbc-download-sample");
    var fetchAgileBtn = document.getElementById("tbc-fetch-agile");
    var resetBtn = document.getElementById("tbc-reset-rates");
    var form = document.getElementById("tbc-form");
    var regionEl = document.getElementById("tbc-region");

    if (!form) return;

    if (drop && fileInput) {
      drop.addEventListener("click", function () { fileInput.click(); });
      drop.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); }
      });
      ["dragenter", "dragover"].forEach(function (ev) {
        drop.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); drop.classList.add("is-over"); });
      });
      ["dragleave", "drop"].forEach(function (ev) {
        drop.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); drop.classList.remove("is-over"); });
      });
      drop.addEventListener("drop", function (e) {
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
          handleFiles(e.dataTransfer.files);
        }
      });
      fileInput.addEventListener("change", function () {
        if (fileInput.files && fileInput.files.length) handleFiles(fileInput.files);
      });
    }

    if (loadSampleBtn) {
      loadSampleBtn.addEventListener("click", function () {
        loadCsvTexts([generateSampleCsv()], true, "sample CSV");
      });
    }
    if (dlSampleBtn) dlSampleBtn.addEventListener("click", downloadSampleCsv);
    if (fetchAgileBtn) fetchAgileBtn.addEventListener("click", fetchAgileForLoadedData);
    if (resetBtn) resetBtn.addEventListener("click", resetRates);
    if (regionEl) {
      regionEl.addEventListener("change", function () {
        if (state.rows.length) fetchAgileForLoadedData();
      });
    }

    form.addEventListener("input", function (e) {
      if (e.target && e.target.id !== "tbc-files" && e.target.id !== "tbc-region") renderAll();
    });
    form.addEventListener("change", function (e) {
      if (e.target && e.target.id !== "tbc-files" && e.target.id !== "tbc-region") renderAll();
    });
  }

  window.MBS_TariffChecker = {
    parseUsageCsvs: parseUsageCsvs,
    computeUsagePattern: computeUsagePattern,
    fetchAgileForLoadedData: fetchAgileForLoadedData,
    generateSampleCsv: generateSampleCsv,
    compareTariffs: compareTariffs,
    simulateOneBattery: simulateOneBattery,
    defaultBatteryCost: defaultBatteryCost,
    getUkOffsetMinutes: getUkOffsetMinutes,
    utcMsToUkLocal: utcMsToUkLocal,
    readSettings: readSettings,
    state: state
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
