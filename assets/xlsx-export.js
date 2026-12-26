/* MoneyBySharma self-hosted pure-JS OOXML (.xlsx) generator — 100% client-side, zero dependencies, no macros */
(function (global) {
  "use strict";

  var te = new TextEncoder();

  // IEEE 802.3 CRC32 table
  var CRC_TABLE = new Uint32Array(256);
  for (var i = 0; i < 256; i++) {
    var c = i;
    for (var k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    CRC_TABLE[i] = c >>> 0;
  }

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function u16(v) { return [v & 0xff, (v >>> 8) & 0xff]; }
  function u32(v) { return [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff]; }

  function buildZip(files) {
    var localParts = [];
    var centralParts = [];
    var offset = 0;
    var now = new Date();
    var dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31);
    var dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);

    for (var i = 0; i < files.length; i++) {
      var nameBytes = te.encode(files[i].name);
      var dataBytes = typeof files[i].data === "string" ? te.encode(files[i].data) : files[i].data;
      var crc = crc32(dataBytes);
      var len = dataBytes.length;

      var localHeader = new Uint8Array([
        0x50, 0x4b, 0x03, 0x04, // signature
        20, 0,                  // version needed
        0, 8,                   // UTF-8 flag (bit 11)
        0, 0,                   // STORE (no compression)
        ...u16(dosTime),
        ...u16(dosDate),
        ...u32(crc),
        ...u32(len),
        ...u32(len),
        ...u16(nameBytes.length),
        0, 0                    // extra len
      ]);
      localParts.push(localHeader, nameBytes, dataBytes);

      var centralHeader = new Uint8Array([
        0x50, 0x4b, 0x01, 0x02, // signature
        20, 0,                  // version made by
        20, 0,                  // version needed
        0, 8,                   // UTF-8 flag
        0, 0,                   // STORE
        ...u16(dosTime),
        ...u16(dosDate),
        ...u32(crc),
        ...u32(len),
        ...u32(len),
        ...u16(nameBytes.length),
        0, 0,                   // extra len
        0, 0,                   // comment len
        0, 0,                   // disk number
        0, 0,                   // internal attrs
        0, 0, 0, 0,             // external attrs
        ...u32(offset)
      ]);
      centralParts.push(centralHeader, nameBytes);

      offset += localHeader.length + nameBytes.length + dataBytes.length;
    }

    var cdSize = 0;
    for (var j = 0; j < centralParts.length; j++) cdSize += centralParts[j].length;

    var eocd = new Uint8Array([
      0x50, 0x4b, 0x05, 0x06,
      0, 0, 0, 0,
      ...u16(files.length),
      ...u16(files.length),
      ...u32(cdSize),
      ...u32(offset),
      0, 0
    ]);

    var totalLen = offset + cdSize + eocd.length;
    var out = new Uint8Array(totalLen);
    var pos = 0;
    for (var a = 0; a < localParts.length; a++) { out.set(localParts[a], pos); pos += localParts[a].length; }
    for (var b = 0; b < centralParts.length; b++) { out.set(centralParts[b], pos); pos += centralParts[b].length; }
    out.set(eocd, pos);
    return out;
  }

  function escXml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function colLetter(n) {
    // 1-indexed: 1 -> A, 26 -> Z, 27 -> AA
    var s = "";
    var num = n;
    while (num > 0) {
      var rem = (num - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      num = Math.floor((num - 1) / 26);
    }
    return s;
  }

  /* Style indices:
     0: default body
     1: title banner (#0f4c45 fill, white bold 14pt)
     2: subtitle (#e7f2ef fill, #0f4c45 italic 10pt)
     3: table header (#0f4c45 fill, white bold 10pt, border)
     4: input text (#e7f2ef fill, #14211f 10pt, border)
     5: input currency (#e7f2ef fill, £#,##0.00, border)
     6: input integer (#e7f2ef fill, #,##0, border)
     7: input percent (#e7f2ef fill, 0.0%, border)
     8: output text (white fill, border)
     9: output currency (white fill, £#,##0.00, border)
     10: output integer (white fill, #,##0, border)
     11: output percent (white fill, 0.0%, border)
     12: total label (#e7f2ef fill, bold #0f4c45, border)
     13: total currency (#e7f2ef fill, bold #0f4c45, £#,##0.00, border)
     14: total integer (#e7f2ef fill, bold #0f4c45, #,##0, border)
     15: total percent (#e7f2ef fill, bold #0f4c45, 0.0%, border)
     16: orange accent text (#d9822b fill, bold #1a1a1a dark text, border)
     17: orange accent currency (#d9822b fill, bold #1a1a1a dark text, £#,##0.00, border)
     18: muted note (#4a5a57 italic 9pt)
     19: section subheading (#e7f2ef fill, bold #0f4c45 11pt)
     20: input decimal (#e7f2ef fill, 0.00, border)
     21: output decimal (white fill, 0.00, border)
  */
  var STYLES_XML = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    '<numFmts count="4">',
    '<numFmt numFmtId="164" formatCode="&quot;£&quot;#,##0.00;-&quot;£&quot;#,##0.00;&quot;£&quot;0.00"/>',
    '<numFmt numFmtId="165" formatCode="#,##0"/>',
    '<numFmt numFmtId="166" formatCode="0.0%"/>',
    '<numFmt numFmtId="167" formatCode="0.00"/>',
    '</numFmts>',
    '<fonts count="8">',
    '<font><sz val="10"/><color rgb="FF14211F"/><name val="Calibri"/></font>',
    '<font><b/><sz val="14"/><color rgb="FFFFFFFF"/><name val="Georgia"/></font>',
    '<font><i/><sz val="10"/><color rgb="FF0F4C45"/><name val="Calibri"/></font>',
    '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>',
    '<font><b/><sz val="10"/><color rgb="FF0F4C45"/><name val="Calibri"/></font>',
    '<font><b/><sz val="10"/><color rgb="FF1A1A1A"/><name val="Calibri"/></font>',
    '<font><i/><sz val="9"/><color rgb="FF4A5A57"/><name val="Calibri"/></font>',
    '<font><b/><sz val="11"/><color rgb="FF0F4C45"/><name val="Georgia"/></font>',
    '</fonts>',
    '<fills count="6">',
    '<fill><patternFill patternType="none"/></fill>',
    '<fill><patternFill patternType="gray125"/></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FF0F4C45"/><bgColor indexed="64"/></patternFill></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFE7F2EF"/><bgColor indexed="64"/></patternFill></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFD9822B"/><bgColor indexed="64"/></patternFill></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/><bgColor indexed="64"/></patternFill></fill>',
    '</fills>',
    '<borders count="3">',
    '<border><left/><right/><top/><bottom/><diagonal/></border>',
    '<border><left style="thin"><color rgb="FFCBD5D2"/></left><right style="thin"><color rgb="FFCBD5D2"/></right><top style="thin"><color rgb="FFCBD5D2"/></top><bottom style="thin"><color rgb="FFCBD5D2"/></bottom><diagonal/></border>',
    '<border><left style="thin"><color rgb="FF0F4C45"/></left><right style="thin"><color rgb="FF0F4C45"/></right><top style="medium"><color rgb="FF0F4C45"/></top><bottom style="double"><color rgb="FF0F4C45"/></bottom><diagonal/></border>',
    '</borders>',
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>',
    '<cellXfs count="22">',
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>', // 0 default
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>', // 1 title
    '<xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>', // 2 subtitle
    '<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>', // 3 header
    '<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>', // 4 input text
    '<xf numFmtId="164" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>', // 5 input currency
    '<xf numFmtId="165" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>', // 6 input int
    '<xf numFmtId="166" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>', // 7 input pct
    '<xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>', // 8 output text
    '<xf numFmtId="164" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>', // 9 output currency
    '<xf numFmtId="165" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>', // 10 output int
    '<xf numFmtId="166" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>', // 11 output pct
    '<xf numFmtId="0" fontId="4" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>', // 12 total label
    '<xf numFmtId="164" fontId="4" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>', // 13 total currency
    '<xf numFmtId="165" fontId="4" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>', // 14 total int
    '<xf numFmtId="166" fontId="4" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>', // 15 total pct
    '<xf numFmtId="0" fontId="5" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>', // 16 orange text (dark ink)
    '<xf numFmtId="164" fontId="5" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>', // 17 orange currency (dark ink)
    '<xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1"/>', // 18 muted note
    '<xf numFmtId="0" fontId="7" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>', // 19 section heading
    '<xf numFmtId="167" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>', // 20 input decimal
    '<xf numFmtId="167" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>', // 21 output decimal
    '</cellXfs>',
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>',
    '</styleSheet>'
  ].join("");

  function buildSheetXml(sheet) {
    var colsXml = "";
    if (sheet.cols && sheet.cols.length) {
      colsXml = "<cols>";
      for (var c = 0; c < sheet.cols.length; c++) {
        var w = sheet.cols[c] || 14;
        colsXml += '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + w + '" customWidth="1"/>';
      }
      colsXml += "</cols>";
    }

    var rowsXml = [];
    for (var r = 0; r < sheet.rows.length; r++) {
      var row = sheet.rows[r];
      if (!row || !row.length) continue;
      var rNum = r + 1;
      var ht = (r === 0) ? ' ht="26" customHeight="1"' : '';
      var cells = [];
      for (var ci = 0; ci < row.length; ci++) {
        var cell = row[ci];
        if (cell === null || cell === undefined) continue;
        var ref = colLetter(ci + 1) + rNum;
        var style = 0;
        var val = cell;
        var formula = null;

        if (typeof cell === "object" && cell !== null) {
          style = cell.s || 0;
          if (cell.f !== undefined && cell.f !== null) {
            formula = String(cell.f).replace(/^=/, "");
          } else {
            val = cell.v;
          }
        }

        var sAttr = style ? ' s="' + style + '"' : "";
        if (formula !== null) {
          cells.push('<c r="' + ref + '"' + sAttr + '><f>' + escXml(formula) + '</f></c>');
        } else if (typeof val === "number" && isFinite(val)) {
          cells.push('<c r="' + ref + '"' + sAttr + '><v>' + val + '</v></c>');
        } else if (typeof val === "boolean") {
          cells.push('<c r="' + ref + '"' + sAttr + ' t="b"><v>' + (val ? 1 : 0) + '</v></c>');
        } else {
          var str = val == null ? "" : String(val);
          cells.push('<c r="' + ref + '"' + sAttr + ' t="inlineStr"><is><t>' + escXml(str) + '</t></is></c>');
        }
      }
      if (cells.length) {
        rowsXml.push('<row r="' + rNum + '"' + ht + '>' + cells.join("") + '</row>');
      }
    }

    var mergeXml = "";
    if (sheet.merges && sheet.merges.length) {
      mergeXml = '<mergeCells count="' + sheet.merges.length + '">' +
        sheet.merges.map(function (m) { return '<mergeCell ref="' + escXml(m) + '"/>'; }).join("") +
        '</mergeCells>';
    }

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView workbookViewId="0"/></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="18"/>' +
      colsXml +
      '<sheetData>' + rowsXml.join("") + '</sheetData>' +
      mergeXml +
      '</worksheet>';
  }

  function sanitizeSheetName(name, idx) {
    var clean = String(name || ("Sheet" + (idx + 1))).replace(/[\[\]\*\?\/\\:]/g, " ").trim().slice(0, 31);
    return clean || ("Sheet" + (idx + 1));
  }

  function buildWorkbook(sheets) {
    var files = [];
    var contentTypes = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Default Extension="xml" ContentType="application/xml"/>',
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    ];
    var wbSheets = [];
    var wbRels = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
    ];

    for (var i = 0; i < sheets.length; i++) {
      var sid = i + 1;
      var sname = sanitizeSheetName(sheets[i].name, i);
      contentTypes.push('<Override PartName="/xl/worksheets/sheet' + sid + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>');
      wbSheets.push('<sheet name="' + escXml(sname) + '" sheetId="' + sid + '" r:id="rId' + sid + '"/>');
      wbRels.push('<Relationship Id="rId' + sid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + sid + '.xml"/>');
      files.push({ name: "xl/worksheets/sheet" + sid + ".xml", data: buildSheetXml(sheets[i]) });
    }

    contentTypes.push('</Types>');
    wbRels.push('</Relationships>');

    var rootRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>';

    var workbookXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<bookViews><workbookView xWindow="0" yWindow="0" windowWidth="22000" windowHeight="14000"/></bookViews>' +
      '<sheets>' + wbSheets.join("") + '</sheets>' +
      '<calcPr calcId="191029" fullCalcOnLoad="1"/>' +
      '</workbook>';

    files.unshift(
      { name: "[Content_Types].xml", data: contentTypes.join("") },
      { name: "_rels/.rels", data: rootRels },
      { name: "xl/workbook.xml", data: workbookXml },
      { name: "xl/_rels/workbook.xml.rels", data: wbRels.join("") },
      { name: "xl/styles.xml", data: STYLES_XML }
    );

    return buildZip(files);
  }

  function downloadWorkbook(filename, sheets) {
    var bytes = buildWorkbook(sheets);
    var blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1000);
    return bytes;
  }

  global.MBSXlsx = {
    colLetter: colLetter,
    buildWorkbook: buildWorkbook,
    downloadWorkbook: downloadWorkbook
  };
})(window);
