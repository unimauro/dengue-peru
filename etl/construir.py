"""data/crudo/{nacional.json,historico.csv} → site/data/*.json. Valida sumas antes de publicar; si no cuadran, aborta."""
import csv, json, re, datetime as dt, statistics as st
from collections import defaultdict
from pathlib import Path
R = Path(__file__).resolve().parent.parent
C, S = R/"data"/"crudo", R/"site"/"data"
v = json.load(open(C/"nacional.json"))
T = lambda k: (lambda d: [dict(zip(d, t)) for t in zip(*d.values())])(v[k]["x"]["tag"]["attribs"]["data"])
limpio = lambda s: re.sub(r"[¹²³⁴]", "", s).strip()
num = lambda x: None if x is None else float(str(x).strip())
SE = int(re.search(r"SE (\d+)", v["ten-kpi01-title"] if isinstance(v["ten-kpi01-title"], str) else v["ten-kpi01-title"]["html"])[1])

def fin_se(anio, se):  # semana epidemiológica domingo–sábado
    e4 = dt.date(anio, 1, 4); dom = e4 - dt.timedelta(days=(e4.weekday()+1) % 7)
    return dom + dt.timedelta(days=7*se-1)

# --- histórico 2000-2025 por departamento/semana
hist = defaultdict(lambda: [0]*54); cache = C/"hist_depa.json"
if cache.exists(): hist.update({tuple(k.split("|")): x for k, x in json.load(open(cache)).items()})
else:
    for x in csv.DictReader(open(C/"historico.csv", encoding="latin-1")):
        hist[(x["departamento"].strip(), x["ano"])][int(x["semana"])] += 1
    json.dump({"|".join(k): x for k, x in hist.items()}, open(cache, "w"))
DEP = sorted({k[0] for k in hist})

# --- semanal nacional
ser = v["ten-fig02a-echart"]["x"]["opts"]["series"]
sem = defaultdict(dict)
for s in ser:
    for p in s["data"]: sem[p["value"][0]][s["name"].lower()] = int(float(p["value"][1] or 0))
semanal = [{"s": k, "conf": x.get("confirmado", 0), "prob": x.get("probable", 0)} for k, x in sorted(sem.items())]
ANIO = max(int(x["s"][:4]) for x in semanal)
anual = {x["tipo"]: x for x in T("ten-tbl04-tbl")}
tot = int(anual["Casos totales"][str(ANIO)])
assert sum(x["conf"]+x["prob"] for x in semanal if x["s"].startswith(str(ANIO))) == tot, "semanal != total"
t04 = T("ten-tbl04-tbl")

# --- departamentos
b, c, a = ({limpio(x["geo"]): x for x in T(k)} for k in ("ten-tbl06b-tbl", "ten-tbl06c-tbl", "ten-tbl06a-tbl"))
eess = T("ten-tbl08c-tbl"); seU = defaultdict(int)
for x in eess: seU[x["departamento"]] += x["total"]
deps = []
for d, x in b.items():
    w = [a[d][f"w_{i}"] for i in range(1, 7)]            # acumulado a la misma SE, 5 años previos + actual
    # canal endémico: casos por semana en la SE vigente y SE±1, 2015-2025 (por lugar de infección, CSV)
    ref = [hist.get((d, str(y)), [0]*54)[k] for y in range(2015, 2026) for k in (SE-1, SE, min(SE+1, 52))]
    q = st.quantiles(ref, n=4); p90 = st.quantiles(ref, n=10)[8]
    s = seU.get(d, 0); tasa_sem = s/x["pob"]*1e5
    # nivel = tasa notificada en la última semana y comparación con su propio historial
    sobre = s > max(q[2], 5)
    nivel = 0 if s == 0 else 1
    if sobre and tasa_sem >= 1: nivel = 2
    if s > max(p90, 10) and tasa_sem >= 5: nivel = 3
    if s > max(p90, 10) and tasa_sem >= 20: nivel = 4
    deps.append({"d": d, "casos": x["q_cne"], "pob": x["pob"], "tasa": x["q_cne_t"], "fall": x["fallecido"], "inv": x["investigacion"], "let": x["letalidad"],
                 "conf": c[d]["q_cne_CONFIRMADO"], "prob": c[d]["q_cne_PROBABLE"], "grave": c[d]["q_cne_DENGUE GRAVE"], "alarma": c[d]["q_cne_DENGUE CON SIGNOS DE ALARMA"],
                 "acum_misma_se": w, "se_ult": s, "tasa_se": round(tasa_sem, 2), "p25": q[0], "p50": q[1], "p75": q[2], "p90": p90, "nivel": nivel})
assert sum(x["casos"] for x in deps) == tot, "departamentos != total"

# --- distritos
def mapa(i): return {re.search(r"\((\d{6})\)", p["name"])[1]: p["value"] for p in v[f"ten-map07-echart0{i}"]["x"]["opts"]["series"][0]["data"]}
mc, mt, md = mapa(1), mapa(2), mapa(3)
geo = v["ten-map07-echart01"]["x"]["registerMap"][0]["geoJSON"]
prop = {f["properties"]["ubigeo"]: f["properties"] for f in geo["features"]}
fw = defaultdict(lambda: defaultdict(lambda: [0, 0])); nacw = defaultdict(lambda: [0, 0])
for x in T("ten-tbl08a-tbl"):
    if x["fallecido"] or x["investigacion"]:
        for t in (fw[x["ubigeo"]][x["semana"]], nacw[x["semana"]]): t[0] += x["fallecido"]; t[1] += x["investigacion"]
dist = [{"u": u, "n": prop[u]["distrito"], "p": prop[u]["provincia"], "d": prop[u]["departamento"], "c": int(num(mc[u]) or 0), "t": round(num(mt[u]) or 0, 1), "f": int(num(md[u]) or 0)} for u in prop if u in mc]
sd = sum(x["c"] for x in dist)
kb = sum(x["fall"] for x in deps), sum(x["inv"] for x in deps)
print("SE", SE, ANIO, "total", tot, "distritos", sd, "fall/inv", kb, "fallecidos distritos", sum(x["f"] for x in dist), "SE ult EESS", sum(seU.values()))
assert abs(sd-tot)/tot < .02, "distritos no cuadran"
# geometría liviana (2 decimales, 1 de cada k puntos)
def simp(r):
    o = []
    for x, y in r:
        q = [round(x, 2), round(y, 2)]
        if not o or q != o[-1]: o.append(q)
    return o
g = {}
for f in geo["features"]:
    G = f["geometry"]; P = G["coordinates"] if G["type"] == "MultiPolygon" else [G["coordinates"]]
    rs = [r for r in (simp(p[0]) for p in P) if len(r) >= 4]
    if not rs: rs = [[[round(x, 3), round(y, 3)] for x, y in max((p[0] for p in P), key=len)]]
    g[f["properties"]["ubigeo"]] = rs
S.mkdir(exist_ok=True)
w = lambda n, o: (S/n).write_text(json.dumps(o, ensure_ascii=False, separators=(",", ":")))
if not (S/"geo.json").exists(): w("geo.json", g)
edad = T("ten-tbl05b-tbl"); tipo = T("ten-tbl05a-tbl")
anuales = {str(y): sum(sum(hist.get((d, str(y)), [0])) for d in DEP) for y in range(2000, 2026)}
w("nacional.json", {"corte": {"anio": ANIO, "se": SE, "fin_se": fin_se(ANIO, SE).isoformat(), "leido": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes")},
  "total": tot, "fallecidos": kb[0], "en_investigacion": kb[1], "indicadores": t04, "semanal": semanal, "edad_sexo": edad, "tipo": tipo, "anual_historico": anuales,
  "fallecidos_semana": [{"se": s, "conf": x[0], "inv": x[1]} for s, x in sorted(nacw.items())],
  "nota_retraso": "Las últimas 2 a 4 semanas suben después por retraso de notificación: una caída ahí no es una mejora."})
w("departamentos.json", deps); w("distritos.json", dist)
w("historico_depa.json", {d: {y: hist[(d, y)][1:] for (dd, y) in sorted(hist) if dd == d and int(y) >= 2015} for d in DEP})
# bitácora de cortes (para el ritmo de crecimiento)
bp = S/"bitacora.json"; B = json.load(open(bp)) if bp.exists() else []
B = [x for x in B if (x["anio"], x["se"]) != (ANIO, SE)] + [{"anio": ANIO, "se": SE, "total": tot, "fall": kb[0], "inv": kb[1], "deps": {x["d"]: x["casos"] for x in deps}}]
w("bitacora.json", sorted(B, key=lambda x: (x["anio"], x["se"])))
