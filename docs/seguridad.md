# Auditoría de seguridad (3-dic-2026, hasta el commit ad59638)

Alcance: código del repo, historial de git y GET normales al sitio. Pruebas: `node tests/seguridad.mjs`. Además se usó Chrome headless con todas las respuestas simuladas desde disco, y `construir.py`/`exportar.py` sobre una copia con `diaria.html` alterado (esas dos partes no están en el test: piden Chrome y datos crudos). Las líneas son las de ese commit.

**Después del corte** entró 4f9674b (siete páginas; app.js reescrito en parte, nav.js, rutas.js): se repitieron las pruebas, S01 y S02 siguen abiertos, nav.js usa Object.hasOwn y solo navega a la lista de rutas. Las líneas de app.js pueden haberse movido. `etl/hospitales.py` (sin commit) no se auditó. GTM está en las siete páginas.

## Estado de correcciones (3-dic-2026)
Corregidos: S01, S02, S03, S05, S06, S06b, S09, S11, S12, S13 (acciones por SHA; main sigue sin protección), S14, S17. S04 y S07: los frena `etl/validar.py` antes de publicar y en Actions (17 alteraciones hostiles probadas y rechazadas); el test los sigue marcando porque mira construir.py y el innerHTML. S08: aviso corregido y CSP sin código en línea; el contenedor lo administra el dueño. S10 y S15: en curso. S16: descarga con tope de 40 MB.

## Confirmados

| ID | Sev. | Dónde | Escenario comprobado | Parche |
|---|---|---|---|---|
| S01 | Alta | etl/actualizar.sh:8 | `a && b && c && d` anula `set -e` salvo en el último. Si falla feed.py después de construir.py, exportar.py (los controles «NO CUADRA») no corre y los datos se publican igual, con descargas viejas | Una orden por línea (abajo) |
| S02 | Alta | site/js/app.js:29 (y las llamadas al final) | `?d=__proto__` (o `constructor`, `toString`) pasa `if(!x)`, se guarda en localStorage y luego revienta: sin mapa ni avisos, también en visitas siguientes sin parámetro | `const x=Object.hasOwn(byU,u)?byU[u]:null` antes de `ls.set`, y llamar `ficha()` sin el `if(byU[…])` |
| S03 | Media | etl/actualizar.sh:8-9 | Si falla sala_diaria.py o construir.py dice «sin cambios» y sale con 0: los datos envejecen sin que nadie se entere | Igual que S01 |
| S04 | Media | etl/construir.py:95,139 | Con `diaria.html` alterado, construir.py y exportar.py aceptan: Fallecidos* = HTML, null, −5 o 999999; casos negativos compensados o con decimales; tasa 1e308 o negativa; Grave −100000; corte futuro, anterior al publicado y año 2099 | Validar enteros y rangos; `CORTE <= hoy` y `CORTE >=` último de bitacora.json |
| S05 | Media | etl/actualizar.sh:11 | Si el push falla, el commit queda local y la corrida siguiente dice «sin cambios»: no se sube hasta el próximo corte | `git push -q` tras el pull |
| S06 | Media | explora.js:93, app.js:68 | CSV sin neutralizar fórmulas. Con S04 hay cadena: Fallecidos* de texto pasa el ETL y sale como fórmula en el CSV «dengue-distritos» de explora.js. El de app.js tampoco pone comillas (ahí los nombres son fijos: exige alterar el JSON) | Usar `seguro`/`aCSV` de tablas.js |
| S06b | Baja | camas.js:61 | Solo mira el primer carácter: ` =1` o salto + `=1` pasan (tablas.js sí los frena) | `/^\s*[=+\-@]/` |
| S07 | Media | app.js:33,37,60,74; explora.js:136,198; tablas.js:81 | XSS si un JSON publicado trae HTML en `distritos.u`, `distritos.c`, `departamentos.nivel`, `corte.se`, `corte.anio`, claves de `anual_historico` o `edades.cobertura`. El ETL calcula o suma esos campos: exige alterar el repo | `esc()` o `Number()` |
| S08 | Media | index.html:4, medicion.js, app.js:90 | Google Tag Manager carga código remoto con acceso a toda la página, incluido el chat donde se escriben síntomas; `?d=` (distrito) y `?q=` (búsqueda de Cuadros) están en la URL. Se confirmó la carga del script, no qué hace el contenedor: el aviso «no le envía lo que escribes ni tu ubicación» depende de esa configuración, no del código | Quitarlo o usar un contador sin script remoto; si se queda: contenedor con 2FA, sin HTML personalizado ni disparadores de formularios o clics, URL sin query, y aviso corregido |
| S09 | Media | construir.py:106-107 | `"2026 Conf."` a mano: con la serie renombrada a 2027 da KeyError y, por S03, en silencio | `f"{ANIO} Conf."` |
| S10 | Media | asistente-motor.js:9,121 | 20 frases del test no activan la respuesta clínica: «mi niña se puso azul», «mi mamá no me contesta», «no hace pichi» (responde con cifras de Picsi), «su presión bajó mucho» (responde la tendencia), «plaquetas en 20 mil», «I can't breathe», emojis, letras griegas | Ampliar listas, homóglifos y emojis; y en «sin resultado» mostrar siempre «si hay signos de alarma, 106» |
| S11 | Media | app.js:21,25 | Corte de hace 60 días: solo «hace 60 días», y sigue «en curso». Fecha futura dice «hoy». «por debajo de 2023 y 2024» y «fuera de temporada» están fijas: con otros datos la frase queda falsa (hoy es correcta) | Aviso visible desde unos 4 días; frase calculada |
| S12 | Media | actualizar.sh:6 | Corrido en el repo de trabajo borra lo no guardado en site/ | Exigir `LIMPIAR=1` (abajo) |
| S13 | Baja | pages.yml | 5 acciones por etiqueta, no por SHA; rama main sin protección | SHA abajo |
| S14 | Baja | app.js:16,102 | `distritos.json = []` no avisa; `departamentos = []` rompe a mitad; «-500 casos más» si el CDC corrige a la baja | Comprobar longitudes; texto para la baja |
| S15 | Baja (inactivo) | asistente-motor.js:486 | salidaSegura deja pasar «quinientos miligramos… cada seis horas», «No vayas al hospital», «ibu-profeno», «www.malo.com», «Tienes dengue leve». Sin token no se usa | Arreglar antes de poner token |
| S16 | Baja | sala_diaria.py:7, construir.py:93-94 | `.read()` sin tope (leído en código). Dos regex cuadráticas medidas: 8000 repeticiones = 1,3 s cada una | `.read(40_000_000)`; cortar por índices |
| S17 | Media | index.html, app.js:101 | Sin CSP. El `onclick` en línea que había ya se quitó en 4f9674b | CSP abajo, en la plantilla de etl/paginas.py (las siete páginas se generan) |

## Teóricos (no probados)
- Cuenta de GitHub tomada: además del sitio, actualizar.sh ejecuta en la Mac lo que baja con `git pull` (clon -auto, 5 veces al día).
- Contenedor de GTM tomado o mal configurado: equivale a XSS permanente. No se leyó el contenedor.
- `unimauro.github.io` comparte localStorage entre todos los proyectos: un XSS en otro puede envenenar este (por eso importa S02).
- CDC comprometido con cifras coherentes: las sumas cuadran y se publica. Un tope de variación diaria pediría revisión humana.
- urllib sigue redirecciones a http; no se probó. `timeout=240` es por lectura, no total.
- Los nombres de distrito salen de data/crudo/nacional.json, que actualizar.sh no refresca: uno hostil solo entra al correr cdc_sala.py a mano (la web los escapa).

## Lo que aguantó
- Textos hostiles en 8 JSON (distritos, faq, camas, contexto, recomendaciones, edades, nacional, departamentos), en Chrome: 0 ejecuciones. No se envenenaron los campos d/u/id/fecha en esa pasada; los estructurales se probaron uno por uno (S07).
- `?t ?q ?dep ?ord ?pag ?cmin ?gr ?an`, hash, y localStorage hostil (tema, visto, lista semanal): sin ejecución.
- Enlaces javascript:/data: descartados en app.js; en faq, lista blanca de anclas. `_blank` con noopener.
- CSV de tablas.js neutraliza fórmulas (ejecutado). exportar.py y XLSX: solo revisión de código y CSV publicados.
- ETL: HTML en Casos*, sexo hostil, NaN en tasa, página truncada y sumas que no cuadran, frenados. Sin eval/pickle/shell ni TLS desactivado. Si falla exportar.py no se publica.
- Asistente: sin ReDoS (300 000 caracteres), inyecciones probadas bloqueadas, faq hostil escapada, salida del LLM por textContent, sin red sin token.
- Historial de git: sin claves. El correo del autor y el teléfono de Yape son públicos. `data/crudo` (edades individuales) está ignorado y no aparece en el historial. yape.png: EXIF solo «Screenshot». XLSX sin autor personal. MP3: metadatos no revisados.
- Actions: no corre con PR; contents: read; no interpola datos del evento.

## CSP propuesta
Probada en Chrome con todos los módulos (CSV, JSON, PNG, cartel, impresión, audio, apertura del asistente): 0 violaciones, y bloqueó un XSS que sin ella se ejecutaba. **gtm.js no se descargó en la prueba**: falta verificar lo que cargue el contenedor. Va justo después de `<meta charset>`:
```html
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com; media-src 'self'; connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
```
Sin GTM, quitar los dominios de Google. Con token del asistente, añadir `https://ai.tunky.net` a connect-src. `frame-ancestors` no funciona en `<meta>`.

## actualizar.sh propuesto
Probado con el grupo 4 del test: cierra S01, S03, S05 y S12. El plist del clon -auto debe definir `LIMPIAR=1`; sin eso, una corrida fallida deja el clon sucio y las siguientes salen con error 2.
```bash
set -euo pipefail
trap 'echo "ERROR en la línea $LINENO (código $?)" >&2' ERR
cd "$(dirname "$0")/.."; P="$HOME/.venvs/dengue-peru/bin/python"
echo "$(date -u +%FT%TZ) inicio"
if [ -n "$(git status --porcelain --untracked-files=no)" ] && [ "${LIMPIAR:-}" != 1 ]; then echo "hay cambios sin guardar; usa LIMPIAR=1 solo en el clon -auto" >&2; exit 2; fi
git checkout -q -- site; git clean -fdq site/descargas
git pull -q --ff-only
git push -q                                  # reintenta un commit que quedó sin subir
antes=$(shasum site/data/distritos.json site/data/bitacora.json)
"$P" etl/sala_diaria.py
"$P" etl/construir.py
"$P" etl/feed.py
"$P" -I etl/exportar.py
if [ "$antes" = "$(shasum site/data/distritos.json site/data/bitacora.json)" ]; then git checkout -q -- site; echo "sin cambios"; exit 0; fi
node tests/adversarial.mjs >/dev/null
node tests/seguridad.mjs >/dev/null
git add site/descargas site/data site/alertas.xml site/img/og.png
git commit -qm "Corte $(date +%F)"
git push -q
echo "publicado"
```

## SHA para pages.yml (consultados el 3-dic-2026)
checkout 11d5960a326750d5838078e36cf38b85af677262 (v4) · setup-node 49933ea5288caeca8642d1e84afbd3f7d6820020 (v4) · configure-pages 983d7736d9b0ae728b81ab479565c72886d7745b (v5) · upload-pages-artifact 56afc609e74202658d3ffba0e8f6dda462b719fa (v3) · deploy-pages d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e (v4)
