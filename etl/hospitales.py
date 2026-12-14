"""Directorio de establecimientos con emergencia. Fuente: consulta pública RENIPRESS (SUSALUD).
Uso: python -I etl/hospitales.py CARPETA_TEMPORAL --bajar   |   python -I etl/hospitales.py CARPETA_TEMPORAL osm.geojson AAAA-MM-DD
--bajar: lista por categoría (solo ACTIVO) y lee la ficha pública de cada uno, a una cada 6 s (a 1/s el servidor
respondió 429). Se detiene ante cualquier rechazo (429, 403, captcha, o respuesta que no sea JSON) y no insiste. Reanudable. Nunca se guardan datos de directivos,
propietarios ni correos: solo los campos de CAMPOS."""
import http.cookiejar, json, re, sys, time, math, unicodedata, datetime, urllib.parse, urllib.request
from pathlib import Path
RAIZ = Path(__file__).resolve().parent.parent
B = "https://app20.susalud.gob.pe:8086/registro-renipress-webapp/"
CAT = {5: "I-4", 6: "II-1", 7: "II-2", 8: "II-E", 9: "III-1", 10: "III-2", 11: "III-E"}
CAMPOS = dict(nombre="ESTABLECIMIENTO_NOMBRE", institucion="ESTABLECIMIENTO_INSTITUCION", tipo="ESTABLECIMIENTO_TIPO",
              categoria="ADICIONAL_CATEGORIA", tel_emer="ESTABLECIMIENTO_TEL_EMER", tel="ESTABLECIMIENTO_TELEFONO",
              lat="ESTABLECIMIENTO_LATITUD", lon="ESTABLECIMIENTO_LONGITUD", hora="ADICIONAL_HORATENCION",
              condicion="SITUACION_CONDICION", estado="SITUACION_ESTADO", inoperativa="INOPERATIVA")


def bajar(tmp):
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    op.addheaders = [("User-Agent", "Mozilla/5.0 (directorio de emergencias, uso civico)")]
    def abrir(): op.open(B + "listadoEstablecimientosRegistrados.htm?action=mostrarBuscar", timeout=90).read(20_000_000)
    def post(ruta, datos):
        with op.open(B + ruta, urllib.parse.urlencode(datos).encode(), timeout=120) as r:
            t = r.read(20_000_000).decode("utf-8", "replace")
        return json.loads(t)
    abrir(); sal = tmp / "fichas.jsonl"; lista = tmp / "lista.json"
    if not lista.exists():
        todo = []
        for c, nom in CAT.items():
            q = {k: "0" for k in "cmb_departamento cmb_provincia cmb_distrito cmb_institucion cmb_tipo_establecimiento cmb_clasificacion cmb_unidadEjecutora cmb_servicio cmb_autoridadSanitaria cmb_red cmb_microRed cmb_clas cmb_colegio cmb_especialidad cmb_quintil cmb_telesalud siGeo".split()}
            q |= {"txt_filtrar": "", "cmb_estado": "1", "cmb_categoria": c, "ra_reg": "on"}
            ini = 0
            while True:
                d = post("listadoEstablecimientosRegistrados.htm?action=cargarEstablecimientos&" + urllib.parse.urlencode(q), {"draw": 1, "start": ini, "length": 50})
                todo += [{"cod": x["codigounico"], "cat": nom, "nombre": x["nombrerazonsocial"], "dep": x["departamento"], "prov": x["provincia"], "dist": x["distrito"], "ubigeo": x["ubigeo"], "dir": x["direccion"]} for x in d["data"]]
                ini += 50; time.sleep(1)
                if ini >= d["recordsTotal"]: break
        lista.write_text(json.dumps(todo, ensure_ascii=False))
    hechos = {json.loads(l)["cod"] for l in sal.open()} if sal.exists() else set()
    ORD = ["III-1", "III-2", "III-E", "II-2", "II-1", "I-4", "II-E"]; t0 = time.time()
    with sal.open("a") as f:
        for x in sorted(json.loads(lista.read_text()), key=lambda z: ORD.index(z["cat"])):
            if x["cod"] in hechos: continue
            if time.time() - t0 > 100: abrir(); t0 = time.time(); time.sleep(6)   # la página pública caduca a los ~2 min
            d = post("ipress.htm?action=cargarIpress", {"idipress": x["cod"]})
            if d.get("mensaje") != "ok": x["error"] = True
            else:
                d = d["datos"]; y = (d.get("p_crCURSOR_DATOS") or [{}])[0]
                x |= {k: y.get(v) for k, v in CAMPOS.items()}
                x["upss"] = sorted({(u.get("CO_CODUPSS") or "") + "|" + re.sub("<[^>]+>", "", u.get("NOMBRE") or "") for u in d.get("p_crCURSOR_UPSS") or [] if u.get("ESTADO") == "ACTIVO"})
                x["clas"] = [u.get("NOMBRE") for u in d.get("p_crCURSOR_GLASIFICACION") or []]
                x["susp"] = [re.sub("<[^>]+>", "", u.get("NOMBRE") or "") for u in d.get("p_crCURSOR_UPSS_SUSPENDIDO") or []]
            x["leido"] = datetime.date.today().isoformat()
            f.write(json.dumps(x, ensure_ascii=False) + "\n"); f.flush(); hechos.add(x["cod"]); time.sleep(6)



# ---------- construir ----------
norm = lambda s: re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFD", str(s or "").lower()).encode("ascii", "ignore").decode()).strip()
limpio = lambda s, n=140: re.sub(r"\s+", " ", re.sub(r"[<>`\x00-\x1f​-‏‪-‮]", " ", str(s or ""))).strip()[:n] or None
GEN = set("hospital hospitales de del la el los las y e en a san_ i ii iii iv 1 2 3 4 minsa essalud centro salud clinica establecimiento nacional sac s c srl eirl dr dra doctor c s cs cap policlinico".split())
ESPEC = re.compile(r"oftalm|ojos|vision|neopl|onco|cancer|mental|psiqui|rehabil|cardiovasc|incor|neurolog|legal|plastic|estetic|fertil|reprodu|dental|odonto|traumat|dermat|ortop|hemodial|dialisis|urolog|bariat|radio|cirujanos|larco herrera|\biro\b|geriatr|adicc|quirurgic")
PEDI, GEST = re.compile(r"pediatr|del nino|\bnino san borja"), re.compile(r"matern|maternidad")
# categoría III-E especializada pero de emergencia general
EMER = re.compile(r"hospital de emergencias(?! pediatr)")


def incluir(x):
    n = norm(x["nombre"])
    if n.startswith("hermilio") or ("hermilio valdizan" in n and x["dep"] == "LIMA"): return None
    if EMER.search(n): return ""
    if ESPEC.search(n): return None
    if PEDI.search(n): return "niños"
    if x["cat"] in ("II-E", "III-E"): return "gestantes y recién nacidos" if GEST.search(n) else None
    if x["cat"] != "I-4" and GEST.search(n): return "gestantes, recién nacidos y niños"
    return ""


def km(a, b, c, d):
    p, q = math.radians(c - a), math.radians(d - b)
    return 12742 * math.asin(math.sqrt(math.sin(p / 2) ** 2 + math.cos(math.radians(a)) * math.cos(math.radians(c)) * math.sin(q / 2) ** 2))


class Mapa:
    """Polígonos distritales de site/data/geo.json ([lon, lat], redondeados a ~1 km)."""
    def __init__(self):
        self.g = json.loads((RAIZ / "site/data/geo.json").read_text()); self.caja = {}
        for u, anillos in self.g.items():
            xs = [p[0] for a in anillos for p in a]; ys = [p[1] for a in anillos for p in a]; self.caja[u] = (min(xs), min(ys), max(xs), max(ys))
    def dentro(self, u, lat, lon):
        r = False
        for a in self.g[u]:
            for (x1, y1), (x2, y2) in zip(a, a[1:] + a[:1]):
                if (y1 > lat) != (y2 > lat) and lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1: r = not r
        return r
    def a_distrito(self, u, lat, lon):  # km al distrito (0 si está dentro)
        if u not in self.g: return 999
        if self.dentro(u, lat, lon): return 0
        return min(km(lat, lon, p[1], p[0]) for a in self.g[u] for p in a)
    def centro(self, u):  # centroide por área; si cae fuera, el vértice interior más cercano
        A = cx = cy = 0
        for a in self.g[u]:
            for (x1, y1), (x2, y2) in zip(a, a[1:] + a[:1]):
                k = x1 * y2 - x2 * y1; A += k; cx += (x1 + x2) * k; cy += (y1 + y2) * k
        if abs(A) < 1e-9: x1, y1, x2, y2 = self.caja[u]; c = ((y1 + y2) / 2, (x1 + x2) / 2)
        else: c = (cy / (3 * A), cx / (3 * A))
        if not self.dentro(u, *c): p = min((q for a in self.g[u] for q in a), key=lambda q: km(*c, q[1], q[0])); c = (p[1], p[0])
        r = math.sqrt(sum((x2 - x1) for x1, _, x2, _ in [self.caja[u]]) * 109 * (self.caja[u][3] - self.caja[u][1]) * 110 / math.pi)
        return round(c[0], 4), round(c[1], 4), round(r, 1)


def telefono(t):
    """Solo números peruanos completos y sin ambigüedad; si hay duda, None."""
    t = re.split(r"(?i)anex|/|;| - | int|,", str(t or ""))[0]; d = re.sub(r"\D", "", t)
    if d.startswith("51") and len(d) in (10, 11, 12): d = d[2:]
    d = d.lstrip("0")
    if len(d) == 9 and d[0] == "9": return "+51" + d
    if len(d) == 8 and (d[0] == "1" or d[:2] in {"41","42","43","44","51","52","53","54","56","61","62","63","64","65","66","67","72","73","74","76","82","83","84"}): return "+51" + d
    return None


def tokens(n): return {w for w in norm(re.sub(r"\(.*?\)", " ", str(n))).split() if w not in GEN and not re.fullmatch(r"i{1,3}v?\d?|\d", w)}
TIPO = lambda n: "c" if re.search(r"\bclinica\b", n) else "h" if re.search(r"\bhospital|\bhosp\b", n) else ""


def leer_osm(ruta):
    r = []
    for f in json.loads(Path(ruta).read_text())["features"]:
        p, g = f["properties"], f["geometry"]; n = norm(p.get("name"))
        if p.get("amenity") not in ("hospital", "clinic", "doctors") and p.get("healthcare") not in ("hospital", "clinic"): continue
        if not n or re.search(r"farmacia|botica|optica|laborator|dental|veterin|puesto|posta|\bi [123]\b", n): continue
        c = g["coordinates"]
        while isinstance(c[0], list) and isinstance(c[0][0], list): c = c[0]
        if isinstance(c[0], list): c = [sum(z[0] for z in c) / len(c), sum(z[1] for z in c) / len(c)]
        r.append({"id": p["id"], "n": n, "t": tokens(p["name"]), "lat": c[1], "lon": c[0], "h": p.get("amenity") == "hospital"})
    return r


def casar(x, osm, M):
    """Coordenada OSM solo con nombre inequívoco y dentro (o a ≤3 km) del distrito registrado."""
    a = tokens(x["nombre"]); lug = tokens(x["dist"]) | tokens(x["prov"]) | tokens(x["dep"])
    if not a: return None
    cand = []
    for o in osm:
        b = o["t"]
        if not b or not (a & b): continue
        q, z = TIPO(norm(x["nombre"])), TIPO(o["n"])
        if q and z and q != z: continue
        if x["cat"] == "I-4" and (z or (o["h"] and "centro" not in o["n"])) and not q: continue
        com = a & b; a2, b2 = (a - lug) or a, (b - lug) or b
        s = len(a2 & b2) / len(a2 | b2)
        if not (s >= 0.66 or (len(com) >= 2 and (com == a or com == b) and s >= 0.5)): continue
        if not any(len(w) > 3 for w in com): continue
        x1, y1, x2, y2 = M.caja.get(x["ubigeo"], (0, 0, 0, 0))
        if not (x1 - .05 < o["lon"] < x2 + .05 and y1 - .05 < o["lat"] < y2 + .05) or M.a_distrito(x["ubigeo"], o["lat"], o["lon"]) > 3: continue
        cand.append((s, o))
    if not cand: return None
    m = max(s for s, _ in cand); mej = [o for s, o in cand if s == m]
    if any(km(mej[0]["lat"], mej[0]["lon"], o["lat"], o["lon"]) > 0.6 for o in mej): return None   # varios lugares: con duda, ninguno
    return sorted(mej, key=lambda o: (not o["h"], o["id"]))[0]


def construir(tmp, ruta_osm, fecha_osm):
    M, osm = Mapa(), leer_osm(ruta_osm)
    D = {x["u"]: x for x in json.loads((RAIZ / "site/data/distritos.json").read_text())}
    fichas = {}
    if (tmp / "fichas.jsonl").exists():
        for l in (tmp / "fichas.jsonl").open(): z = json.loads(l); fichas[z["cod"]] = z
    est, usados, medidas, vistos = [], {}, [], set()
    for x in json.loads((tmp / "lista.json").read_text()):
        if not re.fullmatch(r"\d{8}", str(x["cod"])) or x["cod"] in vistos or x["cat"] not in CAT.values() or x["ubigeo"] not in D: continue
        vistos.add(x["cod"]); esp = incluir(x)
        if esp is None: continue
        f = fichas.get(x["cod"], {}); ok, lat, lon, org = 0, None, None, None
        if f.get("inoperativa") or f.get("condicion") not in (None, "ACTIVO"): continue
        o = casar(x, osm, M)
        try: la, lo = float(f.get("lat")), float(f.get("lon"))
        except (TypeError, ValueError): la = lo = None
        if la is not None:
            if not (-18.6 < la < 0.2 and -81.6 < lo < -68.4) and -18.6 < lo < 0.2 and -81.6 < la < -68.4: la, lo = lo, la   # invertidas
            if -18.6 < la < 0.2 and -81.6 < lo < -68.4 and M.a_distrito(x["ubigeo"], la, lo) <= 3:
                lat, lon, ok, org = la, lo, 1, "R"
                if o: medidas.append((round(km(la, lo, o["lat"], o["lon"]), 2), x["nombre"], o["n"]))
        if not ok and o: lat, lon, ok, org = o["lat"], o["lon"], 1, "O"; usados.setdefault(o["id"], []).append(x["cod"])
        inst = limpio(f.get("institucion"), 60) or ("ESSALUD" if re.search(r"essalud", norm(x["nombre"])) or (o and "essalud" in o["n"]) else None)
        inst = {"MINSA": "Minsa", "ESSALUD": "EsSalud", "GOBIERNO REGIONAL": "Gobierno regional", "PRIVADO": "Privado"}.get(inst, inst and inst.capitalize())
        n = re.sub(r'["“”]', "", limpio(x["nombre"], 110)); n = re.sub(r"\s*[-–]\s*$", "", n)
        if x["cat"] == "I-4" and not re.search(r"centro|cl[ií]nica|hospital|policl|c\.s|posta|materno|cap ", n, re.I): n = "CENTRO DE SALUD " + n
        d = limpio(x["dir"], 200) or ""
        cola = rf"\s*(DISTRITO .*|{re.escape(x['dist'])} {re.escape(x['prov'])} {re.escape(x['dep'])})\s*$"
        d = re.sub(cola, "", d, flags=re.I); d = re.sub(r"^(AVENIDA|JIR[ÓO]N|CALLE|OTROS|PLAZA|PASAJE|URBANIZACI[ÓO]N|CARRETERA|PROLONGACI[ÓO]N)\s+(?=(AVENIDA|AVDA|AV|JR|JIR|CALLE|CA|PLAZA|PSJE|PASAJE|URB|CARR|PROLONG)\b)", "", d, flags=re.I)
        d = re.sub(r"\b(N[UÚ]MERO|NUMERO) S/N", "S/N", d, flags=re.I); d = re.sub(r"^(.{6,}?)\s+(?:S/N )?\1$", r"\1", d)
        est.append([x["cod"], n, x["cat"], inst, x["ubigeo"], (d[:90].title() or None), telefono(f.get("tel_emer")) or telefono(f.get("tel")), lat and round(lat, 5), lon and round(lon, 5), ok, org, esp or None])
    # un mismo punto OSM para dos establecimientos: dudoso, se quita a ambos
    dup = {c for v in usados.values() if len(v) > 1 for c in v}; puntos = {}
    for e in est:
        if e[9]: puntos.setdefault((e[7], e[8]), []).append(e[0])
    dup |= {c for v in puntos.values() if len(v) > 1 for c in v}
    for e in est:
        if e[0] in dup: e[7:11] = [None, None, 0, None]
    distritos = {u: [x["n"], x["p"], x["d"], *M.centro(u)] for u, x in sorted(D.items()) if u in M.g}
    lista_f = datetime.date.fromtimestamp((tmp / "lista.json").stat().st_mtime).isoformat()
    J = {"fuente": "RENIPRESS-SUSALUD (consulta pública, establecimientos activos)", "fecha_lectura": lista_f, "coordenadas": f"O = © colaboradores de OpenStreetMap, ODbL, extracto del {fecha_osm}; R = ficha RENIPRESS", "licencia_coordenadas": "https://opendatacommons.org/licenses/odbl/1-0/",
         "nota": "Nombre, código, categoría y dirección: registro oficial. No se confirmó uno por uno si la emergencia está abierta.", "columnas": ["c", "n", "k", "i", "u", "dir", "te", "lat", "lon", "ok", "o", "esp"], "filas": est, "distritos": distritos}
    (RAIZ / "site/data/hospitales.json").write_text(json.dumps(J, ensure_ascii=False, separators=(",", ":")))
    return est, medidas


if __name__ == "__main__":
    tmp = Path(sys.argv[1]); tmp.mkdir(parents=True, exist_ok=True)
    if "--bajar" in sys.argv: bajar(tmp)
    else:
        e, m = construir(tmp, sys.argv[2], sys.argv[3])
        from collections import Counter
        print(len(e), "establecimientos;", Counter((x[2], x[9]) for x in e)); print("con teléfono", sum(1 for x in e if x[6]), "origen", Counter(x[10] for x in e))
        print("OSM frente a RENIPRESS (km):", sorted(m, reverse=True)[:12], len(m))
