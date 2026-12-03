"""data/crudo/historico.csv → site/data/edades.json: conteos por año, departamento, sexo y grupo de edad (2000-2025).
Solo agregados. Aborta si los totales por año no coinciden con nacional.json.anual_historico."""
import csv, json
from collections import defaultdict
from pathlib import Path

R = Path(__file__).resolve().parent.parent
CSV, SAL, NAC = R/"data/crudo/historico.csv", R/"site/data/edades.json", R/"site/data/nacional.json"
GRUPOS = ["0-11", "12-17", "18-29", "30-59", "60+"]
CORTES = [12, 18, 30, 60]
TRAMOS = [f"{a}-{a+4}" for a in range(0, 80, 5)] + ["80+"]
EDAD_MAX = 110   # por encima es error de digitación (p. ej. un DNI en la columna edad)
MIN_SEXO = 20    # departamento-año con menos casos: no se abre por sexo


def anios(edad, tipo):
    """Edad en años; None si no se puede usar. A = años, M = meses, D = días."""
    try:
        e = float(edad)
    except (TypeError, ValueError):
        return None
    div = {"A": 1, "M": 12, "D": 365.25}.get((tipo or "").strip().upper())
    if div is None or e < 0 or e / div > EDAD_MAX:
        return None
    return e / div


total, sin = defaultdict(int), defaultdict(int)
gnac = defaultdict(lambda: [0]*10); quin = defaultdict(lambda: [[0]*17, [0]*17])
gdep = defaultdict(lambda: [0]*10); sdep = defaultdict(int); sin_sexo = defaultdict(int)
with open(CSV, encoding="latin-1", newline="") as fh:
    for x in csv.DictReader(fh):
        y, d, s = x["ano"], x["departamento"].strip(), {"F": 0, "M": 1}.get(x["sexo"].strip().upper())
        total[y] += 1
        e = anios(x["edad"], x["tipo_edad"])
        if e is None:
            sin[y] += 1; sdep[d, y] += 1; continue
        if s is None:
            sin_sexo[y] += 1; sdep[d, y] += 1; continue
        g = sum(e >= c for c in CORTES)
        gnac[y][s*5+g] += 1; gdep[d, y][s*5+g] += 1; quin[y][s][min(int(e//5), 16)] += 1

ref = json.loads(NAC.read_text())["anual_historico"]
mal = {y: (ref.get(y), total.get(y)) for y in set(ref) | set(total) if ref.get(y) != total.get(y)}
if mal:
    raise SystemExit(f"No cuadra con anual_historico: {mal}")
ANOS = sorted(total)
for y in ANOS:
    assert sum(gnac[y]) + sin[y] + sin_sexo[y] == total[y] and sum(map(sum, quin[y])) == sum(gnac[y])
    assert sum(sum(v) for (_, b), v in gdep.items() if b == y) == sum(gnac[y])


def celda(v):  # [F×5, M×5]; con pocos casos, solo el total de cada grupo
    return v if sum(v) >= MIN_SEXO else [v[i] + v[i+5] for i in range(5)]


DEP = sorted({d for d, _ in gdep})
sal = {
    "fuente": "CDC-MINSA, casos de dengue notificados (datos abiertos)",
    "cobertura": [int(ANOS[0]), int(ANOS[-1])],
    "nota": f"Base histórica {ANOS[0]}-{ANOS[-1]}, distinta de la sala diaria de 2026: no se suman ni se comparan entre sí.",
    "grupos": GRUPOS, "tramos": TRAMOS, "orden_celda": "10 valores: femenino ×5, masculino ×5. 5 valores: ambos sexos.",
    "min_sexo": MIN_SEXO, "edad_max": EDAD_MAX,
    "anual": {y: {"n": total[y], "sin_edad": sin[y], "sin_sexo": sin_sexo[y]} for y in ANOS},
    "nac": {y: gnac[y] for y in ANOS},
    "quinquenal": {y: {"F": quin[y][0], "M": quin[y][1]} for y in ANOS},
    "dep": {d: {y: celda(gdep[d, y]) for y in ANOS if (d, y) in gdep} for d in DEP},
    "sin_dep": {d: {y: sdep[d, y] for y in ANOS if sdep.get((d, y))} for d in DEP if any(sdep.get((d, y)) for y in ANOS)},
}
txt = json.dumps(sal, ensure_ascii=False, separators=(",", ":"))
assert len(txt.encode()) < 400_000
SAL.write_text(txt)
print(f"edades.json {len(txt.encode())/1024:.0f} KB · {sum(total.values())} casos · sin edad {dict((y, n) for y, n in sin.items() if n)} · sin sexo {sum(sin_sexo.values())}")
