# Recomendaciones: método y límites (corte 3-dic-2026)

Archivo: `site/data/recomendaciones.json`.

## Método
- Búsqueda web y lectura de cada página citada. `verificado:true` = la página se abrió el 3-dic-2026 y sustenta el texto.
- Las páginas HTML se leyeron con una herramienta que resume y traduce: los textos son paráfrasis, **no citas literales**. Los PDF de OPS (2), DIGEMID y Minedu se leyeron extrayendo el texto original.
- `evidencia`: clasificación editorial de este proyecto. Solo Wolbachia ("media") recoge una certeza declarada por la fuente (Cochrane, moderada). Lo demás es "consenso" (guía o autoridad), no un grado GRADE. Ninguna acción lleva "alta" porque no se leyó una fuente que lo declare.
- No se incluyen dosis de medicamentos.
- El campo `aviso` (raíz del JSON) es editorial, sin fuente.
- Empresa: no hay guía específica; es adaptación de las guías CDC del hogar.

## No se pudo verificar
- **gob.pe** respondió 418 a todas las páginas (campaña de vacunación, lista oficial de distritos, criaderos, "10 minutos"). No se insistió. Lo peruano viene de El Peruano, Andina y prensa que cita al Minsa, más DIGEMID y Minedu.
- NTS N.° 211-MINSA/DGIESP-2024 (norma técnica de atención): no leída. Según un buscador, la RM 473-2025 derogó su Anexo 4. Los criterios clínicos citados son de OPS y CDC EE. UU. y **pueden diferir de la norma peruana**.
- Guía OMS de arbovirosis 2025: IRIS dio 403 y MAGICapp no cargó. No se citan sus recomendaciones.
- Alerta epidemiológica específica de dengue de nov-2026: no hallada en fuente oficial. La nota "26 de noviembre" del CDC Perú es de **2024**. Se usa la alerta 008-2026 (20-oct-2026).
- Mosquiteros y mallas: la revisión PMC4795802 pidió captcha; no se cita. Se incluyen solo como consenso.
- Ampliación a 6 años: Peru21 (403) diría que fue anunciada; las páginas abiertas (2-dic) dicen "en evaluación". Se usa lo segundo.
- Butantan-DV: no se halló registro en el Perú (ausencia de hallazgo, no prueba) ni novedades posteriores a jun-2026.
- Los enlaces del JSON no se reabrieron después de escribirlo.

## Discrepancias
- Edad TAK-003: OMS 6-16 (Q&A abr-2025); OPS 6-59 (2026); Perú 10-20.
- Coadministración: la OPS 2026 **no respalda** aplicar TAK-003 junto con VPH durante la introducción; la RM 946-2026, según Andina, permite aplicarlas a la vez. No se llevó al sitio: requiere leer la RM.
- Eficacia de Butantan-DV: FAPESP (74,7 % general; 91,6 % grave o con signos de alarma) y otra fuente de 5 años (80,5 %). No se publica cifra.
- Regiones: 5 en la alerta del 20-oct, 16 en La República (2-dic). Distritos de Lima: 2 (Correo, 3-nov) o 4 (Infobae, 2-dic). Se usa lo más reciente.
- Escobillado semanal: OMS y CDC dicen semanal; varias notas peruanas no dan frecuencia.
- La nota de El Peruano (1-abr) pide atención inmediata ante síntomas comunes; OMS/OPS reservan "signos de alarma" para otros. Se usa la lista de OMS/OPS/CDC.
- Embarazo y mayores de 65: criterio hospitalario del CDC EE. UU., no contrastado con la NTS 211.
