# Camas y UCI

Corrida: `~/.venvs/dengue-peru/bin/python etl/camas.py` escribe `site/data/camas.json`. Las cifras se transcriben a mano en el script, con fecha, fuente y certeza.
Montaje: `<div id="camas-app"></div>`, `<link rel="stylesheet" href="css/camas.css">` y `<script type="module" src="js/camas.js"></script>`.

## Qué se buscó (3-dic-2026)
- **SUSALUD F500.2** (datosabiertos.gob.pe): ficha modificada el 15-set-2026. El archivo está en drive.minsa.gob.pe y respondió 403 (Cloudflare); no se insistió. Cobertura real desconocida: no se usa.
- **Power BI del Minsa** enlazado por la sala diaria: solo enlace, sin extraer datos.
- **REUNIS**: 403 a clientes automáticos según `contexto.json`; se usa solo lo que cita la prensa.
- **RENOXI-DGOS**: no se buscó por separado.
- **UVICLIN por establecimiento**: no hallamos lista 2026 en la prensa revisada.

## Reglas
- `vivo: false`. Nada anterior a noviembre de 2026.
- Cuando la fuente solo da porcentaje o camas libres, el resto queda en null.
- Campos añadidos al esquema: `certeza`, `nota`, `unidades`, `uci_libres`, `uci_pct`, `tablero_oficial`.
- Certeza media: cifra de una entidad o de su tablero, vía prensa o propia. Baja: analista sin reporte oficial o declaración aproximada.
- La provincia es ubicación conocida del hospital, no viene de la nota; distrito queda null.
- La tabla UVICLIN por región se leyó con un lector automático de la página; no se pudo contrastar con el HTML crudo.

## Contradicciones que se muestran, no se resuelven
- Lambayeque UCI: 42/42 (23-nov, analista) y 32/32 (1-dic).
- Piura UCI el 1-dic: 96,3 % (El Comercio) y 31/32 = 96,9 % (REUNIS).
- UVICLIN: total 64/636/333; regiones suman 56/586/313.
- UCI nacional: 1 003/1 183 = 84,8 %, publicado como 86 %; el ministro también habló de unas 1 050 de 1 300 (Canal N, 28-nov), cifra redondeada que no se usa.
