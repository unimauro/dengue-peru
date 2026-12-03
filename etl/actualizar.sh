#!/bin/bash
# Revisa si el CDC publicó un corte nuevo; valida y publica. Si algo falla, sale con error y el sitio conserva los datos anteriores.
set -euo pipefail
trap 'echo "ERROR en la línea $LINENO (código $?)" >&2' ERR
cd "$(dirname "$0")/.."; P="$HOME/.venvs/dengue-peru/bin/python"
echo "$(date -u +%FT%TZ) inicio"
if [ -n "$(git status --porcelain --untracked-files=no)" ] && [ "${LIMPIAR:-}" != 1 ]; then echo "hay cambios sin guardar; LIMPIAR=1 solo en el clon -auto" >&2; exit 2; fi
git checkout -q -- site
git clean -fdq site/descargas
git pull -q --ff-only
git push -q                                  # reintenta un commit que quedó sin subir
mkdir -p data/crudo
cp site/data/bitacora.json data/crudo/bitacora_previa.json
antes=$(shasum site/data/distritos.json site/data/bitacora.json)
"$P" etl/sala_diaria.py
"$P" etl/construir.py
"$P" -I etl/validar.py data/crudo/bitacora_previa.json
"$P" etl/feed.py
"$P" -I etl/exportar.py
if [ "$antes" = "$(shasum site/data/distritos.json site/data/bitacora.json)" ]; then git checkout -q -- site; echo "sin cambios"; exit 0; fi
node tests/adversarial.mjs >/dev/null
node tests/seguridad.mjs >/dev/null
git add site/descargas site/data site/alertas.xml site/img/og.png
git commit -qm "Corte $(date +%F)"
git push -q
echo "publicado"
