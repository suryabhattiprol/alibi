// Turns a teacher's worksheet (PDF, Word or text) into one question per line.

const N = String.raw`(?:\d{1,9}(?:\.\d{1,6})?|\.\d{1,6})`;
const MARKER = /(^|\s)(?:\(\d{1,3}\)|\d{1,3}\)|\d{1,3}\.(?=\s)|\([a-z]\)|[a-z][.)](?=\s)|q\s?\d{1,3}[.):])/gi;
const SUB = new RegExp(`(?<![\\d./])(${N})\\s*[-−–]\\s*(${N})(?![\\d/]|\\.\\d)`, 'g');
const CMP = new RegExp(`(?<![\\d./])(${N})\\s*(?:[<>=?○◯□☐]|_{2,}|\\bor\\b|\\bvs\\.?\\b|\\band\\b)\\s*[_?]*\\s*(${N})(?![\\d/]|\\.\\d)`, 'gi');
const ONLY_NUMBERS = new RegExp(`^(?:\\s*${N}(?=\\s|$))+\\s*$`);
const TAKEAWAYS = new RegExp(`^(?:\\s*[-−–]\\s*${N}(?=\\s|$))+\\s*$`);
const numbers = (s) => s.match(new RegExp(N, 'g')) ?? [];

export function extract(lines) {
  const found = [];
  const clean = lines.map((l) => l.replace(/\u00a0/g, ' ').replace(MARKER, '$1   ').replace(/(?<=\d),(?=\d{3}(?!\d))/g, '').trim()).filter(Boolean);
  for (let i = 0; i < clean.length; i++) {
    const line = clean[i];
    const next = clean[i + 1] ?? '';
    // Sums set out in columns: a row of top numbers, then a row of "- n" under them.
    if (ONLY_NUMBERS.test(line) && TAKEAWAYS.test(next) && numbers(line).length === numbers(next).length) {
      const low = numbers(next);
      numbers(line).forEach((top, k) => found.push(`${top} - ${low[k]}`));
      i++;
      continue;
    }
    const subs = [...line.matchAll(SUB)];
    if (subs.length) { for (const m of subs) found.push(`${m[1]} - ${m[2]}`); continue; }
    const cmps = [...line.matchAll(CMP)].filter((m) => m[1].includes('.') || m[2].includes('.'));
    if (cmps.length) { for (const m of cmps) found.push(`${m[1]} ? ${m[2]}`); continue; }
    // Two numbers with a drawn blank between them leave only the numbers in the text.
    if (ONLY_NUMBERS.test(line)) {
      const ns = numbers(line);
      if (ns.length % 2 === 0 && ns.some((n) => n.includes('.'))) {
        for (let k = 0; k < ns.length; k += 2) found.push(`${ns[k]} ? ${ns[k + 1]}`);
      }
    }
  }
  return found;
}

// A .docx file is a zip; the text lives in word/document.xml.
export async function docxLines(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a Word file');
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const [nameLen, extraLen, commentLen] = [28, 30, 32].map((o) => view.getUint16(at + o, true));
    const local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen));
    if (name === 'word/document.xml') {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      let data = bytes.subarray(start, start + size);
      if (method === 8) {
        const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        data = new Uint8Array(await new Response(stream).arrayBuffer());
      }
      return xmlLines(new TextDecoder().decode(data));
    }
    at += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error('not a Word file');
}

const ENTITIES = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&amp;': '&' };
function xmlLines(xml) {
  // A table row is one line on the page; its paragraphs are cells.
  const rows = xml.replace(/<w:tr[ >][\s\S]*?<\/w:tr>/g, (row) => `${row.replace(/<\/w:p>/g, '<w:tab/>')}</w:p>`);
  return rows.split(/<\/w:p>|<w:br\/>/).map((p) => [...p.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:(tab)\/>|<m:t(?: [^>]*)?>([^<]*)<\/m:t>/g)]
    .map((m) => (m[2] ? '   ' : m[1] ?? m[3])).join('').replace(/&(lt|gt|quot|apos|amp);/g, (e) => ENTITIES[e]));
}

// Rebuild the lines of a PDF page from where each piece of text sits.
export function pdfLines(items) {
  const rows = [];
  for (const it of items) {
    if (!it.str.trim()) continue;
    const [x, y] = [it.transform[4], it.transform[5]];
    let row = rows.find((r) => Math.abs(r.y - y) < 4);
    if (!row) rows.push((row = { y, parts: [] }));
    row.parts.push({ x, end: x + it.width, str: it.str });
  }
  return rows.sort((a, b) => b.y - a.y).map((r) => {
    let out = '', last = null;
    for (const p of r.parts.sort((a, b) => a.x - b.x)) {
      if (last !== null) out += p.x - last > 12 ? '   ' : p.x - last > 1.5 ? ' ' : '';
      out += p.str;
      last = p.end;
    }
    return out;
  });
}

export async function readWorksheet(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.docx')) return extract(await docxLines(await file.arrayBuffer()));
  if (name.endsWith('.pdf')) {
    const pdfjs = await import('../vendor/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
    const lines = [];
    for (let i = 1; i <= Math.min(doc.numPages, 10); i++) {
      lines.push(...pdfLines((await (await doc.getPage(i)).getTextContent()).items));
    }
    if (!lines.length) throw new Error('This PDF is a scan or picture, so there is no text to read. Type or paste the questions instead.');
    return extract(lines);
  }
  if (name.endsWith('.txt') || name.endsWith('.csv') || file.type.startsWith('text/')) return extract((await file.text()).split('\n'));
  throw new Error('Alibi reads PDF, Word (.docx) and text files. For a photo or an old .doc file, type or paste the questions.');
}
