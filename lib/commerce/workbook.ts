import { strToU8, zipSync } from "fflate";
type Cell = string | number | undefined | null;
export type Sheet = { name: string; rows: Cell[][] };
const sheetNS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const relNS =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const packNS = "http://schemas.openxmlformats.org/package/2006/relationships";
const xml = (value: string) =>
  strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + value);
function escape(value: Cell) {
  return Array.from(String(value ?? ""))
    .filter(
      (c) =>
        c === "\t" ||
        c === "\n" ||
        c === "\r" ||
        /^[\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]$/u.test(c),
    )
    .slice(0, 32000)
    .join("")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
function column(n: number): string {
  return n >= 26
    ? column(Math.floor(n / 26) - 1) + column(n % 26)
    : String.fromCharCode(n + 65);
}
function sheetXml(rows: Cell[][]) {
  const widths = rows[0].map((_, i) =>
    Math.min(
      48,
      rows.reduce((n, row) => Math.max(n, String(row[i] ?? "").length + 4), 15),
    ),
  );
  const cols = widths
    .map(
      (w, i) =>
        `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`,
    )
    .join("");
  // Text always uses explicit string cells. A product name beginning with '=' stays literal.
  const data = rows
    .map(
      (row, i) =>
        `<row r="${i + 1}">` +
        row
          .map((v, j) => {
            const address = column(j) + (i + 1);
            if (typeof v === "number" && Number.isFinite(v))
              return `<c r="${address}" t="n"><v>${v}</v></c>`;
            return `<c r="${address}" s="${i === 0 ? 1 : 0}" t="inlineStr"><is><t xml:space="preserve">${escape(v)}</t></is></c>`;
          })
          .join("") +
        "</row>",
    )
    .join("");
  return xml(
    `<worksheet xmlns="${sheetNS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${data}</sheetData><autoFilter ref="A1:${column(widths.length - 1)}${rows.length}"/></worksheet>`,
  );
}
export function workbook(sheets: Sheet[]) {
  const main = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const each = (f: (name: string, id: number) => string) =>
    sheets.map((s, i) => f(escape(s.name), i + 1)).join("");
  const parts: Record<string, Uint8Array> = {
    "[Content_Types].xml": xml(
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${main}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${main}styles+xml"/>${each((_, i) => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="${main}worksheet+xml"/>`)}</Types>`,
    ),
    "_rels/.rels": xml(
      `<Relationships xmlns="${packNS}"><Relationship Id="rId1" Type="${relNS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ),
    "xl/workbook.xml": xml(
      `<workbook xmlns="${sheetNS}" xmlns:r="${relNS}"><sheets>${each((n, i) => `<sheet name="${n}" sheetId="${i}" r:id="rId${i}"/>`)}</sheets></workbook>`,
    ),
    "xl/_rels/workbook.xml.rels": xml(
      `<Relationships xmlns="${packNS}">${each((_, i) => `<Relationship Id="rId${i}" Type="${relNS}/worksheet" Target="worksheets/sheet${i}.xml"/>`)}<Relationship Id="styles" Type="${relNS}/styles" Target="styles.xml"/></Relationships>`,
    ),
    "xl/styles.xml": xml(
      `<styleSheet xmlns="${sheetNS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF065F46"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    ),
  };
  sheets.forEach((s, i) => {
    parts["xl/worksheets/sheet" + (i + 1) + ".xml"] = sheetXml(s.rows);
  });
  return zipSync(parts, { level: 4 });
}
