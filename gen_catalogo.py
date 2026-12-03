"""Genera catalogo-tienda.js a partir de la lista de precios embebida en index.html.
Uso: python3 -I gen_catalogo.py <ruta index.html> <salida.js>
Solo publica el precio de contado. Los costos y las otras columnas no salen."""
import json, re, sys, hashlib

src, out = sys.argv[1], sys.argv[2]
html = open(src, encoding='utf-8').read()
m = re.search(r'^var PRECIOS_CAT=(\[.*?\]);\s*$', html, re.M)
data = json.loads(m.group(1))

# Título interno de la lista -> categoría que ve el cliente
CAT = {
    'Piramide': 'piramides', 'Rack': 'piramides', 'Estante': 'estantes',
    'Carros Y Cestas': 'carros', 'Balanza': 'balanzas',
    'Inducol': 'frio', 'Farco': 'frio', 'Grupo Wonder': 'frio', 'Invitrel': 'frio', 'Leon': 'frio',
    'Boia': 'maquinas', 'Hornos y Maquinas': 'maquinas',
    'Imegu (Cha,Car,Pan)': 'charcuteria',
    'Imegu (Pasillos)': 'checkout', 'Orion (Pasillos)': 'checkout',
    'Imegu (Vitrinas)': 'vitrinas',
    'Imegu (Mostradores)': 'mostradores', 'MOST. PERS.': 'mostradores',
    'Orion (Lockers)': 'lockers', 'Gavetero Bogota': 'farmacia',
    'Orion (Ganchos)': 'ganchos',
    'SOL (PSICOTROPICOS P/FARMACIAS)': 'farmacia', 'ORION (PSICOTROPICOS P/FARMACIAS)': 'farmacia',
}
# Categorías de compra directa (precio fijo + carrito). Todo lo demás va por cotización.
DIRECTA = {'carros', 'balanzas', 'estantes'}

FIX = [('pa#os', 'paños'), ('PA#OS', 'PAÑOS'), ('peque#a', 'pequeña'), ('peque#o', 'pequeño'),
       ('CONGE;ADPR', 'CONGELADOR'), ('Sobadroa', 'Sobadora'), ('Automatca', 'Automática'),
       ('matenimiento', 'mantenimiento'), ('bateinte', 'batiente'), ('rudas', 'ruedas'), ('duta', 'dura')]

def limpia(s):
    s = s.replace('\n', ' ')
    for a, b in FIX:
        s = s.replace(a, b)
    return re.sub(r'\s+', ' ', s).strip()

prods, vistos = [], set()
for t, d, contado, *_ in data:
    cat = CAT.get(t)
    if not cat or not contado:
        continue
    nom = limpia(d)
    clave = (cat, nom.upper())
    if clave in vistos:          # descripciones repetidas: se queda la primera
        continue
    vistos.add(clave)
    pid = hashlib.md5(f'{t}|{d}'.encode()).hexdigest()[:8]
    prods.append({'id': pid, 'c': cat, 'n': nom, 'p': round(contado, 2), 'k': d})

js = ('/* Catálogo público de VEOYOCA (precio de contado en USD). Generado por gen_catalogo.py\n'
      '   desde la lista de precios de la app. Para actualizarlo, vuelve a correr el generador.\n'
      '   k = descripción original de la lista (la usa arma.html para buscar precios). */\n'
      'window.VEO_DIRECTA=' + json.dumps(sorted(DIRECTA)) + ';\n'
      'window.VEO_CATALOGO=' + json.dumps(prods, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(out, 'w', encoding='utf-8').write(js)
print(len(prods), 'productos ->', out)
