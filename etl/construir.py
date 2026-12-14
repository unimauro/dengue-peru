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

# ================= SALA DIARIA: fuente principal de 2026 =================
import html as _h, unicodedata
SH = C/"shiny"
if SH.exists() and (not (C/"diaria.html").exists() or SH.stat().st_mtime > (C/"diaria.html").stat().st_mtime):
    # --- desde 13-dic-2026: app Shiny; archivos de sus botones de descarga (etl/sala_shiny.py)
    import openpyxl
    def X_(n):
        R = list(openpyxl.load_workbook(SH/f"{n}.xlsx", read_only=True).active.iter_rows(values_only=True))
        return [dict(zip([str(c).strip() for c in R[0]], r)) for r in R[1:] if any(c is not None for c in r)]
    TX = json.load(open(SH/"__textos.json")); GR = json.load(open(SH/"__graficos.json"))
    lp = lambda x: re.sub(r"\*+", "", str(x)).strip()
    m = re.search(r"Hasta el (\d+) de (\w+) del (\d{4})\s+Hora de corte: (\d\d:\d\d)", TX["tab-foot_tbl_dep"])
    MES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
    CORTE = dt.date(int(m[3]), MES.index(m[2].lower())+1, int(m[1])); HORA = m[4]
    KL = [l.strip() for l in TX["tab-kpi_row"].split("\n") if l.strip()]
    sig = lambda et, d=1: int(KL[KL.index(et)+d].replace(" ", "")); ant = lambda et: int(KL[KL.index(et)-1].replace(" ", ""))
    tot, TC, TP, FA, IN = ant("CASOS TOTALES"), sig("Confirmados"), sig("Probables"), sig("Fallecido por dengue"), sig("En investigación")
    ent = lambda x: int(x or 0)
    CW = [{**{str(k): ent(v) for k, v in r.items() if str(k).isdigit()}, "Departamento": r["Departamento"], "Total": ent(r["Total"])} for r in X_("dl_casos_sem")]
    SEd = max(int(k) for k in CW[0] if k.isdigit())
    FW = [{**{str(k): 0 for k in range(1, SEd+1)}, **{str(k): ent(v) for k, v in r.items() if str(k).isdigit()}, "Departamento": r["Departamento"]} for r in X_("dl_def_sem")]
    DW = {lp(r["Departamento"]): r for r in CW}
    DIS = X_("dl_tbl_dis"); DEP_ = X_("dl_tbl_dep"); ED = X_("dl_tbl_edad_sexo"); EF = X_("dl_tbl_edad_def")
    tabs = {"dep": [{"Departamento": r["DIRIS/GERESA/DIRESA"], "Confirmados": ent(r["Confirmados"]), "Probables": ent(r["Probables"]), "Total de casos": ent(r["Total de casos"]), "Relacionados a dengue": ent(r["Relacionados a dengue"]), "En investigación": ent(r["En investigación"])} for r in DEP_],
            "fc": [{"Departamento": r["Departamento"], "Grave": ent(r["Grave"]), "Con signos de alarma": ent(r["Con signos de alarma"])} for r in DIS],
            "dis": [{"Departamento": r["Departamento"], "Provincia": r["Provincia"], "Distrito": r["Distrito"], "Casos*": ent(r["Casos**"]), "Incidencia* x100mil": float(r["Incidencia** x100mil"] or 0), "Fallecidos*": ent(r["Fallecidos***"])} for r in DIS]}
    fe = {r["Categoría"]: ent(r["Total"]) for r in EF}
    tabs["et"] = [{"Casos total": ent(r["Total"]), "Fallecidos total": fe[r["Categoría"]]} for r in ED if r["Dimensión"] == "Curso de vida"]
    tabs["sx"] = [{"Sexo": r["Categoría"], "Casos total": ent(r["Total"]), "Fallecidos total": fe[r["Categoría"]]} for r in ED if r["Dimensión"] == "Sexo"]
    assert len(tabs["et"]) == 5 and sum(x["Fallecidos total"] for x in tabs["et"]) == FA+IN, "edad: fallecidos no cuadran"
    def con(*cols):
        c = set(cols)
        if "Relacionados a dengue" in c: return tabs["dep"]
        if "Con signos de alarma" in c: return tabs["fc"]
        if "Casos*" in c: return tabs["dis"]
        if "Etapa de vida" in c: return tabs["et"]
        if "Sexo" in c: return tabs["sx"]
        raise KeyError(cols)
    ANIO = CORTE.year
    gt = next(g for g in GR if "Número de casos de dengue" in g["titulo"])
    d26 = {q["name"]: {int(a): int(float(str(b).strip())) if b is not None and str(b).strip() not in ("", "None", "-") else 0 for a, b in q["data"]} for q in gt["series"] if q["name"].startswith(f"{ANIO} ")}
    assert sum(d26[f"{ANIO} Conf."].values()) == TC and sum(d26[f"{ANIO} Prob."].values()) == TP, "gráfico conf/prob no cuadra"
    assert fin_se(ANIO, SEd) >= CORTE > fin_se(ANIO, SEd-2), "semana y fecha no cuadran"
    NIVSE = SEd-2
    FUENTE_DIARIA = "app Shiny (descargas oficiales)"
else:
    H = (C/"diaria.html").read_text(encoding="utf8"); txt = re.sub(r"\s+", " ", _h.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"<(script|style).*?</\1>", " ", H, flags=re.S))))
    m = re.search(r"(\d\d)-(\d\d)-(\d{4}) Fecha de corte (\d\d:\d\d) .*?([\d ]+) Casos totales ([\d ]+) Casos confirmados ([\d ]+) Casos probables ([\d ]+) Fallecidos por dengue ([\d ]+) Fallecidos en inv", txt)
    CORTE = dt.date(int(m[3]), int(m[2]), int(m[1])); HORA = m[4]; n_ = lambda x: int(x.replace(" ", "")[-7:])
    tot, TC, TP, FA, IN = int(re.sub(r"\D", "", m[5].split("(Perú)")[-1])), *(n_(m[k]) for k in (6, 7, 8, 9))
    W = [json.loads(x)["x"] for x in re.findall(r'<script type="application/json"[^>]*data-for="[^"]+"[^>]*>(.*?)</script>', H, re.S)]
    tab = [x["tag"]["attribs"]["data"] for x in W if "tag" in x]
    def con(*cols): return next([dict(zip(d, t)) for t in zip(*d.values())] for d in tab if all(c in d for c in cols))
    semT = [[dict(zip(d, t)) for t in zip(*d.values())] for d in tab if "Departamento" in d and "1" in d and "Total" in d]
    CW, FW = semT[0], semT[1]; lp = lambda x: re.sub(r"\*+", "", str(x)).strip()
    DW = {lp(r["Departamento"]): r for r in CW}; SEd = max(int(k) for k in CW[0] if k.isdigit())
    ANIO = CORTE.year; assert fin_se(ANIO, SEd) >= CORTE > fin_se(ANIO, SEd-2), "semana y fecha no cuadran"
    NIVSE = SEd-2                                            # última semana razonablemente notificada
    ser = [x["opts"]["series"] for x in W if "opts" in x and "Número de casos de dengue, Perú" in str(x["opts"].get("title"))][0]
    d26 = {q["name"]: {int(a["value"][0]): int(float(a["value"][1] or 0)) for a in q["data"]} for q in ser if q["name"].startswith(f"{ANIO} ")}
    FUENTE_DIARIA = "página estática"
semanal = [x for x in semanal if not x["s"].startswith(str(ANIO))] + [{"s": f"{ANIO}-{k:02d}", "conf": d26[f"{ANIO} Conf."][k], "prob": d26[f"{ANIO} Prob."][k]} for k in range(1, SEd+1)]
assert TC+TP == tot == DW["Total"]["Total"] == sum(x["conf"]+x["prob"] for x in semanal if x["s"].startswith(str(ANIO))), "diaria: totales no cuadran"
assert tot >= sum(x["casos"] for x in deps)*.97, "el total diario cayó demasiado"
dd = defaultdict(lambda: [0]*5)
for r in con("Confirmados", "Relacionados a dengue"):
    k = lp(r["Departamento"])
    if k == "TOTAL": continue
    k = "LIMA" if "LIMA" in k else k
    for i, c_ in enumerate(("Confirmados", "Probables", "Total de casos", "Relacionados a dengue", "En investigación")): dd[k][i] += r[c_] or 0
assert sum(x[2] for x in dd.values()) == tot and sum(x[3] for x in dd.values()) == FA, "departamentos diaria"
fc = con("Con signos de alarma", "Grave"); ga = defaultdict(lambda: [0, 0])
for r in fc: ga[lp(r["Departamento"])][0] += r["Grave"]; ga[lp(r["Departamento"])][1] += r["Con signos de alarma"]
for x in deps:
    d = x["d"]; c_ = dd.get(d, [0]*5); sw = [DW.get(d, {}).get(str(k), 0) for k in range(1, SEd+1)]
    assert sum(sw) == c_[2], d
    ref = [hist.get((d, str(y)), [0]*54)[k] for y in range(2015, 2026) for k in (NIVSE-1, NIVSE, NIVSE+1)]
    q = st.quantiles(ref, n=4); p90 = st.quantiles(ref, n=10)[8]; a_ = sw[NIVSE-1]; t_ = a_/x["pob"]*1e5
    niv = 0 if a_ == 0 else 1
    if a_ > max(q[2], 5) and t_ >= 1: niv = 2
    if a_ > max(p90, 10) and t_ >= 5: niv = 3
    if a_ > max(p90, 10) and t_ >= 20: niv = 4
    x.update(casos=c_[2], conf=c_[0], prob=c_[1], fall=c_[3], inv=c_[4], tasa=round(c_[2]/x["pob"]*1e5, 2), let=round((c_[3]+c_[4])/c_[2]*100, 2) if c_[2] else 0, grave=ga[d][0], alarma=ga[d][1],
             sem=sw, se_ult=a_, tasa_se=round(t_, 2), p25=q[0], p50=q[1], p75=q[2], p90=p90, nivel=niv,
             acum_misma_se=[sum(hist.get((d, str(y)), [0]*54)[1:SEd]) for y in range(2021, 2026)]+[c_[2]])
sinT = lambda t: unicodedata.normalize("NFD", lp(t)).encode("ascii", "ignore").decode().upper()
idx = {(sinT(x["d"]), sinT(x["p"]), sinT(x["n"])): x for x in dist}; dt_ = con("Casos*", "Fallecidos*"); perd = []
ALIAS = {("HUANUCO", "LEONCIO PRADO", "DANIEL ALOMIAS ROBLES"): ("HUANUCO", "LEONCIO PRADO", "DANIEL ALOMIA ROBLES"), ("UCAYALI", "ATALAYA", "RAYMONDI"): ("UCAYALI", "ATALAYA", "RAIMONDI")}
semanalC = {x["u"]: x["c"] for x in dist}
for x in dist: x.update(c=0, t=0.0, f=0)
for r in dt_:
    k = (sinT(r["Departamento"]), sinT(r["Provincia"]), sinT(r["Distrito"])); k = ALIAS.get(k, (k[0], "NASCA" if k[1] == "NAZCA" else k[1], "NASCA" if k[1:] == ("NAZCA", "NAZCA") else k[2])); x = idx.get(k)
    if x is None: perd.append((k, r["Casos*"])); continue
    x.update(c=r["Casos*"], t=round(r["Incidencia* x100mil"] or 0, 1), f=r["Fallecidos*"])
print("diaria", CORTE, HORA, "SE", SEd, tot, FA, IN, "| distritos", sum(x["c"] for x in dist), "sin emparejar", perd[:8])
assert (tot-sum(x["c"] for x in dist))/tot < .02, "distritos diaria"
et = con("Etapa de vida", "Casos total"); po = {x["variable"]: x for x in T("ten-tbl05b-tbl")}
edad0 = []
for r, (nom, b0) in zip(et, list(po.items())[:5]):
    pb = b0["q_cne"]/b0["q_cne_t"]*1e5
    edad0.append({"variable": nom, "q_cne": r["Casos total"], "porcentaje": round(r["Casos total"]/tot*100, 1), "q_cne_t": round(r["Casos total"]/pb*1e5, 2), "q_def": r["Fallecidos total"], "letalidad": round(r["Fallecidos total"]/r["Casos total"]*100, 2)})
for r in con("Sexo", "Casos total"): edad0.append({"variable": r["Sexo"].capitalize(), "q_cne": r["Casos total"], "porcentaje": round(r["Casos total"]/tot*100, 1), "q_cne_t": round(r["Casos total"]/(po[r["Sexo"].capitalize()]["q_cne"]/po[r["Sexo"].capitalize()]["q_cne_t"]), 2), "q_def": r["Fallecidos total"], "letalidad": round(r["Fallecidos total"]/r["Casos total"]*100, 2)})
POB = sum(x["pob"] for x in deps); ft = next(r for r in FW if lp(r["Departamento"]) == "Total"); ay = str(ANIO)
t04 = t04[:4]; t04[0][ay] = tot; t04[1][ay] = round(tot/POB*1e5, 2); t04[2][ay] = FA+IN; t04[3][ay] = round((FA+IN)/tot*100, 2)
ac = {str(y): sum(sum(hist.get((d, str(y)), [0]*54)[1:SEd]) for d in DEP) for y in range(2021, 2026)}; ac[ay] = tot
t04 += [{"tipo": f"Casos acumulados hasta la (SE {SEd-1})", **ac}, {"tipo": "Tasa de incidencia x 100 mil Hab.", ay: t04[1][ay]}]
CORTEJ = {"anio": ANIO, "se": SEd, "se_nivel": NIVSE, "fin_se": CORTE.isoformat(), "hora": HORA, "leido": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes")}
edad = edad0
anuales = {str(y): sum(sum(hist.get((d, str(y)), [0])) for d in DEP) for y in range(2000, 2026)}
w("nacional.json", {"corte": CORTEJ, "total": tot, "confirmados": TC, "probables": TP, "fallecidos": FA, "en_investigacion": IN, "indicadores": t04, "semanal": semanal, "edad_sexo": edad, "tipo": [{"variable": a, "casos_ay": b, "prct_ay": round(b/tot*100, 2)} for a, b in (("CONFIRMADO", TC), ("PROBABLE", TP), ("TOTAL", tot))], "anual_historico": anuales,
  "fallecidos_semana": [{"se": k, "total": ft[str(k)]} for k in range(1, SEd+1)],
  "nota_retraso": "Las últimas 2 a 4 semanas suben después por retraso de notificación: una caída ahí no es una mejora."})
w("departamentos.json", deps); w("distritos.json", dist)
w("historico_depa.json", {d: {y: hist[(d, y)][1:] for (dd, y) in sorted(hist) if dd == d and int(y) >= 2015} for d in DEP})
# bitácora diaria
bp = S/"bitacora.json"; B = [x for x in (json.load(open(bp)) if bp.exists() else []) if "fecha" in x and x["fecha"] != CORTE.isoformat()]
B.append({"fecha": CORTE.isoformat(), "anio": ANIO, "se": SEd, "total": tot, "fall": FA, "inv": IN, "deps": {x["d"]: x["casos"] for x in deps}, "sem": [x["conf"]+x["prob"] for x in semanal if x["s"].startswith(ay)][-8:]})
w("bitacora.json", sorted(B, key=lambda x: x["fecha"]))
