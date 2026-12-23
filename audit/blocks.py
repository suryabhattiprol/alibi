# Splits cached IM pages into blocks (practice problem, or lesson activity) as plain text, in document order.
import sys, re, html, glob, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
def text(s):
    s = re.sub(r'(?s)<(script|style).*?</\1>', ' ', s)
    s = re.sub(r'(?i)</(li|p|tr|h\d|div|ol|ul)>|<br[^>]*>', '\n', s)
    s = html.unescape(re.sub(r'<[^>]+>', ' ', s))
    return '\n'.join(l for l in (' '.join(x.split()) for x in s.split('\n')) if l)
def blocks(path):
    s = open(path, encoding='utf-8').read()
    heads = list(re.finditer(r'<h([1-4])[^>]*>(.*?)</h\1>', s, re.S))
    name = os.path.basename(path)[:-5]
    if name.endswith('practice'):
        marks = [(m.start(), text(m[2])) for m in heads if re.match(r'\s*(Problem \d+|Solution|Section [A-Z]:)', text(m[2]))]
        section, out = '', []
        for i, (at, t) in enumerate(marks):
            if t.startswith('Section'): section = t
            elif t.startswith('Problem'):
                end = marks[i + 1][0] if i + 1 < len(marks) else len(s)
                out.append((f'{section.split(":")[0]} {t}', text(s[at:end])))
        return out
    marks = [(m.start(), int(m[1]), text(m[2])) for m in heads]
    out, current, k = [], '', 0
    for i, (at, lv, t) in enumerate(marks):
        if re.match(r'(Warm-up|Activity \d|Cool-down)', t):
            current = t.split(' (')[0]
        elif t == 'Student Facing':
            out.append((current, text(s[at:(marks[i + 1][0] if i + 1 < len(marks) else len(s))])))
    return out
if __name__ == '__main__':
    for n in sys.argv[1:]:
        for label, body in blocks(os.path.join(HERE, 'cache/pages', n + '.html')):
            print(f'@@@ {n} :: {label}\n{body}')
