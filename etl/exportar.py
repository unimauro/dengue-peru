"""site/data/*.json → site/descargas/ (xlsx, csv, diccionario.csv, indice.json). Todo se arma y valida en memoria; si algo no cuadra no se escribe nada.
Determinista: mismos JSON, mismos bytes (no usa la hora de ejecución). Uso: ~/.venvs/dengue-peru/bin/python -I etl/exportar.py"""
import csv, datetime as dt, io, json, math, re, zipfile
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

R = Path(__file__).resolve().parent.parent
S, O = R/"site"/"data", R/"site"/"descargas"
L = lambda n: json.loads((S/f"{n}.json").read_text(encoding="utf8"))
N, D, X, HD, B = (L(k) for k in ("nacional", "departamentos", "distritos", "historico_depa", "bitacora"))
C = N["corte"]; A, SE, SN, TOT = C["anio"], C["se"], C["se_nivel"], N["total"]
FD = N["fallecidos"]+N["en_investigacion"]
INC = SE-3                                   # semanas > INC: incompletas (mismo criterio que el sitio)
sn = lambda b: "sí" if b else "no"

def igual(que, a, b):
    if a != b: raise SystemExit(f"NO CUADRA {que}: {a} != {b}; no se escribió nada")
sem26 = [x for x in N["semanal"] if x["s"].startswith(f"{A}-")]
edades = [x for x in N["edad_sexo"] if x["variable"] not in ("Femenino", "Masculino")]
sexos = [x for x in N["edad_sexo"] if x["variable"] in ("Femenino", "Masculino")]
igual("confirmados + probables", N["confirmados"]+N["probables"], TOT)
igual("semanas", sum(x["conf"]+x["prob"] for x in sem26), TOT)
igual("semanas presentes", [int(x["s"][5:]) for x in sem26], list(range(1, SE+1)))
for k, v in (("casos", TOT), ("conf", N["confirmados"]), ("prob", N["probables"]), ("fall", N["fallecidos"]), ("inv", N["en_investigacion"])):
    igual(f"regiones.{k}", sum(x[k] for x in D), v)
for x in D: igual(f"semanas de {x['d']}", (sum(x["sem"]), len(x["sem"])), (x["casos"], SE))
for n, g in (("edad", edades), ("sexo", sexos)):
    igual(f"{n}: casos", sum(x["q_cne"] for x in g), TOT)
    igual(f"{n}: fallecidos", sum(x["q_def"] for x in g), FD)
igual("fallecidos por semana", sum(x["total"] for x in N["fallecidos_semana"]), FD)
igual("ubigeos únicos", len({x["u"] for x in X}), len(X))
SD = sum(x["c"] for x in X)
if not 0 <= TOT-SD < TOT*.02: raise SystemExit(f"NO CUADRA distritos: {SD} frente a {TOT}; no se escribió nada")

fs = {x["se"]: x["total"] for x in N["fallecidos_semana"]}
ind = {}
for x in N["indicadores"]: ind.setdefault(x["tipo"], x)      # el primer bloque es el anual completo
anio_ind = lambda t, y: ind.get(t, {}).get(str(y))
inestable = lambda c, t: c > 0 and (c < 20 or (t > 0 and c/t*1e5 < 5000))
ANIOS_ACUM = range(A-5, A+1)
# (clave, hoja o None, archivo, [(columna, definición)], filas)
TAB = [
 ("Nacional semanal", "nacional_semanal.csv",
  [("anio", "Año epidemiológico"), ("semana", "Semana epidemiológica (SE), domingo a sábado"), ("casos", "Confirmados + probables"), ("confirmados", "Casos confirmados"), ("probables", "Casos probables"),
   ("fallecidos_incl_investigacion", f"Fallecidos confirmados y en investigación; solo {A}, vacío en otros años"), ("incompleta", "sí = semana reciente que todavía subirá por retraso de notificación")],
  [[int(x["s"][:4]), int(x["s"][5:]), x["conf"]+x["prob"], x["conf"], x["prob"], fs.get(int(x["s"][5:])) if x in sem26 else None, sn(x in sem26 and int(x["s"][5:]) > INC)] for x in N["semanal"]]),
 ("Regiones", "regiones.csv",
  [("region", "Departamento; LIMA reúne Lima Metropolitana y Lima Provincias"), ("casos", f"Confirmados + probables, {A}"), ("poblacion", "Población usada por el CDC"), ("tasa_100mil", "Casos por 100 mil habitantes"), ("confirmados", "Casos confirmados"), ("probables", "Casos probables"),
   ("graves", "Casos de dengue grave"), ("con_signos_alarma", "Casos con signos de alarma"), ("fallecidos", "Fallecidos confirmados"), ("fallecidos_en_investigacion", "Fallecimientos en investigación"), ("letalidad_pct", "(Fallecidos + en investigación) / casos x 100"),
   (f"casos_se{SN}", f"Casos de la SE {SN}, base del nivel"), (f"tasa_se{SN}_100mil", f"Casos por 100 mil en la SE {SN}")]
  + [(f"p{k}", f"Percentil {k} de casos semanales 2015-2025 en la SE {SN} y sus vecinas") for k in (25, 50, 75, 90)]
  + [("nivel_no_oficial", "0 a 4. CÁLCULO PROPIO, no es un nivel oficial del MINSA")]
  + [(f"acumulado_{y}", f"Acumulado de {y} hasta la SE {SE-1}" if y < A else f"Acumulado de {A} hasta el corte (incluye la SE {SE}, en curso)") for y in ANIOS_ACUM],
  [[x["d"], x["casos"], x["pob"], x["tasa"], x["conf"], x["prob"], x["grave"], x["alarma"], x["fall"], x["inv"], x["let"], x["se_ult"], x["tasa_se"], x["p25"], x["p50"], x["p75"], x["p90"], x["nivel"], *x["acum_misma_se"]] for x in sorted(D, key=lambda x: (-x["casos"], x["d"]))]),
 (f"Regiones por semana {A}", f"regiones_semana_{A}.csv",
  [("region", "Departamento"), ("semana", f"Semana epidemiológica de {A}"), ("casos", "Confirmados + probables"), ("incompleta", "sí = semana reciente que todavía subirá")],
  [[x["d"], i+1, c, sn(i+1 > INC)] for x in sorted(D, key=lambda x: x["d"]) for i, c in enumerate(x["sem"])]),
 ("Distritos", "distritos.csv",
  [("ubigeo", "Código de 6 dígitos (texto: conserva el cero inicial)"), ("distrito", "Distrito"), ("provincia", "Provincia"), ("region", "Departamento"), ("casos", f"Confirmados + probables, {A}"), ("tasa_100mil", "Casos por 100 mil habitantes"), ("fallecidos_incl_investigacion", "Fallecidos confirmados y en investigación"),
   ("tasa_inestable", "sí = menos de 20 casos o población estimada (casos/tasa) menor de 5 000: la tasa cambia mucho con pocos casos. Con 0 casos no se evalúa")],
  [[x["u"], x["n"], x["p"], x["d"], x["c"], x["t"], x["f"], sn(inestable(x["c"], x["t"]))] for x in sorted(X, key=lambda x: x["u"])]),
 ("Años", "anios.csv",
  [("anio", "Año"), ("casos", "Casos del año"), ("tasa_100mil", "Casos por 100 mil; disponible desde 2021"), ("defunciones", f"Defunciones; desde 2021. {A} incluye en investigación"), ("letalidad_pct", "Defunciones / casos x 100; desde 2021"), ("parcial", "sí = año en curso")],
  [[int(y), c, anio_ind("Tasa de incidencia x 100 mil Hab.", y), anio_ind("Defunciones totales", y), anio_ind("Letalidad (%)", y), "no"] for y, c in sorted(N["anual_historico"].items())]
  + [[A, TOT, anio_ind("Tasa de incidencia x 100 mil Hab.", A), FD, anio_ind("Letalidad (%)", A), "sí"]]),
 ("Edad y sexo", "edad_sexo.csv",
  [("corte", "Edad o Sexo: son dos cortes del mismo total, no se suman entre sí"), ("grupo", "Grupo"), ("casos", "Confirmados + probables"), ("porcentaje", "% del total nacional"), ("tasa_100mil", "Casos por 100 mil del grupo"), ("fallecidos_incl_investigacion", "Fallecidos confirmados y en investigación"), ("letalidad_pct", "Fallecidos / casos x 100")],
  [[g, x["variable"], x["q_cne"], x["porcentaje"], x["q_cne_t"], x["q_def"], x["letalidad"]] for g, l in (("Edad", edades), ("Sexo", sexos)) for x in l]),
 (None, "regiones_semana_2015_2025.csv",
  [("region", "Departamento; solo combinaciones región-año presentes en datos abiertos"), ("anio", "Año"), ("semana", "Semana epidemiológica (1 a 53)"), ("casos", "Casos registrados")],
  [[d, int(y), i+1, c] for d, a in sorted(HD.items()) for y, v in sorted(a.items()) for i, c in enumerate(v)]),
 (None, "cortes.csv",
  [("fecha", "Fecha del corte leído por este sitio"), ("semana", "Semana epidemiológica del corte"), ("casos", "Total publicado en ese corte"), ("fallecidos", "Fallecidos confirmados"), ("en_investigacion", "Fallecimientos en investigación")],
  [[x["fecha"], x["se"], x["total"], x["fall"], x["inv"]] for x in B]),
]
for _, n, cols, filas in TAB:
    for r in filas:
        if len(r) != len(cols): raise SystemExit(f"{n}: fila con {len(r)} columnas, se esperaban {len(cols)}")
        for v in r:
            if isinstance(v, float) and not math.isfinite(v): raise SystemExit(f"{n}: número no finito")

def seguro(v):                               # texto que una hoja de cálculo interpretaría como fórmula
    return "'"+v if isinstance(v, str) and re.match(r"\s*[=+\-@]|[\t\r\n]", v) else "" if v is None else v
def a_csv(cols, filas):
    b = io.StringIO(); w = csv.writer(b, lineterminator="\r\n")
    w.writerow([seguro(c) for c in cols]); w.writerows([[seguro(v) for v in r] for r in filas])
    return b.getvalue().encode("utf-8-sig")
SAL = {n: a_csv([c for c, _ in cols], filas) for _, n, cols, filas in TAB}
SAL["diccionario.csv"] = a_csv(["archivo", "hoja_xlsx", "columna", "definicion"], [[n, h or "", c, t] for h, n, cols, _ in TAB for c, t in cols])

FUENTES = [(f"Datos {A}", "Sala diaria de dengue, CDC-MINSA: https://app7.dge.gob.pe/maps2/sala_diaria_dengue.html"),
           ("Población y años previos", "Sala de metaxénicas, CDC-MINSA: https://app7.dge.gob.pe/maps2/shiny_metaxenicas_web/"),
           ("Historia 2000-2025", "Datos abiertos del MINSA (licencia ODC-By), vigilancia epidemiológica de dengue")]
LEEME = [("Dengue en el Perú · datos descargables", ""), ("Sitio", "https://unimauro.github.io/dengue-peru/ (proyecto independiente, no oficial)"),
 ("Corte", f"{C['fin_se']} {C['hora']} · SE {SE} (en curso)"), ("Leído (UTC)", C["leido"]), *FUENTES,
 ("Total nacional", f"{TOT} casos: {N['confirmados']} confirmados y {N['probables']} probables; {N['fallecidos']} fallecidos y {N['en_investigacion']} en investigación"), ("", ""),
 ("Casos", "Confirmados + probables. Hay subregistro."), ("Semanas recientes", f"Desde la SE {INC+1} de {A} están incompletas; las últimas 2 a 4 semanas suben después por retraso de notificación. Una caída ahí no es una mejora."),
 ("Tasas", "Casos por 100 mil habitantes, población del CDC. Con pocos casos o poca población son inestables: no arme rankings con ellas."),
 ("Nivel", f"CÁLCULO PROPIO, no oficial. Usa la SE {SN}: 4 = supera el percentil 90 de 2015-2025 y llega a 20 por 100 mil; 3 = supera el percentil 90 y llega a 5; 2 = supera el percentil 75 y llega a 1; 1 = con casos; 0 = sin casos."),
 ("Distritos", f"Suman {SD}: {TOT-SD} casos del total nacional no aparecen asignados a un distrito."), ("Edad y sexo", "Dos cortes del mismo total; no se suman entre sí."),
 ("Series", "La sala diaria, la semanal y los datos abiertos son series distintas y pueden diferir levemente (2022: 63 216 y 63 217)."),
 ("Datos personales", "Ninguno: todo está agregado."), ("Verificación", "Semanas, regiones, edad y sexo suman exactamente el total nacional; si no, estos archivos no se generan."), ("Columnas", "Definiciones completas en diccionario.csv")]

wb = Workbook(); wb.remove(wb.active)
def celda(ws, f, c, v):
    k = ws.cell(f, c)
    if isinstance(v, str): k.value = v; k.data_type = "s"     # nunca fórmula
    else:
        k.value = v
        if isinstance(v, float): k.number_format = "#,##0.00"
    return k
ws = wb.create_sheet("Léeme"); ws.column_dimensions["A"].width = 26; ws.column_dimensions["B"].width = 100
for i, (a, b) in enumerate(LEEME, 1):
    celda(ws, i, 1, a).font = Font(bold=True, size=14 if i == 1 else 11); celda(ws, i, 2, b).alignment = Alignment(wrap_text=True, vertical="top")
    ws.cell(i, 1).alignment = Alignment(vertical="top")
cab, rel = Font(bold=True, color="FFFFFF"), PatternFill("solid", fgColor="33173F")
for hoja, _, cols, filas in TAB:
    if not hoja: continue
    ws = wb.create_sheet(hoja); ws.freeze_panes = "C2" if hoja == "Distritos" else "B2"
    for j, (c, _) in enumerate(cols, 1):
        k = celda(ws, 1, j, c); k.font, k.fill, k.alignment = cab, rel, Alignment(wrap_text=True, vertical="center")
        ancho = max([len(str(r[j-1])) for r in filas if r[j-1] is not None] or [0])
        ws.column_dimensions[get_column_letter(j)].width = min(42, max(ancho+3, min(len(c)+4, 18)))
    ws.row_dimensions[1].height = 46
    for i, r in enumerate(filas, 2):
        for j, v in enumerate(r, 1):
            if v is None: continue
            k = celda(ws, i, j, v)
            if isinstance(v, int) and cols[j-1][0] not in ("anio", "semana"): k.number_format = "#,##0"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(cols))}{len(filas)+1}"
f0 = dt.datetime.fromisoformat(C["fin_se"]); wb.properties.created = f0; wb.properties.creator = "dengue-peru"; wb.properties.title = "Dengue en el Perú"
b = io.BytesIO(); wb.save(b)
# openpyxl estampa la hora actual al guardar: se reempaqueta con fecha fija
b2 = io.BytesIO(); sello = f0.strftime("%Y-%m-%dT00:00:00Z")
with zipfile.ZipFile(b) as zi, zipfile.ZipFile(b2, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zo:
    for n in sorted(zi.namelist(), key=lambda n: (n != "[Content_Types].xml", n)):
        t = zi.read(n)
        if n == "docProps/core.xml": t = re.sub(rb"(<dcterms:modified[^>]*>)[^<]*", lambda m: m[1]+sello.encode(), t)
        q = zipfile.ZipInfo(n, (1980, 1, 1, 0, 0, 0)); q.compress_type = zipfile.ZIP_DEFLATED; q.external_attr = 0o644 << 16
        zo.writestr(q, t, zipfile.ZIP_DEFLATED, 9)
SAL["dengue-peru.xlsx"] = b2.getvalue()

NOM = {"dengue-peru.xlsx": "Libro de Excel con todas las hojas", "nacional_semanal.csv": "Nacional por semana", "regiones.csv": "Regiones", f"regiones_semana_{A}.csv": f"Regiones por semana {A}", "distritos.csv": "Distritos", "anios.csv": f"Años 2000-{A}",
       "edad_sexo.csv": "Edad y sexo", "regiones_semana_2015_2025.csv": "Regiones por semana 2015-2025", "cortes.csv": "Cortes leídos", "diccionario.csv": "Diccionario de columnas"}
filas = {n: len(f) for _, n, _, f in TAB}
SAL["indice.json"] = json.dumps({"corte": C["fin_se"], "hora": C["hora"], "se": SE, "total": TOT, "archivos": [{"f": n, "n": NOM[n], "b": len(SAL[n]), "filas": filas.get(n)} for n in NOM]}, ensure_ascii=False, indent=1).encode()
peso = sum(map(len, SAL.values()))
if peso >= 2_000_000: raise SystemExit(f"{peso} bytes: supera 2 MB; no se escribió nada")
O.mkdir(exist_ok=True)
for p in O.iterdir():                        # archivos de años anteriores que ya no se generan
    if p.suffix in (".csv", ".xlsx") and p.name not in SAL: p.unlink()
for n, t in SAL.items():
    q = O/(n+".tmp"); q.write_bytes(t); q.replace(O/n)
print(f"{len(SAL)} archivos, {peso/1024:.0f} KB, corte {C['fin_se']} SE {SE}; suman {TOT}; distritos {SD} ({TOT-SD} sin asignar)")
