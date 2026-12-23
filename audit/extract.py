# Builds cache/items.json (transcribed items, git-ignored) and sources.json (links and counts)
# from the cached pages, following RULE.md. Run: python3 -I audit/extract.py
import os, re, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
from blocks import blocks

CAP = 15
ORDER = {
    'compare': [('g4u4', 'A', range(1, 6)), ('g5u5', 'A', range(1, 11))],
    'subtract': [('g3u3', 'B', range(7, 13)), ('g2u7', 'AC', [1, 2, 3, 4, 12, 13, 14, 15, 16]),
                 ('g4u4', 'D', range(18, 23)), ('g2u2', 'AB', range(1, 11)), ('g5u5', 'B', range(11, 17))],
}

# Hand-check corrections: expressions printed as the heading of an already worked example, not asked of the student.
WORKED = {('g2u2_l8', 'Activity 2: Different Ways to Decompose'): ['65 - 28', '65 - 20 = 45', '15 - 8 = 7']}

def delatex(line):
    """Returns the plain form of a line that is nothing but one math span or bare digits, else None."""
    m = re.fullmatch(r'\s*\\\((.*)\\\)\s*[.,]?\s*', line)
    if m and '\\(' not in m[1]:
        s = m[1]
    elif re.fullmatch(r'[\d.,\s=?_<>+\-−–]+', line):
        s = line
    else:
        return None
    s = re.sub(r'\\underline\s*\{\s*(\\hspace\s*\{[^}]*\}|\\phantom\s*\{[^}]*\}|\s)*\}', '_', s)
    s = re.sub(r'\\boxed\s*\{\s*(\\phantom\s*\{[^}]*\})?\s*\}', '_', s)
    s = re.sub(r'\{,\}|,\\!|\\[,!;: ]|\\large|\\\s', lambda m: ',' if m[0] in (',\\!', '{,}') else ' ', s)
    s = s.replace('\\lt', '<').replace('\\gt', '>')
    return ' '.join(s.split())

def candidates(body, topic):
    out = []
    for line in body.split('\n'):
        s = delatex(line)
        if s is None or len(re.findall(r'\d+(?:[.,]\d+)*', s)) < 1:
            continue
        if re.search(r'\+|\\times|\\div|\\frac', s):
            continue  # other operations and fractions are not items
        if topic == 'subtract' and re.search(r'[-−–]', s):
            out.append(s)
        if topic == 'compare' and re.search(r'_|<|>|○|□', s):
            out.append(s)
    return out

BARE = {'subtract': re.compile(r'[\d.,]+\s*[-−–]\s*[\d.,]+\s*(=\s*[?_]*)?'),
        'compare': re.compile(r'[\d.,]+\s*_+\s*[\d.,]+')}  # a printed <, > or = makes it true/false, not a comparison item

def exclusions(topic, listed):
    """Counts, over every examined block, of math expressions of the topic that are not items, by reason."""
    n = {}
    def add(k, v=1): n[k] = n.get(k, 0) + v
    for _, page, label, body in listed:
        worked = WORKED.get((page, label), [])
        add('worked-example lines removed by hand check', sum(x in worked for x in candidates(body, topic)))
        for line in body.split('\n'):
            alone = delatex(line)
            for m in re.findall(r'\\\((.*?)\\\)', line):
                if topic == 'subtract' and re.search(r'\d\s*[-−–]\s*[\d_\\{]', m):
                    if alone is None: add('expression inside a sentence or story')
                    elif '\\frac' in m: add('fraction')
                    elif '\\begin' in m or re.search(r'=\s*\d', m): add('worked equation (answer already printed)')
                elif topic == 'compare' and re.search(r'\d.*(<|>|=|\\underline|\\boxed)', m):
                    if '\\frac' in m: add('fraction')
                    elif '\\times' in m or '+' in m or '\\div' in m: add('expression comparison or equation')
                    elif '\\boxed' in m: add('missing digit')
                    elif len(re.findall(r'<|>', m)) == 2: add('fill in a number between two others')
                    elif re.search(r'<|>|=', m): add('statement with the symbol printed (true or false, or worked)')
                    elif alone is None: add('expression inside a sentence or story')
        if topic == 'compare' and re.search(r'(?i)\border', body) and len(re.findall(r'\d+\.\d+', body)) >= 3:
            add('blocks asking to order a list of numbers')
    return n

def walk(topic):
    listed = []
    for unit, sections, _ in ORDER[topic]:
        for label, body in blocks(os.path.join(HERE, f'cache/pages/{unit}_practice.html')):
            if label.split()[1] in sections:
                listed.append((unit, f'{unit}_practice', label, body))
    for unit, _, lessons in ORDER[topic]:
        for n in lessons:
            for label, body in blocks(os.path.join(HERE, f'cache/pages/{unit}_l{n}.html')):
                listed.append((unit, f'{unit}_l{n}', label, body))
    return listed

items, extra, sources, tally = [], [], [], {}
for topic in ORDER:
    taken = 0
    t = tally[topic] = {'blocks_examined': 0, 'qualifying': 0, 'over_cap': 0, 'blocks_with_1_to_3_items': 0}
    listed = walk(topic)
    t['excluded'] = exclusions(topic, listed)
    for unit, page, label, body in listed:
        t['blocks_examined'] += 1
        lines = [x for x in candidates(body, topic) if x not in WORKED.get((page, label), [])]
        bare = [s for s in lines if BARE[topic].fullmatch(s)]
        if len(bare) < 4:
            t['blocks_with_1_to_3_items'] += bool(bare)
            continue
        t['qualifying'] += 1
        if taken >= CAP:
            t['over_cap'] += 1
            # Outside the rule: kept apart, never counted in the headline numbers.
            extra.append({'id': f'extra-{len(extra) + 1:02d}', 'topic': topic, 'page': page, 'block': label, 'lines': lines})
            continue
        taken += 1
        g, u = unit[1], unit[3]
        kind = page.split('_')[1]
        path = 'practice' if kind == 'practice' else f'lesson-{kind[1:]}/lesson'
        sid = f'{topic[:3]}-{taken:02d}'
        where = f'Grade {g} Unit {u}, ' + ('section practice' if kind == 'practice' else f'Lesson {kind[1:]}') + f', {label}'
        items.append({'id': sid, 'topic': topic, 'page': page, 'block': label, 'lines': lines})
        sources.append({'id': sid, 'topic': topic, 'source': 'Illustrative Mathematics IM K-5 Math (2021), Kendall Hunt',
                        'url': f'https://im.kendallhunt.com/k5/teachers/grade-{g}/unit-{u}/{path}.html',
                        'licence': 'CC BY 4.0', 'location': where, 'item_list': f'cache/items.json#{sid}', 'lines': len(lines)})

json.dump(items, open(os.path.join(HERE, 'cache/items.json'), 'w'), indent=1, ensure_ascii=False)
json.dump(extra, open(os.path.join(HERE, 'cache/beyond_cap.json'), 'w'), indent=1, ensure_ascii=False)
json.dump({'selection': tally, 'sets': sources}, open(os.path.join(HERE, 'sources.json'), 'w'), indent=1)
print(json.dumps(tally))
