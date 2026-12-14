# ¿A dónde lo llevo? Directorio de establecimientos

Módulo `site/js/hospitales.js` (en `atencion.html#hospitales`) y la intención «¿a dónde lo llevo?» del asistente (`site/js/asistente-motor.js`). Datos: `site/data/hospitales.json`, que genera `etl/hospitales.py`.

## Fuentes y fechas

| Dato | Fuente | Fecha |
|---|---|---|
| Nombre, código, categoría, dirección, distrito | Buscador público RENIPRESS-SUSALUD (`app20.susalud.gob.pe:8086/registro-renipress-webapp`), categorías I-4 a III-E, estado activo | leído el 3-dic-2026 |
| Teléfono, institución, coordenada de ficha | Ficha RENIPRESS de cada establecimiento | solo 52 fichas (ver límites) |
| Coordenadas del resto | Extracto OpenStreetMap de HOT/HDX (`hotosm_per_health_facilities`), © colaboradores de OpenStreetMap, licencia ODbL | snapshot del 2-dic-2026 |
| Norma citada | Ley 27604, que modifica los art. 3 y 39 de la Ley 26842 (PDF publicado por el CMP) | leída |

Cada fila marca el origen de su coordenada en la columna `o`: `R` = ficha RENIPRESS, `O` = OpenStreetMap, vacío = sin coordenada confiable (no entra en el cálculo de distancia). La interfaz lo dice en cada tarjeta y muestra la atribución ODbL con enlace a <https://www.openstreetmap.org/copyright>. OSM nunca se presenta como dato RENIPRESS.

## Límites conocidos

- `datosabiertos.gob.pe` respondió 418, `datos.susalud.gob.pe` no respondió, `geominsa` dio 403 y las capas ArcGIS del MINSA piden token. No se forzó ninguna.
- El buscador RENIPRESS limitó el ritmo (429) y luego cerró la sesión (401) tras unas 52 fichas. Se detuvo la descarga: no se abren sesiones nuevas para esquivar el límite. Por eso solo hay 44 teléfonos; el resto queda en `null` (nunca se inventan).
- La institución sale de la ficha o de «EsSalud» en el nombre: el filtro EsSalud es parcial.
- No se confirmó uno por uno que la emergencia esté abierta; la categoría no garantiza UCI.

## Criterios

- Se excluyen establecimientos especializados que no atienden emergencias generales (oftalmología, oncología, salud mental, rehabilitación…). Los de un solo grupo se marcan («niños», «gestantes»).
- Coordenada OSM: mismo tipo (hospital/clínica), nombre parecido (similitud de tokens), dentro o a ≤ 3 km del distrito RENIPRESS; si hay dos candidatos a más de 0,6 km entre sí, no se usa ninguno. Coordenadas invertidas se corrigen; fuera del Perú o lejos del distrito se descartan. Un punto compartido por dos establecimientos se descarta en ambos.
- Teléfono: solo números peruanos válidos (+51, móvil de 9 dígitos o fijo con código de área).
- Orden: siempre por distancia en línea recta, sin importar distrito ni región. (a) el más cercano para estabilizar; (b) el de mayor capacidad (II-2, III-1, III-2) a ≤ 60 km. Las camas (`camas.json`) nunca reordenan (a); solo desempatan (b) dentro de 2 km si el dato es del propio establecimiento, `vivo: true` y de ≤ 24 h.
- Sin ubicación exacta se usa la zona del distrito (promedio de sus establecimientos) y se avisa que es aproximado. Las calles no se geocodifican ni se envían a ningún servicio.
- El LLM nunca recibe ni elige hospitales.

## Cómo correrlo

```sh
python -I etl/hospitales.py TMP --bajar                       # lista + fichas RENIPRESS (lento, respeta límites)
python -I etl/hospitales.py TMP osm.geojson 2026-12-02        # construye site/data/hospitales.json
node tests/adversarial.mjs && node tests/seguridad.mjs
```

`TMP` es una carpeta temporal fuera del repo. El JSON debe pesar menos de 700 KB (hoy ~235 KB).
