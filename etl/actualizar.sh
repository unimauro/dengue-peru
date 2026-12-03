#!/bin/bash
# Revisa si el CDC publicó un corte nuevo; valida y publica. Si algo falla, el sitio conserva los datos anteriores.
set -euo pipefail
cd "$(dirname "$0")/.."; P="$HOME/.venvs/dengue-peru/bin/python"
echo "$(date -u +%FT%TZ) inicio"
git checkout -q -- site; git clean -fdq site/descargas 2>/dev/null || true
git pull -q --ff-only
antes=$(shasum site/data/distritos.json site/data/bitacora.json)
"$P" etl/sala_diaria.py && "$P" etl/construir.py && "$P" etl/feed.py && "$P" -I etl/exportar.py
if [ "$antes" = "$(shasum site/data/distritos.json site/data/bitacora.json)" ]; then git checkout -q -- site; echo "sin cambios"; exit 0; fi
node tests/adversarial.mjs >/dev/null
git add site/descargas site/data site/alertas.xml site/img/og.png && git commit -qm "Corte $(date +%F)" && git push -q && echo "publicado"
