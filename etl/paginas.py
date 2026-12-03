"""Genera site/*.html desde site/../fuente/secciones.html. EDITAR fuente/secciones.html, no los .html de site/.
Cada página carga solo el CSS/JS que usa; el asistente se carga al quedar libre el navegador."""
import hashlib, re
from pathlib import Path
R = Path(__file__).resolve().parent.parent; S = R/"site"
src = (R/"fuente"/"secciones.html").read_text()
SEC = {m[1]: m[0] for m in re.finditer(r'<section id="([\w-]+)">.*?</section>', src, re.S)}
BUS = re.search(r'<div class="buscador">.*?<div id="ficha"[^>]*></div></div>', SEC["resumen"], re.S)[0]
v = lambda f: f"{f}?v={hashlib.sha1((S/f).read_bytes()).hexdigest()[:8]}"
P = {  # archivo: (menú, título, descripción, secciones, css, js)
 "index": ("Inicio", "Dengue en el Perú · busca tu distrito", "Casos y alertas del dengue en el Perú por región y distrito, con datos diarios del CDC-MINSA.", ["resumen", "alertas", "apoya"], [], ["app"]),
 "mapa": ("Mapa", "Mapa del dengue por distrito", "Mapa del dengue en los distritos del Perú, Lima distrito por distrito y regiones.", ["buscar", "mapa", "lima", "regiones"], [], ["app"]),
 "analisis": ("Análisis", "Análisis del dengue: curvas, edades y niños", "Curva del dengue, comparación de regiones, niños y edades.", ["tendencia", "explora", "ninos", "quienes"], ["explora"], ["app", "explora"]),
 "atencion": ("¿A dónde ir?", "Dengue: a dónde ir, camas y UCI", "Establecimientos cercanos, SAMU 106, camas y UCI.", ["hospitales", "camas"], ["hospitales", "camas"], ["app", "hospitales", "camas"]),
 "prevencion": ("Prevención", "Dengue: prevención y qué hacer", "Signos de alarma, criaderos, vacuna y recomendaciones con fuentes.", ["recomendaciones", "prevencion"], ["prevencion"], ["app", "prevencion"]),
 "contexto": ("Contexto", "Contexto del brote de dengue 2026", "Cronología, normas, serotipos, El Niño y proyecciones publicadas.", ["contexto"], [], ["app"]),
 "datos": ("Datos", "Datos del dengue: cuadros y descargas", "Cuadros con búsqueda y descarga en Excel, CSV y JSON; método y límites.", ["datos", "metodo"], ["tablas"], ["app", "tablas"]),
}
NOM = {"resumen": "Resumen", "alertas": "Alertas", "apoya": "Apoya", "buscar": "Tu distrito", "mapa": "Mapa", "lima": "Lima", "regiones": "Regiones", "tendencia": "Curva", "explora": "Explora", "ninos": "Niños", "quienes": "Quiénes", "hospitales": "Hospitales", "camas": "Camas y UCI", "recomendaciones": "Qué hacer", "prevencion": "Casa segura", "contexto": "Contexto", "datos": "Cuadros", "metodo": "Método"}
SEC["buscar"] = f'<section id="buscar"><h1 class="h1p">Mapa del dengue por distrito</h1><p class="sobre" id="corte"></p>{BUS}</section>'
PAG = {s: p for p, x in P.items() for s in x[3]}
EXTRA = {"index": '<div class="accesos">' + "".join(f'<a href="{p}.html"><b>{e} {x[0]}</b><span>{x[2]}</span></a>' for (p, x), e in zip(list(P.items())[1:], "🗺️ 📈 🏥 🏠 📰 📊".split())) + "</div>"}
cab = re.search(r"<!--CABECERA-->(.*?)<!--/CABECERA-->", src, re.S)[1]; pie = re.search(r"<!--PIE-->(.*?)<!--/PIE-->", src, re.S)[1]; U = "https://unimauro.github.io/dengue-peru/"
for p, (menu, tit, desc, secs, css, js) in P.items():
    ex = lambda t, l: [f"{t}/{n}.{t}" for n in l if (S/t/f"{n}.{t}").exists()]
    cur = lambda q: ' aria-current="page"' if q == p else ""
    nav = "".join(f'<a href="{q}.html"{cur(q)}>{x[0]}</a>' for q, x in P.items())
    sub = "".join(f'<a href="#{s}">{NOM[s]}</a>' for s in secs) if len(secs) > 1 else ""
    cuerpo = []
    for i, s in enumerate(secs):
        h = SEC[s]
        if i == 0 and s not in ("resumen", "buscar"): h = h.replace("<h2>", '<h1 class="h1p">', 1).replace("</h2>", "</h1>", 1)
        cuerpo.append(h)
        if p == "index" and s == "alertas": cuerpo.append(f'<section id="secciones"><h2>Explora el sitio</h2>{EXTRA["index"]}</section>')
    html = f'''<!DOCTYPE html>
<html lang="es" data-tema="claro"><head>
<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com; media-src 'self'; connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"><meta name="referrer" content="strict-origin-when-cross-origin"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<!-- Generado por etl/paginas.py: editar fuente/secciones.html -->
<script src="{v("js/medicion.js")}"></script><script async src="https://www.googletagmanager.com/gtm.js?id=GTM-W99ZFMTT"></script>
<title>{tit}</title><meta name="description" content="{desc}"><link rel="canonical" href="{U}{'' if p == 'index' else p + '.html'}">
<meta property="og:title" content="{tit}"><meta property="og:description" content="{desc}"><meta property="og:image" content="{U}img/og.png"><meta property="og:url" content="{U}{p}.html"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="img/favicon.svg" type="image/svg+xml"><link rel="alternate" type="application/atom+xml" href="alertas.xml" title="Cortes del dengue">
{"".join(f'<link rel="stylesheet" href="{v(f)}">' for f in ["css/sitio.css"] + ex("css", css))}
</head><body data-pagina="{p}" data-asis="{v("js/asistente.js")}" data-asiscss="{v("css/asistente.css")}">
{cab.replace("{{NAV}}", nav).replace("{{SUB}}", f'<nav class="sub" aria-label="En esta página">{sub}</nav>' if sub else "")}
<main>
{chr(10).join(cuerpo)}
</main>
{pie}
<script type="module" src="{v("js/nav.js")}"></script>{"".join(f'<script type="module" src="{v(f)}"></script>' for f in ex("js", js))}
</body></html>
'''
    (S/f"{p}.html").write_text(html)
(S/"js"/"rutas.js").write_text("export default " + __import__("json").dumps(PAG) + ";\n")
print({p: len((S/f'{p}.html').read_text()) for p in P})
