import test from 'node:test';
import assert from 'node:assert/strict';
import { extract, docxLines, pdfLines } from '../src/extract.js';
import { diagnose, parse } from '../src/engine.js';

test('finds questions in the layouts worksheets use', () => {
  assert.deepEqual(extract(['Name: ______   Date: ______', '1) 0.45 ___ 0.5    2) 1.2 ○ 1.15', '3. 0.7   0.65', '4. Which is bigger, 0.3 or 0.25?', 'Page 2']),
    ['0.45 ? 0.5', '1.2 ? 1.15', '0.7 ? 0.65', '0.3 ? 0.25']);
  assert.deepEqual(extract(['1.   52        2.   64', '- 27      - 38', '3) 402 - 128 = _____', '1,000 - 1']),
    ['52 - 27', '64 - 38', '402 - 128', '1000 - 1']);
  assert.deepEqual(extract(['Chapter 3', 'Order 3 7 9', '1/2 - 1/4']), []);
});

test('reads a Word file', async () => {
  const { execFileSync } = await import('node:child_process');
  const { mkdtempSync, mkdirSync, writeFileSync, readFileSync } = await import('node:fs');
  const dir = mkdtempSync('/tmp/alibi-docx-');
  mkdirSync(`${dir}/word`);
  writeFileSync(`${dir}/word/document.xml`, '<w:document><w:body><w:p><w:r><w:t>1) 0.45 &lt; 0.5</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>52</w:t></w:r></w:p><w:p><w:r><w:t>- 27</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>');
  execFileSync('zip', ['-q', '-r', 'a.docx', 'word'], { cwd: dir });
  assert.deepEqual(extract(await docxLines(readFileSync(`${dir}/a.docx`))), ['0.45 ? 0.5', '52 - 27']);
});

test('rebuilds PDF lines by position', () => {
  const at = (str, x, y) => ({ str, width: str.length * 6, transform: [1, 0, 0, 1, x, y] });
  assert.deepEqual(pdfLines([at('- 27', 40, 80), at('52', 50, 100), at('1.', 20, 100)]), ['1.   52', '- 27']);
});

test('names the method that explains a pupil\'s wrong answers', () => {
  const { problems } = parse('52 - 27\n81 - 46\n64 - 31');
  const out = diagnose(problems, ['35', '45', '33']);
  assert.equal(out.wrong, 2);
  assert.ok(['flip', 'free'].includes(out.matches[0].method.id));
  assert.equal(out.matches[0].explains, 2);
  assert.equal(diagnose(problems, ['25', '35', '33']).matches.length, 0);
});
