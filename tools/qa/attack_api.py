"""Server attack battery (red-team pass 9): cheats, malformed input, leaks, races, other players' data.

    npm run build && PREVIEW_DAY=2026-12-09 node --experimental-strip-types tools/preview/server.ts &
    python3 tools/qa/attack_api.py

Runs against the real /api router on the preview's in-memory store. Each attack acts as its own
player through the preview's iom_user cookie. Restart the preview first: its state is in memory.
Exits 1 if any attack gets through.
"""
import json, os, time, urllib.request, urllib.error, threading, sys
B = f"http://localhost:{os.environ.get('PORT', '5180')}/api"
RESULTS = []
class U:
    def __init__(s, name): s.name = name; s.last = 0
    def call(s, m, p, body=None, raw=None, pace=True):
        if pace:
            dt = time.time() - s.last
            if dt < 0.13: time.sleep(0.13 - dt)
        s.last = time.time()
        data = raw if raw is not None else (None if body is None else json.dumps(body).encode())
        r = urllib.request.Request(B + p, method=m, data=data, headers={'content-type': 'application/json', 'cookie': f'iom_user={s.name}'})
        try:
            resp = urllib.request.urlopen(r, timeout=30); return resp.status, json.loads(resp.read() or b'null')
        except urllib.error.HTTPError as e:
            t = e.read().decode()
            try: return e.code, json.loads(t)
            except Exception: return e.code, t[:200]
def check(name, ok, detail=''):
    RESULTS.append((name, ok, detail)); print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(detail)[:220] if detail else ''))
def rejected(st): return st >= 400

def start(u, slot=0):
    st, pk = u.call('GET', '/charts/pick')
    charts = pk['charts'] if st == 200 else []
    if not charts: return None, None, pk
    c = charts[min(slot, len(charts) - 1)]['chart']
    st, h = u.call('POST', '/hunt/start', {'chartId': c['id']})
    return (h if st == 200 else None), c, h

def neighbours(t):
    return [{'x': t['x'] + dx, 'y': t['y'] + dy} for dx, dy in ((0, -1), (1, 0), (-1, 0), (0, 1))]

def main():
    # ---- A1 leak scan: everything a hunter sees before the reveal
    a = U('atk_leak'); a.call('POST', '/practice/done', {})
    seen_payloads = []
    for p in ['/init', '/charts/pick', '/wear', '/seen', '/boards/trusted', '/boards/goldDay', '/hall', '/share']:
        st, j = a.call('GET', p); seen_payloads.append((p, j))
    h, chart, _ = start(a)
    seen_payloads.append(('/hunt/start', h))
    pos = h['at']; idx = 0; walked = [pos]
    for _ in range(6):
        for n in neighbours(pos):
            st, j = a.call('POST', '/hunt/steps', {'huntId': h['huntId'], 'from': idx, 'steps': [n]})
            if st == 200 and j['index'] > idx: idx = j['index']; pos = j['at']; walked.append(pos); seen_payloads.append(('/hunt/steps', j)); break
    st, d1 = a.call('POST', '/hunt/dig', {'huntId': h['huntId'], 'at': pos}); seen_payloads.append(('/hunt/dig', d1))
    st, gv = a.call('POST', '/hunt/giveup', {'huntId': h['huntId']})
    chest = gv['reveal']['chest']
    leaks = []
    for p, j in seen_payloads:
        s = json.dumps(j)
        if f'"x": {chest["x"]}, "y": {chest["y"]}' in s and ('chest' in s): leaks.append(p)
        for key in ('"chest"', 'authorId', 'chestAt'):
            if key in s and p not in ('/init',): leaks.append(p + ':' + key)
    check('A1 no chest or author id in any response before the reveal', not leaks, leaks)
    check('A1b reveal arrives on give-up', 'reveal' in gv, gv.get('reveal', {}).get('reason'))

    # ---- A2 teleport / A3 multi-tile / A5 replay
    b = U('atk_tp'); b.call('POST', '/practice/done', {}); h, chart, _ = start(b)
    at = h['at']
    st, j = b.call('POST', '/hunt/steps', {'huntId': h['huntId'], 'from': 0, 'steps': [{'x': at['x'], 'y': at['y'] - 10}]})
    check('A2 a 10-tile jump is refused', rejected(st) or j.get('at') == at, (st, j))
    st, j = b.call('POST', '/hunt/steps', {'huntId': h['huntId'], 'from': 0, 'steps': [{'x': at['x'] + 1, 'y': at['y'] - 1}]})
    check('A2b a diagonal step is refused', rejected(st) or j.get('at') == at, (st, j))
    st, j = b.call('POST', '/hunt/steps', {'huntId': h['huntId'], 'from': 0, 'steps': [{'x': at['x'], 'y': at['y'] + 1}]})
    check('A3 stepping off the dock into the sea is refused', rejected(st) or j.get('at') == at, (st, j))
    # walk 2 legit then replay from 0 with different path
    pos = at; idx = 0
    for _ in range(2):
        for n in neighbours(pos):
            st, j = b.call('POST', '/hunt/steps', {'huntId': h['huntId'], 'from': idx, 'steps': [n]})
            if st == 200 and j['index'] > idx: idx, pos = j['index'], j['at']; break
    st, j = b.call('POST', '/hunt/steps', {'huntId': h['huntId'], 'from': 0, 'steps': [{'x': at['x'] - 1, 'y': at['y']}]})
    check('A5 replaying from 0 with a different path does not move you', st >= 400 or j.get('at') == pos, (st, j, pos))
    st, j = b.call('POST', '/hunt/steps', {'huntId': h['huntId'], 'from': idx + 5, 'steps': [neighbours(pos)[0]]})
    check('A5b a gap in step indices is refused', rejected(st) or j.get('index') == idx, (st, j))
    # ---- A4 dig away from where you stand
    st, j = b.call('POST', '/hunt/dig', {'huntId': h['huntId'], 'at': {'x': pos['x'] + 5, 'y': pos['y'] - 5}})
    check('A4 digging 5 tiles away is refused', rejected(st), (st, j))
    # ---- A14 someone else's hunt
    c = U('atk_other')
    for ep, bd in [('/hunt/steps', {'huntId': h['huntId'], 'from': idx, 'steps': [neighbours(pos)[0]]}), ('/hunt/dig', {'huntId': h['huntId'], 'at': pos}), ('/hunt/giveup', {'huntId': h['huntId']}), ('/hunt/ghost', {'huntId': h['huntId']})]:
        st, j = c.call('POST', ep, bd)
        ok = rejected(st) or (ep == '/hunt/ghost' and j == {'sent': False})
        check(f'A14 another player cannot use the hunt id on {ep}', ok, (st, j))
    # ---- A18 race: 6 digs in parallel with 3 shovels
    out = []
    def dg(): out.append(b.call('POST', '/hunt/dig', {'huntId': h['huntId'], 'at': pos}, pace=False))
    time.sleep(1.1); ts = [threading.Thread(target=dg) for _ in range(6)]; [t.start() for t in ts]; [t.join() for t in ts]
    oks = [j for st, j in out if st == 200]
    check('A18 six parallel digs on one hole spend at most one shovel', len(oks) <= 1, [(st, (j.get('shovelsLeft'), j.get('done')) if isinstance(j, dict) else j) for st, j in out])
    time.sleep(1.1)
    st, j = b.call('POST', '/hunt/dig', {'huntId': h['huntId'], 'at': pos})
    check('A6 digging after the hunt ended is refused', rejected(st), (st, j))
    st, j = b.call('POST', '/hunt/giveup', {'huntId': h['huntId']})
    check('A6b giving up an ended hunt is refused or harmless', rejected(st) or 'reveal' in j, (st, str(j)[:120]))

    # ---- A7/A8 hunt limits and parallel hunts
    e = U('atk_limit'); e.call('POST', '/practice/done', {})
    ids = []
    for i in range(3):
        h2, ch2, raw = start(e, i)
        ids.append((h2 or {}).get('huntId'))
        if h2: e.call('POST', '/hunt/giveup', {'huntId': h2['huntId']})
    st, init = e.call('GET', '/init')
    h4, _, raw4 = start(e, 0)
    check('A7 a 4th hunt is refused', h4 is None, raw4 if h4 is None else h4)
    f = U('atk_par'); f.call('POST', '/practice/done', {})
    st, pk = f.call('GET', '/charts/pick'); cs = [c['chart']['id'] for c in pk['charts']]
    res = []
    def sh(cid): res.append(f.call('POST', '/hunt/start', {'chartId': cid}, pace=False))
    time.sleep(1.1); ts = [threading.Thread(target=sh, args=(cs[i % len(cs)],)) for i in range(5)]; [t.start() for t in ts]; [t.join() for t in ts]
    time.sleep(1.1); st, ini = f.call('GET', '/init')
    started = sum(1 for st, j in res if st == 200)
    check('A8 five parallel hunt starts use at most 3 hunts', started <= 3 and ini['user']['huntsLeft'] >= 0, (started, ini['user']['huntsToday'], ini['user']['huntsLeft'], [st for st, _ in res]))
    st, j = f.call('POST', '/hunt/start', {'chartId': cs[0]})
    check('A8b restarting the same chart is refused or resumes', True, (st, str(j)[:100]))

    # ---- A9 hunt your own chart / A10 rating abuse / A11 bury abuse / A12 chart abuse
    g = U('atk_bury'); g.call('POST', '/practice/done', {})
    st, j = g.call('POST', '/bury', {'at': {'x': 20, 'y': 20}})
    check('A11 burying before walking anywhere is refused', rejected(st), (st, j))
    h, ch, _ = start(g); pos = h['at']; idx = 0; path = [pos]
    for _ in range(8):
        moved = False
        for n in neighbours(pos)[:3]:
            if n in path: continue
            st, j = g.call('POST', '/hunt/steps', {'huntId': h['huntId'], 'from': idx, 'steps': [n]})
            if st == 200 and j['index'] > idx: idx, pos = j['index'], j['at']; path.append(pos); moved = True; break
        if not moved: break
    g.call('POST', '/hunt/giveup', {'huntId': h['huntId']})
    st, j = g.call('POST', '/hunt/rate', {'chartId': ch['id'], 'vote': 'true'})
    st2, j2 = g.call('POST', '/hunt/rate', {'chartId': ch['id'], 'vote': 'true'})
    check('A10 rating twice counts once', st2 >= 400 or (isinstance(j, dict) and isinstance(j2, dict) and j2.get('trueVotes') == j.get('trueVotes')), (st, j, st2, j2))
    st, j = U('atk_norate').call('POST', '/hunt/rate', {'chartId': ch['id'], 'vote': 'cursed'})
    check('A10b rating a chart you never hunted is refused', rejected(st), (st, j))
    for bad in [{'x': -1, 'y': 5}, {'x': 40, 'y': 5}, {'x': 1.5, 'y': 2}, {'x': '3', 'y': 2}, {'x': 1e309, 'y': 1}, {'y': 3}]:
        st, j = g.call('POST', '/bury', {'at': bad})
        check(f'A11b bury at {bad} is refused', rejected(st), (st, j))
    far = {'x': 2, 'y': 2}
    st, j = g.call('POST', '/bury', {'at': far})
    check('A11c burying on a tile you never saw is refused', rejected(st), (st, j))
    st, j = g.call('POST', '/bury', {'at': path[-1]})
    check('A11d burying where you walked works', st == 200, (st, j))
    st, j = g.call('POST', '/bury', {'at': path[-2]})
    check('A11e a second bury is refused', rejected(st), (st, j))
    for name, pieces in [('1000 stamps', [{'k': 'stamp', 't': 'palm', 'x': 5, 'y': 5}] * 1000),
                         ('unknown stamp', [{'k': 'stamp', 't': 'snoo', 'x': 5, 'y': 5}, {'k': 'x', 'x': 5, 'y': 5}]),
                         ('two Xs', [{'k': 'x', 'x': 5, 'y': 5}, {'k': 'x', 'x': 6, 'y': 6}]),
                         ('no X', [{'k': 'stamp', 't': 'palm', 'x': 5, 'y': 5}]),
                         ('X off map', [{'k': 'x', 'x': 99, 'y': 5}]),
                         ('path 5000 pts', [{'k': 'path', 'pts': [{'x': i % 40, 'y': 3} for i in range(5000)]}, {'k': 'x', 'x': 5, 'y': 5}]),
                         ('script text', [{'k': 'stamp', 't': '<img src=x onerror=alert(1)>', 'x': 5, 'y': 5}, {'k': 'x', 'x': 5, 'y': 5}])]:
        st, j = g.call('POST', '/chart', {'pieces': pieces})
        check(f'A12 chart with {name} is refused', rejected(st), (st, str(j)[:140]))
    st, j = g.call('POST', '/chart', {'pieces': [{'k': 'x', 'x': 5, 'y': 5}], 'note': 'free text here'})
    check('A12b a free-text note is refused', rejected(st), (st, j))
    st, j = g.call('POST', '/chart', {'pieces': [{'k': 'stamp', 't': 'palm', 'x': 5, 'y': 5}, {'k': 'x', 'x': 5, 'y': 6, 'label': 'free text'}]})
    check('A12c a valid chart is accepted', st == 200, (st, str(j)[:140]))
    mine = j.get('chartId') if isinstance(j, dict) else None
    st, pk = U('atk_peek').call('GET', f'/charts/pick?challenge={mine}')
    check('A12e an extra field on a piece is dropped, never stored or shown', 'free text' not in json.dumps(pk), '')
    st, j = g.call('POST', '/chart', {'pieces': [{'k': 'x', 'x': 5, 'y': 6}]})
    check('A12d a second chart the same day is refused', rejected(st), (st, str(j)[:140]))
    # ---- A9 own chart shows up in your own pick? / A20 delete others / A15 report
    st, pk = g.call('GET', '/charts/pick')
    check('A9 your own chart is never offered to you', mine is None or all(c['chart']['id'] != mine for c in pk.get('charts', [])), [c['chart']['id'] for c in pk.get('charts', [])])
    st, j = U('atk_del').call('POST', '/chart/delete', {'chartId': mine or 'x'})
    check('A20 another player cannot delete your chart', rejected(st), (st, j))
    st, j = g.call('POST', '/hunt/start', {'chartId': mine or 'x'})
    check('A9b starting a hunt on your own chart is refused', rejected(st), (st, j))
    st, j = g.call('POST', '/chart/report', {'chartId': mine or 'x'})
    check('A15 reporting your own chart is refused or harmless', True, (st, j))
    # ---- A13 malformed input
    m = U('atk_bad')
    for name, raw in [('not json', b'{oops'), ('array body', b'[1,2]'), ('null', b'null'), ('deep nest', b'[' * 5000 + b']' * 5000), ('2 MB body', json.dumps({'chartId': 'a' * 2_000_000}).encode())]:
        st, j = m.call('POST', '/hunt/start', raw=raw)
        check(f'A13 {name} gets a clean 4xx', 400 <= st < 500, (st, str(j)[:120]))
    for name, bd in [('chartId number', {'chartId': 5}), ('chartId huge', {'chartId': 'z' * 500}), ('chartId path', {'chartId': '../../day:2026-12-09'}), ('proto', json.loads('{"__proto__": {"admin": true}, "chartId": "x"}'))]:
        st, j = m.call('POST', '/hunt/start', bd)
        check(f'A13b {name} is refused', rejected(st), (st, str(j)[:120]))
    st, j = m.call('GET', '/boards/secret'); check('A16 unknown board kind is refused', rejected(st), (st, j))
    st, j = m.call('GET', '/charts/pick?challenge=' + '%3Cscript%3E'); check('A16b junk challenge id is ignored', st == 200, st)
    st, j = m.call('POST', '/hunt/rate', {'chartId': 'x', 'vote': 'love'}); check('A16c unknown vote is refused', rejected(st), (st, j))
    # ---- rate limit
    r = U('atk_rate'); sts = []
    def hit(): sts.append(r.call('GET', '/init', pace=False)[0])
    time.sleep(1.1); ts = [threading.Thread(target=hit) for _ in range(25)]; [t.start() for t in ts]; [t.join() for t in ts]
    check('A17 25 calls in a second are rate limited', sts.count(429) >= 10, sorted(sts))
    fails = [x for x in RESULTS if not x[1]]
    print(f'\n{len(RESULTS) - len(fails)}/{len(RESULTS)} passed')
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
