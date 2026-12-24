"""Pack the V2 CAD meshes into public/models/v2/tracker.glb for the 3D explorer (src/data/parts3dV2.js).
Needs numpy. Run from the docs folder:  python tools/pack-v2-model.py ../hardware/v2/mechanical public/models/v2"""
import json, os, struct, sys
import numpy as np

SRC, OUT = sys.argv[1:3]
PREVIEW, BOARD = SRC + '/cad/preview/', SRC + '/cad/board/'
manifest = json.load(open(BOARD + 'manifest.json'))['parts']


def read_stl(path):
    data = open(path, 'rb').read()
    count = struct.unpack('<I', data[80:84])[0]
    tri = np.frombuffer(data, dtype=np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]), count=count, offset=84)
    return tri['v'].reshape(-1, 3).copy()


def case(*names): return [PREVIEW + n + '.stl' for n in names]


def board(which, *refs):
    """files of one circuit board, by part name (carrier_012_C2 -> C2)"""
    return [BOARD + q['file'] for q in manifest if q['name'].startswith(which) and q['name'].split('_', 2)[-1] in refs]


NODES = {
    'base': case('base'), 'lid': case('lid'), 'cradle': case('cradle'), 'latch': case('latch'), 'keeper': case('keeper'),
    'green': case('green', 'logo_bar'), 'art': case('art_white'),
    'pipePWR': case('pipe_PWR'), 'pipeLTE': case('pipe_LTE'), 'pipeGSM': case('pipe_GSM'),
    'usb': case('usb'), 'plug': case('plug'), 'smaGPS': case('sma_GPS'), 'smaLTE': case('sma_LTE'), 'gpsPlug': case('gps_plug'),
    'lidScrews': case(*[f'lid_screw_{i}' for i in range(1, 5)]), 'pcbScrews': case(*[f'pcb_screw_{i}' for i in range(1, 5)]),
    'latchScrews': case('latch_screw_1', 'latch_screw_2'), 'inserts': case(*[f'insert_{i}' for i in range(1, 5)]),
    'connectors': board('carrier', 'J1_plug', 'J3'), 'chips': board('carrier', 'Q1', 'D1'),
    'resistors': board('carrier', 'R1', 'R2', 'R3', 'R4'), 'caps': board('carrier', 'C3', 'C4', 'C5'), 'c2': board('carrier', 'C2'),
    'strip': board('ledstrip', 'BOARD'), 'leds': board('ledstrip', 'D1', 'D2', 'D3'),
}

blob, views, accessors, meshes, nodes = b'', [], [], [], []


def add_buffer(array, target):
    global blob
    raw = array.tobytes()
    views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(raw), target=target))
    blob += raw + b'\0' * (-len(raw) % 4)
    return len(views) - 1


for name, files in NODES.items():
    assert files, f'no mesh for {name}'
    verts, index = np.unique(np.round(np.concatenate([read_stl(f) for f in files]), 3), axis=0, return_inverse=True)
    index = index.reshape(-1, 3)
    a, b, c = index.T
    index = index[(a != b) & (b != c) & (a != c)].ravel()
    short = len(verts) < 65536
    accessors.append(dict(bufferView=add_buffer(verts.astype('<f4'), 34962), componentType=5126, count=len(verts), type='VEC3',
                          min=[float(x) for x in verts.min(0)], max=[float(x) for x in verts.max(0)]))
    accessors.append(dict(bufferView=add_buffer(index.astype('<u2' if short else '<u4'), 34963), componentType=5123 if short else 5125,
                          count=len(index), type='SCALAR'))
    meshes.append(dict(primitives=[dict(attributes=dict(POSITION=len(accessors) - 2), indices=len(accessors) - 1)]))
    nodes.append(dict(name=name, mesh=len(meshes) - 1))
    print(f'{name:12s} {len(files)} files  {len(index) // 3:6d} triangles')

doc = dict(asset=dict(version='2.0', generator='MindoGo V2, millimetres, case frame'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))],
           nodes=nodes, meshes=meshes, accessors=accessors, bufferViews=views, buffers=[dict(byteLength=len(blob))])
text = json.dumps(doc, separators=(',', ':')).encode()
text += b' ' * (-len(text) % 4)
with open(OUT + '/tracker.glb', 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(blob)))
    f.write(struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
print('tracker.glb', os.path.getsize(OUT + '/tracker.glb') // 1024, 'KB')
