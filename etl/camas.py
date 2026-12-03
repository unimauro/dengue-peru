"""Construye site/data/camas.json. Las cifras son fechadas y transcritas a mano de la fuente citada:
no hay a la fecha un archivo abierto y accesible por establecimiento (ver docs/camas.md)."""
import json, pathlib

SALIDA = pathlib.Path(__file__).resolve().parents[1] / "site/data/camas.json"
ACTUALIZADO = "2026-12-03"
PBI = "https://app.powerbi.com/view?r=eyJrIjoiODhjODhjN2ItMTFlYy00M2VjLWE2ZDAtNjAzODc1MzMwMmE1IiwidCI6Ijc5MDVjMWZjLTkzM2MtNDUyYS04YjgzLWIyZTU2NDU1ZDE2YSIsImMiOjR9"

def fuente(id, titulo, institucion, fecha, url, verificado=True, nota=None):
    return dict(id=id, titulo=titulo, institucion=institucion, fecha=fecha, url=url, verificado=verificado, nota=nota)

FUENTES = [
    fuente("uviclin", "Dónde atenderte: unidades de vigilancia clínica", "La República (cita tablero Minsa)", "2026-12-02",
           "https://larepublica.pe/sociedad/2026/12/02/donde-atenderte-si-tienes-dengue-consulta-que-hospitales-y-centros-de-salud-cuentan-con-unidades-de-vigilancia-clinica-en-peru-170888",
           nota="No nombra establecimientos. Sus regiones suman 56 unidades, 586 camas y 313 ocupadas; el total que publica es 64, 636 y 333."),
    fuente("ec_uci", "171 muertes, vacunación rezagada y hospitales sin camas UCI", "El Comercio (análisis de J. Carbajal del tablero Minsa)", "2026-12-03",
           "https://elcomercio.pe/peru/dengue-en-el-peru-171-muertes-vacunacion-rezagada-y-hospitales-sin-camas-uci-a-puertas-del-verano-noticia/"),
    fuente("ec_lima", "Dengue en Lima: los distritos con más casos", "El Comercio (cita al ministro de Salud)", "2026-12-02",
           "https://elcomercio.pe/lima/sucesos/dengue-en-lima-los-distritos-con-mas-casos-y-la-alerta-de-especialistas-por-una-ola-en-el-2027-que-podria-superar-a-la-del-2024-noticia/",
           nota="Publica 86 %; el cociente 1 003/1 183 da 84,8 %."),
    fuente("norte", "Piura: camas UCI según REUNIS", "Norte Sostenible (cita REUNIS-Minsa y EsSalud)", "2026-12-01",
           "https://nortesostenible.com/piura-nina-de-3-anos-fallece-por-dengue-grave-en-el-hospital-cayetano-heredia/"),
    fuente("extra", "Dengue se dispara en Perú", "Extra, Ecuador (cita al analista J. Carbajal)", "2026-11-24",
           "https://www.extra.ec/noticia/mundo/dengue-dispara-peru-amenaza-desatar-crisis-2027-168730.html",
           nota="Cifras de un analista independiente; la nota no cita reporte oficial."),
    fuente("defensoria_uci", "Defensoría advierte limitada disponibilidad de camas UCI", "Defensoría del Pueblo", "2026-11-25",
           "https://www.defensoria.gob.pe/defensoria-del-pueblo-advierte-limitada-disponibilidad-de-camas-uci-en-regiones-afectadas-por-el-dengue-y-llama-a-autoridades-y-ciudadania-a-unir-esfuerzos-para-prevenir-la-enfermedad/",
           nota="Solo informa camas disponibles, no el total ni las ocupadas."),
    fuente("tablero", "Tablero público de camas (Power BI)", "Minsa, enlazado por la sala diaria del CDC", None, PBI, False, "Solo enlace: no se extrajeron sus datos."),
    fuente("susalud", "Registro histórico de camas, formato F500.2", "SUSALUD, datos abiertos", "2026-09-15",
           "https://www.datosabiertos.gob.pe/dataset/data-hist%C3%B3rica-del-registro-de-camas-diarias-disponibles-y-ocupadas", False,
           "La ficha dice modificada el 15-set-2026, pero la descarga respondió 403: no se sabe hasta qué fecha llegan los datos y no se usan aquí."),
]

def fila(total=None, ocu=None, libres=None, pct=None):
    if total is not None and ocu is not None:
        libres = total - ocu
        pct = round(ocu / total * 100, 1)
    return dict(total=total, ocupadas=ocu, libres=libres, pct=pct)

ANY = "Ocupación por cualquier diagnóstico, no solo dengue."
NACIONAL = [
    dict(tipo="UCI", **fila(1183, 1003), fecha="2026-11-26", fuente_id="ec_lima", certeza="media", nota=ANY + " Declaración del ministro; el diario publica 86 %."),
    dict(tipo="UVICLIN", **fila(636, 333), fecha="2026-12-01", fuente_id="uviclin", certeza="media", nota="64 unidades. El detalle por región no suma este total."),
]

REGIONES = []
def reg(d, tipo, fecha, fid, certeza, nota=None, unidades=None, **k):
    REGIONES.append(dict(departamento=d, tipo=tipo, unidades=unidades, **fila(**k), fecha=fecha, fuente_id=fid, certeza=certeza, nota=nota))

reg("Lambayeque", "UCI", "2026-12-01", "ec_uci", "media", ANY + " El 23-nov otro conteo hablaba de 42 camas monitoreadas: no son comparables.", total=32, ocu=32)
reg("Madre de Dios", "UCI", "2026-12-01", "ec_uci", "media", ANY, total=9, ocu=9)
reg("La Libertad", "UCI", "2026-12-01", "ec_uci", "media", ANY + " La nota solo da el porcentaje.", pct=98.4)
reg("Piura", "UCI", "2026-12-01", "ec_uci", "media", ANY + " La nota solo da el porcentaje; REUNIS, el mismo día, da 31 de 32.", pct=96.3)
reg("Piura", "UCI", "2026-12-01", "norte", "media", ANY + " 8 con dengue.", total=32, ocu=31)
reg("Piura", "Hospitalización", "2026-12-01", "norte", "media", ANY + " 20 con dengue.", total=398, ocu=330)
for d, t, o in [("Lambayeque", 42, 42), ("Piura", 51, 49), ("La Libertad", 61, 56)]:
    reg(d, "UCI", "2026-11-23", "extra", "baja", ANY + " Conteo de un analista; puede no cubrir las mismas camas que los demás.", total=t, ocu=o)
reg("San Martín", "UCI", "2026-11-25", "defensoria_uci", "media", "Solo adultos; también había neonatales, sin cantidad. Solo hospitales consultados.", libres=4)
for d in ("Lambayeque", "Piura"):
    reg(d, "UCI", "2026-11-25", "defensoria_uci", "media", "En los hospitales consultados, sin nombrarlos.", libres=0)
UV = [("Piura",7,71,98),("La Libertad",7,59,60),("Lambayeque",8,47,81),("Áncash",5,34,102),("Tumbes",4,24,51),("San Martín",3,12,28),("Amazonas",2,11,22),("Junín",4,9,16),("Lima (Centro)",2,6,16),("Huánuco",1,17,17),("Madre de Dios",1,8,8),("Callao",1,3,9),("Ucayali",1,3,6),("Pasco",4,4,31),("Lima (Este)",1,3,3),("Lima (región)",4,2,28),("Cusco",1,0,10)]
for d, u, o, t in UV:
    reg(d, "UVICLIN", "2026-12-01", "uviclin", "media", f"{u} {'unidad' if u == 1 else 'unidades'}; tablero Minsa, 7:52 p. m.", unidades=u, total=t, ocu=o)

EST = []
def est(nombre, dep, prov, fecha, fid, certeza, nota, total=None, ocu=None, libres=None, pct=None):
    f = fila(total, ocu, libres, pct)
    EST.append(dict(nombre=nombre, departamento=dep, provincia=prov, distrito=None, tipo="UCI", uci_total=f["total"],
                    uci_ocupadas=f["ocupadas"], uci_libres=f["libres"], uci_pct=f["pct"], fecha=fecha, fuente_id=fid, certeza=certeza, nota=nota))

an = ANY + " Conteo de un analista citado por la prensa."
est("Hospital Regional Lambayeque", "Lambayeque", "Chiclayo", "2026-11-23", "extra", "baja", an, 28, 28)
est("Hospital de Especialidades Sullana III-1", "Piura", "Sullana", "2026-11-23", "extra", "baja", an, 19, 19)
est("Hospital Regional Docente de Trujillo", "La Libertad", "Trujillo", "2026-11-23", "extra", "baja", an, 32, 32)
de = lambda *a, **k: est(*a[:3], "2026-11-25", "defensoria_uci", "media", a[3], **k)
de("Instituto Regional de Enfermedades Neoplásicas (IREN)", "La Libertad", None, "Instituto oncológico.", libres=6)
de("Hospital Regional de Loreto Felipe Santiago Arriola Iglesias", "Loreto", "Maynas", "1 de adulto y 3 pediátricas.", libres=4)
de("Hospital Iquitos César Garayar García", "Loreto", "Maynas", "3 de adulto y 3 pediátricas.", libres=6)
de("Hospital Regional de Pucallpa", "Ucayali", "Coronel Portillo", "De adulto.", libres=1)
de("Hospital Amazónico", "Ucayali", "Coronel Portillo", "La fuente no dice el grupo de edad.", libres=2)
de("Hospital Regional José Alfredo Mendoza Olavarría (JAMO) II-2", "Tumbes", "Tumbes", "Sin ventilador mecánico.", libres=1)
de("Hospital Víctor Ramos Guardia", "Áncash", "Huaraz", "De adulto.", libres=1)
est("Hospital III José Cayetano Heredia (EsSalud)", "Piura", "Piura", "2026-12-01", "norte", "baja",
    "Declaración aproximada («casi el 90 %» de sus camas, UCI y hospitalización juntas). La nota no precisa la fecha de corte: se usa la de publicación.", pct=90)
EST[-1]["tipo"] = "UCI y hospitalización"

ids = {f["id"] for f in FUENTES}
for r in NACIONAL + REGIONES + EST:
    assert r["fuente_id"] in ids and "2026-11-01" <= r["fecha"] <= ACTUALIZADO, r
    t, o = r.get("total", r.get("uci_total")), r.get("ocupadas", r.get("uci_ocupadas"))
    assert t is None or o is None or 0 <= o <= t, r
assert (sum(x[1] for x in UV), sum(x[3] for x in UV), sum(x[2] for x in UV)) == (56, 586, 313)

SALIDA.write_text(json.dumps(dict(
    actualizado=ACTUALIZADO, vivo=False,
    aviso="Esto NO es disponibilidad en tiempo real. Son cifras fechadas de prensa y entidades públicas; una cama libre ese día puede estar ocupada ahora, y una cama no garantiza personal ni equipos. Ante signos de alarma, ve al establecimiento de salud más cercano o llama al SAMU (106); no elijas hospital con esta tabla.",
    tablero_oficial=PBI, nacional=NACIONAL, regiones=REGIONES, establecimientos=EST, fuentes=FUENTES), ensure_ascii=False, indent=1) + "\n")
print(len(REGIONES), "regiones,", len(EST), "establecimientos")

# Revisión editorial: sin filas de hospitales por nombre con certeza baja, y sin «libres» deducidas a nivel nacional
# (la prensa da otra cifra de camas disponibles: hay camas no operativas).
_d = json.loads(SALIDA.read_text(encoding="utf8"))
_d["establecimientos"] = [x for x in _d["establecimientos"] if x.get("certeza") != "baja"]
_us = {x["fuente_id"] for k in ("nacional", "regiones", "establecimientos") for x in _d[k]}
_d["fuentes"] = [x for x in _d["fuentes"] if x["id"] in _us or x["id"] in ("tablero", "susalud")]
for x in _d["nacional"]:
    if x["tipo"] == "UCI": x["libres"] = None
SALIDA.write_text(json.dumps(_d, ensure_ascii=False, indent=1), encoding="utf8")
