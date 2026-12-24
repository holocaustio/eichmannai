"""scanned materials from Poly Haven (all CC0): colour, relief and roughness at 2K, into tex/"""
import json, os, sys, urllib.request
OUT = sys.argv[1] if len(sys.argv) > 1 else 'tex'
NAMES = '''american_walnut_veneer sapele_veneer_02 oak_veneer_05 okoume_veneer caban linoleum_brown white_plaster_02 painted_brick leather_white hessian_380'''.split()
os.makedirs(OUT, exist_ok=True)
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'material-fetch'})).read()
for n in NAMES:
    files = json.loads(get(f'https://api.polyhaven.com/files/{n}'))
    for kind in ('Diffuse', 'nor_gl', 'Rough'):
        p = f'{OUT}/{n}_{kind}.jpg'
        if kind in files and not os.path.exists(p): open(p, 'wb').write(get(files[kind]['2k']['jpg']['url'])); print(p)
