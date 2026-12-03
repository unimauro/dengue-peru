"""Controla site/data/*.json antes de publicar (S04, S07, S09): tipos, rangos, fechas, textos y sumas. Sale con error si algo no cuadra.
Uso: validar.py [bitacora_anterior.json]"""
import datetime as dt, json, math, re, sys
from pathlib import Path
S = Path(__file__).resolve().parent.parent/"site"/"data"; L = lambda n: json.load(open(S/f"{n}.json"))
def ok(c, *m):
    if not c: sys.exit(f"DATOS RECHAZADOS: {m}")
ent = lambda x, a=0, b=10_000_000: type(x) is int and a <= x <= b
nu = lambda x, a=0, b=200_000: type(x) in (int, float) and math.isfinite(x) and a <= x <= b
txt = lambda x: isinstance(x, str) and 0 < len(x) <= 80 and not re.search(r"[<>\"`{}=\\\x00-\x1f]|^\s*[+\-@]", x)
N, D, X, B, H = (L(n) for n in ("nacional", "departamentos", "distritos", "bitacora", "historico_depa")); c = N["corte"]
ok(ent(c["anio"], 2026, 2100) and ent(c["se"], 1, 53) and ent(c["se_nivel"], 1, 53) and re.fullmatch(r"\d\d:\d\d", c["hora"]), "corte", c)
f = dt.date.fromisoformat(c["fin_se"]); hoy = (dt.datetime.now(dt.timezone.utc)-dt.timedelta(hours=5)).date()
ok(f <= hoy and f.year == c["anio"] and re.fullmatch(r"[\d:T+\-]+", c["leido"]), "fecha", f, hoy)
for k in ("total", "confirmados", "probables", "fallecidos", "en_investigacion"): ok(ent(N[k]), k, N[k])
ok(N["confirmados"]+N["probables"] == N["total"] > 0 and N["fallecidos"]+N["en_investigacion"] <= N["total"]*.02, "totales")
for x in N["semanal"]: ok(re.fullmatch(r"\d{4}-\d\d", x["s"]) and ent(x["conf"], 0, 200_000) and ent(x["prob"], 0, 200_000), "semana", x)
ok(sum(x["conf"]+x["prob"] for x in N["semanal"] if x["s"].startswith(str(c["anio"]))) == N["total"], "semanas")
for k, x in N["anual_historico"].items(): ok(re.fullmatch(r"\d{4}", k) and ent(x), "anual", k)
for x in N["fallecidos_semana"]: ok(ent(x["se"], 1, 53) and ent(x["total"], 0, 5000), "fall sem", x)
for x in N["edad_sexo"]: ok(txt(x["variable"]) and ent(x["q_cne"]) and ent(x["q_def"]) and nu(x["q_cne_t"]) and nu(x["porcentaje"], 0, 100), "edad", x)
for x in N["indicadores"]:
    for k, y in x.items(): ok(isinstance(y, str) and len(y) < 80 and "<" not in y if k == "tipo" else re.fullmatch(r"\d{4}", k) and nu(y, 0, 1e7), "indicador", k, y)
ok(len(D) == 25, "regiones", len(D))
for x in D:
    ok(txt(x["d"]) and x["nivel"] in range(5) and type(x["nivel"]) is int and ent(x["pob"], 10_000, 20_000_000), x["d"])
    for k in ("casos", "conf", "prob", "fall", "inv", "grave", "alarma", "se_ult"): ok(ent(x[k]), x["d"], k, x[k])
    for k in ("tasa", "let", "tasa_se", "p25", "p50", "p75", "p90"): ok(nu(x[k]), x["d"], k, x[k])
    ok(x["conf"]+x["prob"] == x["casos"] == sum(x["sem"]) and all(ent(v) for v in x["sem"]+x["acum_misma_se"]) and x["fall"]+x["inv"] <= x["casos"], x["d"], "sumas")
ok(sum(x["casos"] for x in D) == N["total"] and sum(x["fall"] for x in D) == N["fallecidos"], "suma regiones")
ok(1800 < len(X) < 2100 and len({x["u"] for x in X}) == len(X), "distritos", len(X))
for x in X: ok(re.fullmatch(r"\d{6}", x["u"]) and all(txt(x[k]) for k in "npd") and ent(x["c"]) and nu(x["t"], 0, 100_000) and ent(x["f"], 0, 5000) and x["f"] <= x["c"], x)
ok(N["total"]*.98 <= sum(x["c"] for x in X) <= N["total"] and sum(x["f"] for x in X) <= N["fallecidos"]+N["en_investigacion"], "suma distritos")
for d, q in H.items(): ok(txt(d) and all(re.fullmatch(r"\d{4}", y) and all(ent(v) for v in s) for y, s in q.items()), "hist", d)
if len(sys.argv) > 1:
    P = json.load(open(sys.argv[1]))
    if P:
        a = P[-1]; ok(c["fin_se"] >= a["fecha"], "corte anterior al publicado", c["fin_se"], a["fecha"])
        if a["anio"] == c["anio"]:
            g = max(1, (f-dt.date.fromisoformat(a["fecha"])).days)
            ok(a["total"]*.97 <= N["total"] <= a["total"]*(1+.08*g)+500, "salto anormal de casos: revisar a mano", a["total"], N["total"])
            ok(a["fall"]*.9 <= N["fallecidos"] <= a["fall"]*(1+.25*g)+10, "salto anormal de fallecidos: revisar a mano", a["fall"], N["fallecidos"])
ok("<" not in (S/"edades.json").read_text(), "edades con HTML")
print("datos válidos", c["fin_se"], N["total"])
