"""Builds model/body.bin + body.json from the MakeHuman CC0 assets.
Usage: python3 -I tools/build_body.py <makehuman checkout>/makehuman/data model
"""
import json, os, sys
import numpy as np
src, out = sys.argv[1], sys.argv[2]
V, faces, cur = [], [], None
for l in open(f'{src}/3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'g': cur = p[1]
    elif p[0] == 'f' and cur in ('body', 'helper-l-eye', 'helper-r-eye'):
        q = [int(a.split('/')[0]) - 1 for a in p[1:]]
        faces += [[q[0], q[1], q[2]]] + ([[q[0], q[2], q[3]]] if len(q) == 4 and q[3] != q[0] else [])
V = np.array(V)
def morph(name, w):
    for l in open(f'{src}/targets/macrodetails/{name}.target'):
        p = l.split()
        if len(p) == 4 and p[0][0] != '#': V[int(p[0])] += w * np.array([float(x) for x in p[1:]])
for age, wa in (('young', .7), ('old', .3)):
    for race, wr in (('asian', .5), ('african', .15), ('caucasian', .35)): morph(f'{race}-male-{age}', wa * wr)
    morph(f'universal-male-{age}-averagemuscle-averageweight', wa)
rig = json.load(open(f'{src}/rigs/default.mhskel')); W = json.load(open(f'{src}/rigs/default_weights.mhw'))['weights']
J = {k: V[v].mean(0) for k, v in rig['joints'].items()}
head = lambda b: J[rig['bones'][b]['head']]; tail = lambda b: J[rig['bones'][b]['tail']]
# Compact skeleton: name -> (parent, joint position)
B = {'root': (None, head('root'))}
prev = 'root'
for b in ('spine05', 'spine04', 'spine03', 'spine02', 'spine01'): B[b] = (prev, head(b)); prev = b
B['neck'] = ('spine01', head('neck01')); B['head'] = ('neck', head('head'))
for s in 'LR':
    B[f'clav{s}'] = ('spine01', head(f'clavicle.{s}')); B[f'arm{s}'] = (f'clav{s}', head(f'upperarm01.{s}'))
    B[f'fore{s}'] = (f'arm{s}', head(f'lowerarm01.{s}')); B[f'hand{s}'] = (f'fore{s}', head(f'wrist.{s}'))
    B[f'fing{s}'] = (f'hand{s}', head(f'finger3-1.{s}')); B[f'tips{s}'] = (f'fing{s}', head(f'finger3-2.{s}'))
    B[f'thigh{s}'] = ('root', head(f'upperleg01.{s}')); B[f'shin{s}'] = (f'thigh{s}', head(f'lowerleg01.{s}'))
    B[f'foot{s}'] = (f'shin{s}', head(f'foot.{s}')); B[f'toes{s}'] = (f'foot{s}', head(f'toe2-1.{s}'))
names = list(B)
def target(b):
    s = b[-1]
    if b in B: return b
    if b.startswith('finger1'): return f'hand{s}'
    if b.startswith('finger'): return f'fing{s}' if '-1' in b else f'tips{s}'
    for k, v in (('metacarpal', 'hand'), ('wrist', 'hand'), ('lowerarm', 'fore'), ('upperarm', 'arm'), ('shoulder', 'clav'), ('clavicle', 'clav'), ('upperleg', 'thigh'), ('lowerleg', 'shin'), ('foot', 'foot'), ('toe', 'toes')):
        if b.startswith(k): return v + s
    if b.startswith('pelvis'): return 'root'
    if b.startswith('breast'): return 'spine02'
    if b.startswith('neck'): return 'neck'
    return 'head'
S = np.zeros((len(V), len(names)))
for b, ws in W.items():
    c = names.index(target(b))
    for i, w in ws: S[i, c] += w
used = np.unique(np.array(faces)); remap = -np.ones(len(V), int); remap[used] = np.arange(len(used))
F = remap[np.array(faces)]; P = V[used]; S = S[used]
eye = (used >= 14598).astype(np.uint8); S[eye == 1] = 0; S[eye == 1, names.index('head')] = 1
top = np.argsort(-S, 1)[:, :4]; w = np.take_along_axis(S, top, 1); w /= w.sum(1, keepdims=True)
floor = P[:, 1].min(); k = 1.68 / np.ptp(P[:, 1]); org = np.array([0, floor, 0])
P = (P - org) * k
wq = np.round(w * 255).astype(int); wq[:, 0] += 255 - wq.sum(1)
lo, hi = P.min(0), P.max(0); pq = np.round((P - lo) / (hi - lo) * 65535).astype('<u2')
with open(f'{out}/body.bin', 'wb') as f:
    f.write(pq.tobytes()); f.write(F.astype('<u2').tobytes()); f.write(top.astype(np.uint8).tobytes()); f.write(wq.astype(np.uint8).tobytes()); f.write(eye.tobytes())
json.dump({'license': 'CC0, from MakeHuman (makehumancommunity.org)', 'verts': len(P), 'tris': len(F), 'min': lo.round(5).tolist(), 'max': hi.round(5).tolist(),
  'palm': [((head(f'finger{i}-1.L') - org) * k).round(5).tolist() for i in (2, 5)],
  'bones': [[n, names.index(B[n][0]) if B[n][0] else -1, ((B[n][1] - org) * k).round(5).tolist()] for n in names]}, open(f'{out}/body.json', 'w'))
print(len(P), len(F), len(names), os.path.getsize(f'{out}/body.bin')); print({n: ((B[n][1] - org) * k).round(3).tolist() for n in names if n[-1] != 'R'})
